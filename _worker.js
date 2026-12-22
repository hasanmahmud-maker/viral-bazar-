/**
 * Viral Bazar — Cloudflare Pages advanced-mode worker (_worker.js).
 * Server-side dynamic layer over the static Viral Bazar 2.0 build:
 *  - SSR homepage: live products/settings/approved reviews from Supabase
 *    injected as window.__VB_SSR__ + SEO/OG meta + JSON-LD ItemList.
 *  - Same-origin /api/* proxy to Supabase Edge Functions / REST so the
 *    browser never has to call supabase.co for orders/tracking/coupons/
 *    fraud-check/courier/admin actions.
 *  - Dynamic /product/<sku> pages with Product JSON-LD, /sitemap.xml,
 *    /robots.txt generated server-side from live data.
 *  - Everything else: static assets via env.ASSETS.
 * Only the public anon/publishable key (already shipped in the site JS)
 * is used here. No service-role or courier keys exist in this worker.
 */

const SUPABASE_URL = "https://emrqjzazsrbmzhdnrdln.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7YYBlUxakcBtbrF0hdEKVA_dl2UujK-";
const SITE_ORIGIN = "https://viral-bazar.pages.dev";

const API_PROXY = {
  "/api/order": "create-order",
  "/api/track": "track-order",
  "/api/coupon": "validate-coupon",
  "/api/fraud-check": "fraud-check",
  "/api/courier-dispatch": "courier-dispatch",
  "/api/admin-order-action": "admin-order-action",
};

function sbHeaders(extra) {
  return Object.assign(
    { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY },
    extra || {}
  );
}

async function sbRest(path) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    headers: sbHeaders(),
    cf: { cacheTtl: 60, cacheEverything: true },
  });
  if (!res.ok) throw new Error("Supabase REST " + res.status + " for " + path);
  return res.json();
}

async function fetchLiveData() {
  const [products, settings, reviews] = await Promise.all([
    sbRest("products?select=*&is_active=eq.true&deleted_at=is.null&order=created_at.asc&limit=500"),
    sbRest("shop_settings?select=*&limit=100"),
    sbRest("review_screenshots?select=id,customer_name,source,image_url,rating,note,status,created_at&status=eq.approved&order=created_at.desc&limit=100"),
  ]);
  return { products, shop_settings: settings, reviews, fetched_at: new Date().toISOString() };
}

function escHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function jsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

function productName(p) { return p.name_en || p.name_bn || p.sku; }
function productDesc(p) { return p.description_en || p.description_bn || ""; }
function productImage(p) {
  return p.image_url || (SITE_ORIGIN + "/assets/hero-default.webp");
}

function itemListJsonLd(products) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Viral Bazar products",
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: productName(p),
        sku: p.sku,
        description: productDesc(p),
        image: productImage(p),
        url: SITE_ORIGIN + "/product/" + encodeURIComponent(p.sku),
        offers: {
          "@type": "Offer",
          priceCurrency: "BDT",
          price: Number(p.price || 0),
          availability: Number(p.stock_quantity || 0) > 0
            ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
    })),
  };
}

function ssrInjection(data) {
  const products = data.products || [];
  const desc = "Viral Bazar — household items, games and showpieces with cash on delivery across all 64 districts of Bangladesh. " +
    products.length + " products available now.";
  return [
    '<meta name="description" content="' + escHtml(desc) + '" data-vb-ssr="1" />',
    '<meta property="og:description" content="' + escHtml(desc) + '" data-vb-ssr="1" />',
    '<script type="application/ld+json" data-vb-ssr="1">' + jsonForScript(itemListJsonLd(products)) + "</script>",
    "<script>window.__VB_API_BASE__=\"/api\";window.__VB_SSR__=" + jsonForScript(data) + ";" +
    "(function(){var ssr=window.__VB_SSR__;if(!ssr||!window.fetch)return;var orig=window.fetch.bind(window);" +
    "window.fetch=function(input,init){try{var u=typeof input==='string'?input:(input&&input.url)||'';" +
    "var m=((init&&init.method)||(input&&input.method)||'GET').toUpperCase();" +
    "if(m==='GET'&&u.indexOf('/rest/v1/')>-1){var rows=null;" +
    "if(u.indexOf('/rest/v1/products')>-1)rows=ssr.products;" +
    "else if(u.indexOf('/rest/v1/shop_settings')>-1)rows=ssr.shop_settings;" +
    "else if(u.indexOf('/rest/v1/review_screenshots')>-1&&u.indexOf('status=eq.approved')>-1)rows=ssr.reviews;" +
    "if(rows)return Promise.resolve(new Response(JSON.stringify(rows),{status:200,headers:{'Content-Type':'application/json'}}));}" +
    "}catch(e){}return orig(input,init);};})();</script>",
  ].join("\n    ");
}

