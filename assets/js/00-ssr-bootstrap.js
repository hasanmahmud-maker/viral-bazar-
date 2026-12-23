/* Viral Bazar — live SSR bootstrap (Cloudflare worker only).
   The worker injects the server-rendered catalogue as a JSON data
   block (<script type="application/json" id="vb-ssr-data">) followed
   by this same-origin script, so the strict CSP (script-src 'self',
   no 'unsafe-inline') never blocks the SSR payload the way the old
   inline injection would have been blocked. In the design preview
   this file is not referenced and nothing here runs. */
(function () {
  "use strict";
  window.__VB_API_BASE__ = "/api";
  var el = document.getElementById("vb-ssr-data");
  if (!el) return;
  var ssr = null;
  try { ssr = JSON.parse(el.textContent || "null"); } catch (e) { ssr = null; }
  if (!ssr || typeof ssr !== "object") return;
  if (ssr.product) {
    window.__VB_SSR_PRODUCT__ = ssr.product;
    if (ssr.product.sku && !location.hash) {
      try {
        history.replaceState(null, "", "/product/" + encodeURIComponent(ssr.product.sku) +
          "#product/" + encodeURIComponent(ssr.product.sku));
      } catch (e) {}
    }
    return;
  }
  window.__VB_SSR__ = ssr;
  if (!window.fetch) return;
  var orig = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      var u = typeof input === "string" ? input : (input && input.url) || "";
      var m = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
      if (m === "GET" && u.indexOf("/rest/v1/") > -1) {
        var rows = null;
        if (u.indexOf("/rest/v1/products") > -1) rows = ssr.products;
        else if (u.indexOf("/rest/v1/shop_settings") > -1) rows = ssr.shop_settings;
        else if (u.indexOf("/rest/v1/review_screenshots") > -1 && u.indexOf("status=eq.approved") > -1) rows = ssr.reviews;
        if (rows) {
          return Promise.resolve(new Response(JSON.stringify(rows), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }));
        }
      }
    } catch (e) {}
    return orig(input, init);
  };
})();
