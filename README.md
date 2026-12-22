# Viral Bazar

Viral Bazar e-commerce website — household items, games and showpieces, cash on delivery across Bangladesh, WhatsApp ordering.

- Live site: https://viral-bazar.pages.dev
- WhatsApp: 01325-252615
- Facebook: https://www.facebook.com/viralbazaarbsl

## Code structure

The website code is split into separate files for easier editing:

- `index.html` — page HTML structure
- `assets/css/` — 11 numbered stylesheets, in load order
- `assets/js/` — 22 numbered JavaScript files, in load order
- `assets/` — product, hero and logo images
- `_worker.js` — Cloudflare Pages server-side dynamic layer (SSR homepage/product pages, sitemap, same-origin `/api` proxy to Supabase)

See `assets/FILE-MAP.md` for what each file contains and `assets/CHANGES.md` for the change list. Do not change the numbered file order: later files use functions and variables from earlier files.

Products, prices, stock, settings and reviews load live from Supabase, so admin/AI changes appear without a redeploy. A push to `main` deploys automatically to Cloudflare Pages.