async function fetchIndexHtml(request, env) {
  const origin = new URL(request.url).origin;
  // Cloudflare Pages answers /index.html with a redirect to / and an empty
  // body. Fetching that path here previously produced a blank page with only
  // the injected head tags, so always read the document from / and follow
  // any asset redirect explicitly.
  let res = await env.ASSETS.fetch(new Request(origin + "/", {
    method: "GET",
    headers: { Accept: "text/html" },
  }));
  for (let i = 0; i < 3 && res.status >= 300 && res.status < 400; i++) {
    const location = res.headers.get("Location");
    if (!location) break;
    res = await env.ASSETS.fetch(new Request(new URL(location, origin).toString(), {
      method: "GET",
      headers: { Accept: "text/html" },
    }));
  }
  const html = await res.text();
  if (!res.ok || !html.includes("</head>") || !html.includes('id="mainContent"')) {
    throw new Error("Static index asset unavailable: " + res.status);
  }
  return html;
}

function htmlResponse(html, extraHeaders) {
  // Do not copy asset headers: Content-Length/ETag/Content-Encoding from the
  // original asset no longer describe the injected document.
  const headers = new Headers(extraHeaders || {});
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  return new Response(html, { status: 200, headers });
}

async function serveHomepage(request, env) {
  let html = await fetchIndexHtml(request, env);
  let data = null;
  try { data = await fetchLiveData(); } catch (e) { data = null; }
  if (!data || !Array.isArray(data.products)) return htmlResponse(html); // static fallback, embedded catalogue
  const injection = ssrInjection(data);
  html = html.replace("</head>", "    " + injection + "\n  </head>");
  return htmlResponse(html, { "X-VB-SSR": "products=" + data.products.length });
}

async function serveProductPage(request, env, sku) {
  let product = null;
  try {
    const rows = await sbRest(
      "products?select=*&sku=eq." + encodeURIComponent(sku) +
      "&is_active=eq.true&deleted_at=is.null&limit=1"
    );
    product = Array.isArray(rows) && rows[0] ? rows[0] : null;
  } catch (e) { product = null; }
  if (!product) {
    return Response.redirect(new URL("/#product/" + encodeURIComponent(sku), request.url).toString(), 302);
  }
  let html = await fetchIndexHtml(request, env);
  const name = productName(product);
  const desc = productDesc(product) || (name + " — cash on delivery across Bangladesh from Viral Bazar.");
  const url = SITE_ORIGIN + "/product/" + encodeURIComponent(product.sku);
  const img = productImage(product);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name, sku: product.sku, description: desc, image: img, url,
    offers: {
      "@type": "Offer", priceCurrency: "BDT", price: Number(product.price || 0),
      availability: Number(product.stock_quantity || 0) > 0
        ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
  };
  const head = [
    "<title>" + escHtml(name) + " — Viral Bazar</title>",
    '<meta name="description" content="' + escHtml(desc) + '" />',
    '<link rel="canonical" href="' + escHtml(url) + '" />',
    '<meta property="og:type" content="product" />',
    '<meta property="og:title" content="' + escHtml(name) + ' — Viral Bazar" />',
    '<meta property="og:description" content="' + escHtml(desc) + '" />',
    '<meta property="og:image" content="' + escHtml(img) + '" />',
    '<meta property="og:url" content="' + escHtml(url) + '" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<script type="application/ld+json">' + jsonForScript(jsonLd) + "</script>",
    "<script>window.__VB_API_BASE__=\"/api\";window.__VB_SSR_PRODUCT__=" + jsonForScript(product) +
      ";if(!location.hash){history.replaceState(null,\"\",\"/product/" + encodeURIComponent(product.sku) +
      "#product/" + encodeURIComponent(product.sku) + "\");}</script>",
  ].join("\n    ");
  html = html.replace(/<title>[^<]*<\/title>/, "");
  html = html.replace("</head>", "    " + head + "\n  </head>");
  return htmlResponse(html);
}

async function serveSitemap() {
  let products = [];
  try {
    products = await sbRest("products?select=sku,updated_at&is_active=eq.true&deleted_at=is.null&order=created_at.asc&limit=500");
  } catch (e) { products = []; }
  const urls = [SITE_ORIGIN + "/"].concat(
    (products || []).map((p) => SITE_ORIGIN + "/product/" + encodeURIComponent(p.sku))
  );
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "  <url><loc>" + escHtml(u) + "</loc></url>").join("\n") +
    "\n</urlset>\n";
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=300" },
  });
}

