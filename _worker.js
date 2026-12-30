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
/* Canonical public origin (2026-12-30): viralbazar.shop is the live
   domain; viral-bazar.pages.dev stays reachable as a fallback but must
   never appear in canonical/OG/JSON-LD/sitemap/share output. */
const SITE_ORIGIN = "https://viralbazar.shop";

/* Security headers (2026-12-24 hardening). Set on EVERY worker
   response because _headers may not apply to advanced-mode worker
   responses; the policy mirrors the repo-root _headers file.
   script-src has no 'unsafe-inline'/'unsafe-eval': the SSR payload
   ships as a JSON data block read by the same-origin
   00-ssr-bootstrap.js, never as an inline script. */
const SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'self'; script-src 'self' https://connect.facebook.net https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://emrqjzazsrbmzhdnrdln.supabase.co wss://emrqjzazsrbmzhdnrdln.supabase.co https://www.facebook.com https://www.google-analytics.com https://region1.google-analytics.com; frame-src https://www.facebook.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), hid=(), midi=(), magnetometer=(), gyroscope=(), accelerometer=(), display-capture=(), interest-cohort=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "X-Permitted-Cross-Domain-Policies": "none",
};

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/* Image + cache optimization (2026-12-22): known-SKU product photos are
   served from Cloudflare static assets instead of Supabase Storage, so
   homepage visits no longer spend Supabase egress on the 23 posters.
   Unknown/future admin-uploaded products keep their Supabase image_url. */
const LOCAL_PRODUCT_IMAGES = {
  "VB-CLEAN-001": { card: "/assets/img-3.jpg", full: "/assets/img-3.jpg" },
  "VB-GLOVE-001": { card: "/assets/img-5.jpg", full: "/assets/img-5.jpg" },
  "VB-NAIL-001": { card: "/assets/img-6.jpg", full: "/assets/img-6.jpg" },
  "VB-BATH-001": { card: "/assets/img-7.jpg", full: "/assets/img-7.jpg" },
  "VB-SOAP-001": { card: "/assets/img-8.jpg", full: "/assets/img-8.jpg" },
  "VB-PLATE-001": { card: "/assets/img-9.jpg", full: "/assets/img-9.jpg" },
  "VB-ICE-001": { card: "/assets/img-10.jpg", full: "/assets/img-10.jpg" },
  "VB-SINK-001": { card: "/assets/img-11.jpg", full: "/assets/img-11.jpg" },
  "VB-SPRAY-001": { card: "/assets/img-12.jpg", full: "/assets/img-12.jpg" },
  "VB-BRUSH-001": { card: "/assets/img-13.jpg", full: "/assets/img-13.jpg" },
  "VB-APRON-001": { card: "/assets/img-14.jpg", full: "/assets/img-14.jpg" },
  "VB-HOLDER-001": { card: "/assets/img-15.jpg", full: "/assets/img-15.jpg" },
  "VB-HOLDER-002": { card: "/assets/img-16.jpg", full: "/assets/img-16.jpg" },
  "VB-PEN-001": { card: "/assets/img-4.jpg", full: "/assets/img-4.jpg" },
  "VB-HOTBAG-001": { card: "/assets/img-17.jpg", full: "/assets/img-17.jpg" },
  "VB-WIPER-001": { card: "/assets/img-18.jpg", full: "/assets/img-18.jpg" },
  "VB-MOUTH-001": { card: "/assets/img-19.jpg", full: "/assets/img-19.jpg" },
  "VB-BODY-001": { card: "/assets/img-20.jpg", full: "/assets/img-20.jpg" },
  "VB-SCRUB-001": { card: "/assets/img-21.jpg", full: "/assets/img-21.jpg" },
  "VB-NOZZLE-001": { card: "/assets/img-22.jpg", full: "/assets/img-22.jpg" },
  "VB-PILLOW-001": { card: "/assets/img-23.jpg", full: "/assets/img-23.jpg" },
  "VB-OIL-001": { card: "/assets/img-24.jpg", full: "/assets/img-24.jpg" },
  "VB-NEB-001": { card: "/assets/img-25.jpg", full: "/assets/img-25.jpg" },
};

function localImagesForSku(sku) {
  return LOCAL_PRODUCT_IMAGES[String(sku || "").toUpperCase()] || null;
}

