# Viral Bazar — File Map (কোন ফাইলে কী আছে)

Website-এর code আলাদা আলাদা ফাইলে ভাগ করা, যাতে edit করার সময় শুধু
দরকারি ফাইলটা খুললেই হয়। ফাইলের নামের আগের নম্বর = load order
(index.html ওই 순서েই লোড করে)। **নম্বরের 순서 বদলাবেন না।**

## Structure

```
index.html                  — শুধু page-এর HTML structure (header, sections, footer)
assets/
  FILE-MAP.md               — এই ফাইল
  CHANGES.md                — কি কি চেঞ্জ হয়েছে তার তালিকা
  css/                      — সব stylesheet (11টা ফাইল)
  js/                       — সব JavaScript (22টা ফাইল)
  img-3.jpg … img-25.jpg    — 23টা known product-এর Cloudflare ছবি (live)
  card/*-600.webp           — একই ছবির 600px WebP (preview-তে তৈরি, live-এ manual upload লাগবে)
  IMAGE-CACHE-DEPLOY.md     — live _worker.js + _headers cache deploy note
  *.jpg / *.png / *.webp    — product full, hero ও logo ছবি
```

## Dynamic data কোথা থেকে আসে

Site full dynamic: product, price, stock, settings, reviews — সব
Supabase থেকে live লোড হয় (`js/16-live-content-and-init.js`)।
Admin panel বা AI API দিয়ে Supabase-এ কিছু বদলালে site-এ নিজে
থেকেই update হয়, redeploy লাগে না। `js/01-settings-and-data.js`-এ
যে product data আছে সেটা শুধু offline fallback।

## assets/js/ — কোন কাজের জন্য কোন ফাইল

| ফাইল | কী আছে |
|---|---|
| `00-theme-and-language-init.js` | Page খোলার আগেই saved ভাষা (বাংলা/English) ও light/dark restore |
| `01-settings-and-data.js` | Shop settings, fallback product/category data, 64 জেলা + থানা list |
| `02-cart-wishlist-orders.js` | Cart, wishlist, order state, toast message |
| `03-product-cards-and-reviews.js` | Product card, homepage section, customer reviews |
| `04-product-detail.js` | Product detail page (`#product/...`) ও share link |
| `05-checkout.js` | Checkout steps, জেলা/থানা search |
| `06-order-system-and-tracking.js` | Order place (Supabase), order tracking, invoice/PDF |
| `07-admin-panel-core.js` | Admin panel entry, Supabase auth + roles |
| `08-growth-features.js` | Facebook Pixel / Google Analytics, coupon, payment options |
| `09-server-quote-and-address-book.js` | Server cart quote (দাম/delivery server হিসাব করে), saved address book, customer account + dashboard panel, confirm-password/phone signup |
| `10-admin-auth-and-data.js` | Admin login, design preview, admin data loading |
| `11-admin-views.js` | Admin dashboard views, wholesale cost + profit report |
| `12-admin-collections-and-actions.js` | Admin category/brand/coupon, review moderation, team, actions |
| `13-visual-customizer.js` | Visual Customizer (no-code design editor) |
| `14-theme-customization.js` | Theme Customization editor, API & AI connection |
| `15-autosave-and-backup.js` | Auto-save draft, history, soft delete, backup/export |
| `16-live-content-and-init.js` | **Live dynamic layer** — Supabase থেকে render, ভাষা, events, init |
| `17-shop-design-behaviour.js` | Sidebar/menu, category pill, hero slide, trending row |
| `18-departments-and-courier.js` | Department rows, courier settings (admin) |
| `19-seller-panel.js` | Seller order inbox + Telegram alert panel |
| `20-catalog-search-and-filters.js` | Search (বাংলা/English), filter, sort, load-more |
| `21-hero-and-promo.js` | Hero banner ও promo card wiring |

## assets/css/ — কোন design-এর জন্য কোন ফাইল

| ফাইল | কী আছে |
|---|---|
| `01-base.css` | Base colour/token ও core layout |
| `02-admin-and-toast.css` | Admin panel component ও toast |
| `03-dark-redesign.css` | Dark theme layer |
| `04-visual-customizer.css` | Customizer design application |
| `05-shop-design-system.css` | মূল Shop design: সাদা background, কালো লেখা, purple `#5433eb`, Inter + Hind Siliguri |
| `06-shop-overrides.css` | Product card/detail ও themed surface override |
| `07-coupons-and-account.css` | Coupon, payment option, customer account |
| `08-autosave-and-backup.css` | Auto-save/history/backup UI |
| `09-reviews-and-mobile.css` | Customer reviews section + mobile hero optimisation (≤767px) |
| `10-catalog-search.css` | Search suggestion, filter bar, load-more |
| `11-server-quote-and-address.css` | Server quote note ও address book |

## Edit করার নিয়ম

1. যে অংশ বদলাতে চান, শুধু সেই ফাইলটা edit করুন।
2. ফাইলের নম্বর/order বদলাবেন না — পরের ফাইল আগের ফাইলের
   function/variable ব্যবহার করে।
3. JS ফাইলগুলো plain classic script (module/`eval` নয়) — phone
   webview-তে module ও string থেকে চালানো code block হয়ে যায়,
   তখন product দেখা যায় না ও menu কাজ করে না।
4. Deploy-এর সময় `index.html` + পুরো `assets/` folder একসাথে
   যাবে (GitHub/Cloudflare-এ `_worker.js` আলাদা থাকে, সেটা
   server-side dynamic rendering-এর জন্য)।
5. CSS/JS reference-এ `?v=20261222-imgcache1` cache version আছে।
   Code বদলে deploy করলে `index.html`-এর সব CSS/JS reference-এ
   এই version বাড়াতে হবে, নইলে immutable cache পুরোনো file ধরতে পারে।
6. Known 23 SKU-র ছবি Cloudflare local asset থেকে যাবে:
   card ও detail দুটোতেই repo-র `assets/img-3.jpg` …
   `assets/img-25.jpg` (SKU অনুযায়ী mapping
   `js/01-settings-and-data.js`-এর PRODUCTS-এ)। নতুন
   admin-uploaded product-এর Supabase `image_url` আগের মতোই চলবে।
