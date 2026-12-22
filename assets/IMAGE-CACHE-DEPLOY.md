# Viral Bazar — Image + Cache Optimization Deploy Note

## Deployed 2026-12-22 (binary fallback)

GitHub push tool UTF-8 snapshot only — `assets/card/*-600.webp` আর
`assets/vb-*.jpg` binary push reject হয়েছে (`is not UTF-8`, কিছুই
push হয়নি)। তাই live deploy-এ known-SKU card/detail ছবি repo-তে
আগে থেকেই থাকা ফাইলে point করা হয়েছে:

| SKU | Live ছবি | SKU | Live ছবি |
|---|---|---|---|
| VB-CLEAN-001 | `/assets/img-3.jpg` | VB-PEN-001 | `/assets/img-4.jpg` |
| VB-GLOVE-001 | `/assets/img-5.jpg` | VB-NAIL-001 | `/assets/img-6.jpg` |
| VB-BATH-001 | `/assets/img-7.jpg` | VB-SOAP-001 | `/assets/img-8.jpg` |
| VB-PLATE-001 | `/assets/img-9.jpg` | VB-ICE-001 | `/assets/img-10.jpg` |
| VB-SINK-001 | `/assets/img-11.jpg` | VB-SPRAY-001 | `/assets/img-12.jpg` |
| VB-BRUSH-001 | `/assets/img-13.jpg` | VB-APRON-001 | `/assets/img-14.jpg` |
| VB-HOLDER-001 | `/assets/img-15.jpg` | VB-HOLDER-002 | `/assets/img-16.jpg` |
| VB-HOTBAG-001 | `/assets/img-17.jpg` | VB-WIPER-001 | `/assets/img-18.jpg` |
| VB-MOUTH-001 | `/assets/img-19.jpg` | VB-BODY-001 | `/assets/img-20.jpg` |
| VB-SCRUB-001 | `/assets/img-21.jpg` | VB-NOZZLE-001 | `/assets/img-22.jpg` |
| VB-PILLOW-001 | `/assets/img-23.jpg` | VB-OIL-001 | `/assets/img-24.jpg` |
| VB-NEB-001 | `/assets/img-25.jpg` | | |

Mapping pixel-compare দিয়ে verify করা (প্রতিটা img ফাইল ঠিক ওই
product-এরই ছবি)। Worker-এর `LOCAL_PRODUCT_IMAGES`-এ card ও full
দুটোই এই একই ফাইল; বাকি সব — SSR/API/OG rewrite, homepage/
product/API `s-maxage=60, stale-while-revalidate=300`, sitemap/
robots 3600, static immutable/moderate cache, `_headers`, POST/
order/auth/admin `no-store` — নিচের spec অনুযায়ীই deploy হয়েছে।
WebP card গুলো preview-র `assets/card/`-এ রয়ে গেছে; Hasan
manually GitHub-এ upload করলে map বদলে WebP-তে switch করা যাবে
(1,365,989 → 1,038,350 bytes)।

---

## Original spec (WebP version)

এই preview-তে storefront code আর optimized ছবি তৈরি। Live site-এ
কার্যকর করতে deploy-এর সময় নিচের তিনটা জিনিস একসাথে যাবে:

1. `index.html` + পুরো `assets/` (নতুন `assets/card/*-600.webp`সহ)
2. GitHub repo root-এর `_worker.js`-এ নিচের exact change
3. GitHub repo root-এ নতুন `_headers` ফাইল (নিচের content)

`_worker.js` আর `_headers` preview artifact-এর অংশ নয়; ওগুলো
Cloudflare Pages repo root-এ থাকে। Worker change না করলে client-side
local image preference কাজ করবে, কিন্তু SSR payload/JSON-LD/API-তে
known SKU-র Supabase Storage URL থেকে যাবে আর edge cache-ও পুরোপুরি
চালু হবে না।

## Measured image weight

- 23টা known product-এর Supabase/full poster মোট: **5,082,511 bytes**
- আগের local card JPG (600–800px) মোট: **1,365,989 bytes**
- নতুন local card WebP (600×600, quality 76) মোট: **1,038,350 bytes**
- প্রথম 12টা product: full **2,655,138** → আগের card **709,004** →
  নতুন card **543,838 bytes**