function isKnownMainImageUrl(url, local) {
  if (!url || !local) return false;
  const file = String(url).split(/[?#]/)[0].split("/").pop().toLowerCase();
  const base = file.replace(/-600\.webp$/, "").replace(/\.(jpe?g|png|webp)$/, "");
  return localImagesForSku(base) === local;
}

/* Known SKU: API/SSR image_url becomes the Cloudflare card image,
   image_full_url + gallery main become the Cloudflare full image.
   Genuine extra gallery photos are preserved; only the Storage copy
   of the main poster is removed. */
function rewriteProductImages(row) {
  if (!row || typeof row !== "object") return row;
  const local = localImagesForSku(row.sku);
  if (!local) return row;
  const card = SITE_ORIGIN + local.card;
  const full = SITE_ORIGIN + local.full;
  row.image_url = card;
  row.image_full_url = full;
  const extras = [];
  if (Array.isArray(row.images)) {
    for (const item of row.images) {
      const url = typeof item === "object" && item
        ? (item.url || item.image_url || item.src || "")
        : item;
      if (!url || url === card || url === full || isKnownMainImageUrl(url, local)) continue;
      if (!extras.includes(item)) extras.push(item);
    }
  }
  row.images = [full].concat(extras);
  return row;
}

function rewriteProductRows(rows) {
  return Array.isArray(rows) ? rows.map(rewriteProductImages) : rows;
}

const CACHE_60 = "public, max-age=60, s-maxage=60, stale-while-revalidate=300";
const CACHE_3600 = "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";

function jsonResponse(data, cacheControl, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json", "Cache-Control": cacheControl },
  });
}

/* Public GET edge cache. Authenticated requests bypass it, and only
   successful responses are stored. POST/order/auth/admin routes never
   pass through here and keep Cache-Control: no-store. */
async function withEdgeCache(request, ctx, producer, cacheKeyUrl) {
  if (request.method !== "GET" ||
      request.headers.has("Authorization") ||
      request.headers.has("Cookie")) {
    return producer();
  }
  const cache = caches.default;
  const key = new Request(cacheKeyUrl || request.url, { method: "GET" });
  const hit = await cache.match(key);
  if (hit) return hit;
  const response = await producer();
  if (response.status === 200) {
    const store = response.clone();
    if (ctx && ctx.waitUntil) ctx.waitUntil(cache.put(key, store));
    else await cache.put(key, store);
  }
  return response;
}

function staticCacheControl(url) {
  const path = url.pathname.toLowerCase();
  if (/\.(?:jpe?g|png|webp|gif|svg|ico|woff2?)$/.test(path)) {
    return "public, max-age=31536000, immutable";
  }
  if (/\.(?:css|js)$/.test(path)) {
    /* index.html references CSS/JS with ?v=<version>; bump that
       version on every code deploy. Unversioned direct requests get
       a moderate cache instead of immutable. */
    return url.searchParams.has("v")
      ? "public, max-age=31536000, immutable"
      : "public, max-age=86400, stale-while-revalidate=604800";
  }
  return "public, max-age=86400, stale-while-revalidate=604800";
}