function serveRobots() {
  const body = "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " + SITE_ORIGIN + "/sitemap.xml\n";
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600" },
  });
}

async function proxyFunction(request, fnName) {
  const headers = new Headers();
  const auth = request.headers.get("Authorization");
  headers.set("apikey", SUPABASE_ANON_KEY);
  headers.set("Authorization", auth || ("Bearer " + SUPABASE_ANON_KEY));
  headers.set("Content-Type", request.headers.get("Content-Type") || "application/json");
  const idem = request.headers.get("Idempotency-Key");
  if (idem) headers.set("Idempotency-Key", idem);
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.text();
  const res = await fetch(SUPABASE_URL + "/functions/v1/" + fnName, {
    method: request.method, headers, body,
  });
  const outHeaders = new Headers();
  outHeaders.set("Content-Type", res.headers.get("Content-Type") || "application/json");
  outHeaders.set("Cache-Control", "no-store");
  return new Response(await res.text(), { status: res.status, headers: outHeaders });
}

async function catalogSearch(url) {
  const q = url.searchParams;
  const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
  const body = {
    p_q: q.get("q") || null,
    p_category: q.get("category") || null,
    p_min: num(q.get("min")),
    p_max: num(q.get("max")),
    p_availability: q.get("availability") || null,
    p_sort: ["newest", "price_asc", "price_desc", "name"].includes(q.get("sort")) ? q.get("sort") : "newest",
    p_page: Math.max(1, parseInt(q.get("page") || "1", 10) || 1),
    p_per_page: Math.min(100, Math.max(1, parseInt(q.get("per_page") || "24", 10) || 24)),
  };
  try {
    const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/catalog_search", {
      method: "POST",
      headers: sbHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("catalog_search " + res.status);
    const data = await res.json();
    return new Response(JSON.stringify({ success: true, ...data }), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, s-maxage=60" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ success: false, error: "Search unavailable", code: "SEARCH_UNAVAILABLE" }), {
      status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
}

async function proxyRest(path) {
  try {
    const data = await sbRest(path);
    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, s-maxage=60" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Upstream data unavailable" }), {
      status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "POST" && path === "/api/cart/quote") {
      try {
        const payload = await request.json().catch(() => ({}));
        const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/cart_quote", {
          method: "POST",
          headers: sbHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            p_items: Array.isArray(payload.items) ? payload.items : [],
            p_district: payload.district || null,
            p_coupon: payload.coupon || null,
          }),
        });
        if (!res.ok) throw new Error("cart_quote " + res.status);
        return new Response(JSON.stringify(await res.json()), {
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: "Quote unavailable", code: "QUOTE_UNAVAILABLE" }), {
          status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
    }
    if (request.method === "POST" && API_PROXY[path]) {
      return proxyFunction(request, API_PROXY[path]);
    }
    if (request.method === "GET" && path === "/api/catalog/search") {
      return catalogSearch(url);
    }
    if (request.method === "GET" && path.startsWith("/api/products/")) {
      const slug = decodeURIComponent(path.slice("/api/products/".length).replace(/\/$/, ""));
      if (slug && !slug.includes("/")) {
        return proxyRest("products?select=*&is_active=eq.true&deleted_at=is.null&or=(slug.eq." + encodeURIComponent(slug.toLowerCase()) + ",sku.eq." + encodeURIComponent(slug.toUpperCase()) + ")&limit=1");
      }
    }
    if (request.method === "GET" && path === "/api/products") {
      return proxyRest("products?select=*&is_active=eq.true&deleted_at=is.null&order=created_at.asc&limit=500");
    }
    if (request.method === "GET" && path === "/api/settings") {
      return proxyRest("shop_settings?select=*&limit=100");
    }
    if (request.method === "GET" && path === "/api/reviews") {
      return proxyRest("review_screenshots?select=id,customer_name,source,image_url,rating,note,status,created_at&status=eq.approved&order=created_at.desc&limit=100");
    }
    if (request.method === "GET" && (path === "/" || path === "/index.html")) {
      return serveHomepage(request, env);
    }
    if (request.method === "GET" && path.startsWith("/product/")) {
      const sku = decodeURIComponent(path.slice("/product/".length).replace(/\/$/, ""));
      if (sku && !sku.includes("/")) return serveProductPage(request, env, sku);
    }
    if (request.method === "GET" && path === "/sitemap.xml") return serveSitemap();
    if (request.method === "GET" && path === "/robots.txt") return serveRobots();

    return env.ASSETS.fetch(request);
  },
};