- Hero: `img-2.jpg` **39,847** → একই ছবির `hero-default.webp`
  **27,416 bytes**

Product detail-এ 1200px local full JPG থাকবে; card/cart/wishlist/
dashboard/search/department/hero featured-এ 600px WebP যাবে।

## 1) `_worker.js`: known-SKU local image map + rewrite

`SITE_ORIGIN` constant-এর পরে বসবে:

```js
const LOCAL_PRODUCT_IMAGES = {
  "VB-CLEAN-001": { card: "/assets/card/vb-clean-001-600.webp", full: "/assets/vb-clean-001.jpg" },
  "VB-GLOVE-001": { card: "/assets/card/vb-glove-001-600.webp", full: "/assets/vb-glove-001.jpg" },
  "VB-NAIL-001": { card: "/assets/card/vb-nail-001-600.webp", full: "/assets/vb-nail-001.jpg" },
  "VB-BATH-001": { card: "/assets/card/vb-bath-001-600.webp", full: "/assets/vb-bath-001.jpg" },
  "VB-SOAP-001": { card: "/assets/card/vb-soap-001-600.webp", full: "/assets/vb-soap-001.jpg" },
  "VB-PLATE-001": { card: "/assets/card/vb-plate-001-600.webp", full: "/assets/vb-plate-001.jpg" },
  "VB-ICE-001": { card: "/assets/card/vb-ice-001-600.webp", full: "/assets/vb-ice-001.jpg" },
  "VB-SINK-001": { card: "/assets/card/vb-sink-001-600.webp", full: "/assets/vb-sink-001.jpg" },
  "VB-SPRAY-001": { card: "/assets/card/vb-spray-001-600.webp", full: "/assets/vb-spray-001.jpg" },
  "VB-BRUSH-001": { card: "/assets/card/vb-brush-001-600.webp", full: "/assets/vb-brush-001.jpg" },
  "VB-APRON-001": { card: "/assets/card/vb-apron-001-600.webp", full: "/assets/vb-apron-001.jpg" },
  "VB-HOLDER-001": { card: "/assets/card/vb-holder-001-600.webp", full: "/assets/vb-holder-001.jpg" },
  "VB-HOLDER-002": { card: "/assets/card/vb-holder-002-600.webp", full: "/assets/vb-holder-002.jpg" },
  "VB-PEN-001": { card: "/assets/card/vb-pen-001-600.webp", full: "/assets/vb-pen-001.jpg" },
  "VB-HOTBAG-001": { card: "/assets/card/vb-hotbag-001-600.webp", full: "/assets/vb-hotbag-001.jpg" },
  "VB-WIPER-001": { card: "/assets/card/vb-wiper-001-600.webp", full: "/assets/vb-wiper-001.jpg" },
  "VB-MOUTH-001": { card: "/assets/card/vb-mouth-001-600.webp", full: "/assets/vb-mouth-001.jpg" },
  "VB-BODY-001": { card: "/assets/card/vb-body-001-600.webp", full: "/assets/vb-body-001.jpg" },
  "VB-SCRUB-001": { card: "/assets/card/vb-scrub-001-600.webp", full: "/assets/vb-scrub-001.jpg" },
  "VB-NOZZLE-001": { card: "/assets/card/vb-nozzle-001-600.webp", full: "/assets/vb-nozzle-001.jpg" },
  "VB-PILLOW-001": { card: "/assets/card/vb-pillow-001-600.webp", full: "/assets/vb-pillow-001.jpg" },
  "VB-OIL-001": { card: "/assets/card/vb-oil-001-600.webp", full: "/assets/vb-oil-001.jpg" },
  "VB-NEB-001": { card: "/assets/card/vb-neb-001-600.webp", full: "/assets/vb-neb-001.jpg" },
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

/* Known SKU: API/SSR image_url becomes the Cloudflare 600px card,
   image_full_url + gallery main become the Cloudflare 1200px full.
   Unknown/future admin-uploaded products are returned untouched, so
   their Supabase image_url keeps working. Genuine extra gallery
   photos are preserved; only the Storage copy of the main poster is
   removed. */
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
```

এরপর এই integration point-গুলো বদলাবে:

```js
// fetchLiveData(): products rewrite করে return
return {
  products: rewriteProductRows(products),
  shop_settings: settings,
  reviews,
  fetched_at: new Date().toISOString(),
};

// productImage(): OG/JSON-LD-তে absolute local full image
function productImage(p) {
  const local = localImagesForSku(p && p.sku);
  if (local) return SITE_ORIGIN + local.full;
  return (p && (p.image_full_url || p.image_url)) ||
    (SITE_ORIGIN + "/assets/hero-default.webp");
}

// serveProductPage(): row পাওয়ার পরপরই
product = Array.isArray(rows) && rows[0] ? rewriteProductImages(rows[0]) : null;

// catalogSearch(): response বানানোর আগে
if (Array.isArray(data.items)) data.items = rewriteProductRows(data.items);

// proxyRest(): শুধু product endpoint-এ rewrite; settings/reviews নয়
async function proxyRest(path, rewriteProducts) {
  try {
    const data = await sbRest(path);
    return jsonResponse(rewriteProducts ? rewriteProductRows(data) : data, CACHE_60);
  } catch (e) {
    return jsonResponse({ error: "Upstream data unavailable" }, "no-store", 502);
  }
}
// /api/products আর /api/products/<slug> call-এ proxyRest(path, true)
```

## 2) `_worker.js`: edge cache + static asset cache

Helper-গুলো `htmlResponse`-এর আগে বসবে:

```js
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
```

Header মানগুলো:

```js
// htmlResponse(): homepage + /product/<sku>
headers.set("Cache-Control", CACHE_60);

// serveHomepage(): Supabase fail হলে fallback HTML cache নয়
if (!data || !Array.isArray(data.products)) {
  const fallback = htmlResponse(html);
  fallback.headers.set("Cache-Control", "no-store");
  return fallback;
}

// catalogSearch() success + proxyRest() success: CACHE_60
// sitemap success: CACHE_3600; Supabase fail/empty হলে no-store
// robots: CACHE_3600
// proxyFunction() + /api/cart/quote + সব error: no-store (আগের মতোই)
```

Route dispatch-এ public GET-গুলো `withEdgeCache` দিয়ে যাবে।
Homepage/product query string cache key থেকে বাদ যাবে, যাতে
`?q=...` জাতীয় visit আলাদা cache entry না বানায়; catalog search-এর
query key-তে থাকবে:

```js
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
```

খেয়াল: price/stock/product বদলালে homepage, product page আর public
API সর্বোচ্চ প্রায় 60 সেকেন্ড পুরোনো থাকতে পারে। Order, auth, admin,
coupon, tracking, courier, cart quote কখনো cache হবে না।

## 3) Repo root `_headers`

Worker থাকলে worker-এর header-ই authoritative; `_headers` static
fallback হিসেবে থাকবে:

```text
/assets/card/*
  Cache-Control: public, max-age=31536000, immutable

/assets/css/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/js/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
```

CSS/JS-এর 1-year immutable cache worker শুধু `?v=` version query
থাকলেই দেবে। `index.html`-এর বর্তমান version:
`20261222-imgcache1`। পরের code deploy-এ এই version বাড়াতে হবে,
নইলে browser পুরোনো CSS/JS ধরে রাখতে পারে।

## Deploy-এর পর verification

```bash
curl -s https://viral-bazar.pages.dev/ | grep -o 'product-images/[^" ]*' | head
# known SKU-র জন্য কোনো output থাকবে না

curl -s https://viral-bazar.pages.dev/api/products | grep -o 'assets/img-[0-9]*\.jpg' | wc -l
# 23 (card) + 23 (full) + gallery

curl -s 'https://viral-bazar.pages.dev/api/catalog/search?q=nebulizer'
# image_url = .../assets/img-25.jpg

curl -sD - -o /dev/null https://viral-bazar.pages.dev/
curl -sD - -o /dev/null https://viral-bazar.pages.dev/product/VB-NEB-001
# Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=300

curl -sD - -o /dev/null https://viral-bazar.pages.dev/assets/img-25.jpg
# Cache-Control: public, max-age=31536000, immutable

curl -sD - -o /dev/null 'https://viral-bazar.pages.dev/assets/js/01-settings-and-data.js?v=20261222-imgcache1'
# Cache-Control: public, max-age=31536000, immutable
```