async function serveStaticAsset(request, env) {
  const response = await env.ASSETS.fetch(request);
  if ((request.method !== "GET" && request.method !== "HEAD") ||
      !new URL(request.url).pathname.startsWith("/assets/")) {
    return response;
  }
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", staticCacheControl(new URL(request.url)));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/* Team hero photos (2026-12-30 mobile fix): the 3 hero slides live in
   Supabase Storage, but storage serves them Cache-Control: private,
   no-cache from a cross-origin host — slow/blocked on some mobile
   networks, so Hasan's phone showed no hero photo. Serve them
   same-origin through this worker instead: Cloudflare edge-caches
   each file for a year (immutable, versioned filename), so phones
   get them from the nearest edge like the old static hero slides.
   If storage is unreachable, fall back to the old static hero slide
   so the hero is never blank. */
const HERO_TEAM_RE = /^\/assets\/hero-team-([123])-v2-20261230\.(webp|jpg)$/;

async function serveHeroTeamImage(request, env, slide, ext) {
  const upstream = SUPABASE_URL +
    "/storage/v1/object/public/product-images/hero-team-" + slide +
    "-20261230." + ext;
  try {
    /* Short timeout: on an edge-cache MISS a slow storage origin
       must not hang the hero blank on a phone — fall back to the
       old static slide photo instead (2026-12-30 intermittent
       blank hero on Hasan's phone). */
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    let res;
    try {
      res = await fetch(upstream, {
        cf: { cacheTtl: 31536000, cacheEverything: true },
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok || !res.body) throw new Error("storage " + res.status);
    const headers = new Headers();
    headers.set("Content-Type", ext === "webp" ? "image/webp" : "image/jpeg");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    const etag = res.headers.get("ETag");
    if (etag) headers.set("ETag", etag);
    return new Response(request.method === "HEAD" ? null : res.body, {
      status: 200, headers,
    });
  } catch (e) {
    const fallback = await env.ASSETS.fetch(new Request(
      new URL("/assets/hero-slide-" + slide + "." + ext, request.url).toString(),
      { method: "GET" }
    ));
    if (fallback.ok) {
      const headers = new Headers(fallback.headers);
      headers.set("Cache-Control", "public, max-age=300");
      return new Response(request.method === "HEAD" ? null : fallback.body, {
        status: 200, headers,
      });
    }
    return new Response("Hero image unavailable", {
      status: 502, headers: { "Cache-Control": "no-store" },
    });
  }
}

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
  // Legacy fixed inside/outside-Dhaka delivery-charge settings are never
  // featured on the site (checkout charges by district), so keep those
  // rows out of the SSR payload entirely.
  const publicSettings = (Array.isArray(settings) ? settings : []).filter(
    (row) => row && row.key !== "delivery_charge_inside_dhaka" &&
      row.key !== "delivery_charge_outside_dhaka"
  );
  return {
    products: rewriteProductRows(products),
    shop_settings: publicSettings,
    reviews,
    fetched_at: new Date().toISOString(),
  };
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
  const local = localImagesForSku(p && p.sku);
  if (local) return SITE_ORIGIN + local.full;
  return (p && (p.image_full_url || p.image_url)) ||
    (SITE_ORIGIN + "/assets/hero-default.webp");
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
    '<script type="application/json" id="vb-ssr-data">' + jsonForScript(data) + "</script>",
    '<script src="/assets/js/00-ssr-bootstrap.js?v=20261224-sec2"></script>',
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
  headers.set("Cache-Control", CACHE_60);
  return new Response(html, { status: 200, headers });
}

async function serveHomepage(request, env) {
  let html = await fetchIndexHtml(request, env);
  let data = null;
  try { data = await fetchLiveData(); } catch (e) { data = null; }
  if (!data || !Array.isArray(data.products)) {
    // Static fallback (embedded catalogue): never edge-cache a degraded page.
    const fallback = htmlResponse(html);
    fallback.headers.set("Cache-Control", "no-store");
    return fallback;
  }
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
    product = Array.isArray(rows) && rows[0] ? rewriteProductImages(rows[0]) : null;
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
    '<script type="application/json" id="vb-ssr-data">' + jsonForScript({ product }) + "</script>",
    '<script src="/assets/js/00-ssr-bootstrap.js?v=20261224-sec2"></script>',
  ].join("\n    ");
  html = html.replace(/<title>[^<]*<\/title>/, "");
  /* Drop the homepage canonical/OG/description so the product tags below
     are the only ones scrapers see, and pin relative asset URLs to the
     site root: without <base>, /product/<sku> resolves assets/... to
     /product/assets/... (HTML fallback, dead CSS/JS = glitched page). */
  html = html
    .replace(/<link rel="canonical"[^>]*>/, "")
    .replace(/<meta property="og:(?:type|title|description|url|image)"[^>]*>/g, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace(/<meta name="twitter:[^"]*"[^>]*>/g, "")
    .replace("<head>", '<head>\n    <base href="/" />');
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
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      // Supabase failure/empty catalogue: do not cache a sitemap with no products.
      "Cache-Control": products && products.length ? CACHE_3600 : "no-store",
    },
  });
}

function serveRobots() {
  const body = "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " + SITE_ORIGIN + "/sitemap.xml\n";
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": CACHE_3600 },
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
    if (Array.isArray(data.items)) data.items = rewriteProductRows(data.items);
    return jsonResponse({ success: true, ...data }, CACHE_60);
  } catch (e) {
    return new Response(JSON.stringify({ success: false, error: "Search unavailable", code: "SEARCH_UNAVAILABLE" }), {
      status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
}

async function proxyRest(path, rewriteProducts) {
  try {
    const data = await sbRest(path);
    return jsonResponse(rewriteProducts ? rewriteProductRows(data) : data, CACHE_60);
  } catch (e) {
    return jsonResponse({ error: "Upstream data unavailable" }, "no-store", 502);
  }
}

async function route(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    /* Canonical host: www permanently redirects to the apex domain.
       pages.dev is left serving as a fallback (canonical tags point
       here), so old links keep working without leaking the old domain. */
    if (url.hostname === "www.viralbazar.shop") {
      return Response.redirect("https://viralbazar.shop" + path + url.search, 301);
    }
    /* Legacy duplicate copy of the old site still sitting in the repo:
       never serve it publicly, send visitors to the real homepage. */
    if (path === "/viral-bazar-site" || path.startsWith("/viral-bazar-site/")) {
      return Response.redirect(new URL("/", request.url).toString(), 301);
    }

    const heroTeam = (request.method === "GET" || request.method === "HEAD")
      ? path.match(HERO_TEAM_RE) : null;
    if (heroTeam) {
      /* Public immutable image: always use the edge cache, even
         when the phone sends cookies (withEdgeCache bypasses on
         Cookie, which forced a slow storage fetch on every visit
         for signed-in/returning phones). */
      return withEdgeCache(new Request(request.url, { method: "GET" }), ctx,
        () => serveHeroTeamImage(request, env, heroTeam[1], heroTeam[2]),
        new URL(path, request.url).toString());
    }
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
      return withEdgeCache(request, ctx, () => catalogSearch(url));
    }
    if (request.method === "GET" && path.startsWith("/api/products/")) {
      const slug = decodeURIComponent(path.slice("/api/products/".length).replace(/\/$/, ""));
      if (slug && !slug.includes("/")) {
        return withEdgeCache(request, ctx, () => proxyRest(
          "products?select=*&is_active=eq.true&deleted_at=is.null&or=(slug.eq." +
          encodeURIComponent(slug.toLowerCase()) + ",sku.eq." +
          encodeURIComponent(slug.toUpperCase()) + ")&limit=1", true));
      }
    }
    if (request.method === "GET" && path === "/api/products") {
      return withEdgeCache(request, ctx, () => proxyRest(
        "products?select=*&is_active=eq.true&deleted_at=is.null&order=created_at.asc&limit=500", true));
    }
    if (request.method === "GET" && path === "/api/settings") {
      return withEdgeCache(request, ctx, () => proxyRest("shop_settings?select=*&limit=100", false));
    }
    if (request.method === "GET" && path === "/api/reviews") {
      return withEdgeCache(request, ctx, () => proxyRest(
        "review_screenshots?select=id,customer_name,source,image_url,rating,note,status,created_at&status=eq.approved&order=created_at.desc&limit=100", false));
    }
    if (request.method === "GET" && (path === "/" || path === "/index.html")) {
      // Query string excluded from the cache key so ?q=... visits share one entry.
      return withEdgeCache(request, ctx, () => serveHomepage(request, env),
        new URL("/", request.url).toString());
    }
    if (request.method === "GET" && path.startsWith("/product/")) {
      const sku = decodeURIComponent(path.slice("/product/".length).replace(/\/$/, ""));
      if (sku && !sku.includes("/")) {
        return withEdgeCache(request, ctx, () => serveProductPage(request, env, sku),
          new URL("/product/" + encodeURIComponent(sku), request.url).toString());
      }
    }
    if (request.method === "GET" && path === "/sitemap.xml") {
      return withEdgeCache(request, ctx, () => serveSitemap());
    }
    if (request.method === "GET" && path === "/robots.txt") {
      return withEdgeCache(request, ctx, async () => serveRobots());
    }

    return serveStaticAsset(request, env);
}

export default {
  async fetch(request, env, ctx) {
    return withSecurityHeaders(await route(request, env, ctx));
  },
};
