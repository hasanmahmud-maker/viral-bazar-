# Viral Bazar 2.0 — কি কি চেঞ্জ হয়েছে (Changes)

আগের single-file export বাদ। এখন code আলাদা আলাদা ফাইলে, যাতে পরে
editing সহজ হয়। Design ও functionality আগের মতোই — শুধু গঠন আর
নিচের fix/feature গুলো যোগ হয়েছে।

## এখনকার ফাইল structure

```
index.html                  — শুধু page-এর HTML structure (62,733 bytes)
assets/
  FILE-MAP.md               — কোন ফাইলে কী আছে (বাংলা + English)
  CHANGES.md                — এই ফাইল
  css/  (11টা ফাইল)         — 01-base.css … 11-server-quote-and-address.css
  js/   (22টা ফাইল)         — 00-theme-and-language-init.js … 21-hero-and-promo.js
  *.jpg / *.png / *.webp    — 23টা product ছবি, hero ও logo (65টা image ফাইল)
```

ফাইলের নামের আগের নম্বর = load order। অর্থহীন `app-36.js` /
`style-1.css` নাম আর নেই — প্রতিটা ফাইলের নামেই বোঝা যায় ভেতরে কী।

## চেঞ্জের তালিকা

1. **আলাদা ফাইল structure** — এক ফাইলে সব code নয়। Cart বদলাতে
   `js/02-cart-wishlist-orders.js`, checkout বদলাতে `js/05-checkout.js`,
   admin বদলাতে `js/10`–`12`, design বদলাতে `css/05-shop-design-system.css`।
2. **Plain script fix** — storefront code আর string থেকে `eval()` দিয়ে
   চলে না, module-ও নয়। Phone webview-তে ওটাই block হচ্ছিল বলে product
   দেখা যাচ্ছিল না আর menu click-এ সাড়া দিত না। এখন সরাসরি plain
   classic script ফাইল।
3. **23টা real product fallback** — `js/01-settings-and-data.js`-এ
   23টা SKU (VB-NEB-001, VB-SPRAY-001 ইত্যাদি) ছবি/দামসহ আছে।
   Remote (Supabase) list খালি এলে guard আছে — product মুছে যাবে না।
   Live data Supabase থেকেই আসে (`js/16-live-content-and-init.js`),
   admin/AI দিয়ে বদলালে redeploy ছাড়াই update হয়।
4. **Square white logo** — দুই পাশের logo-ই (বামে header, ডানে cart-এর
   পাশে একদম screen-এর ডান ধারে) square 1:1, হালকা rounded corner,
   white background (`assets/vb-logo.png`)। Circle shape নেই।
5. **Heading design fix** — section heading-এর প্রথম অক্ষরে লেগে থাকা
   blue/purple element সরানো হয়েছে (Featured Products, Trending Now,
   Viral products, Our Team, What our customers say)। সঙ্গে category
   pill-এর লাল glow, promo banner-এর গোলাপি border, hero arrow,
   mobile Facebook/floating button, footer logo/link font, team card
   ও bottom nav-এর spacing ঠিক করা হয়েছে।
6. **Search ও filter (Phase 2)** — বাংলা/English search with suggestion,
   category/price/availability filter, sort, load-more pagination,
   clear-all/empty state (`js/20-catalog-search-and-filters.js`,
   `css/10-catalog-search.css`)।
7. **Server quote ও address book (Admin Ops Phase 2)** — cart/checkout-এ
   দাম, coupon ছাড় ও delivery charge server থেকে যাচাই হয়
   (Barishal ৳60, অন্য জেলা ৳135), saved address book, duplicate
   order আটকাতে idempotency, Bangla digit phone support
   (`js/09-server-quote-and-address-book.js`,
   `css/11-server-quote-and-address.css`)। COD live, bKash/Nagad
   Coming soon।
8. **Mobile hero optimisation** — আপনার `style-9.css`-এর mobile
   (≤767px) compact hero এখন `css/09-reviews-and-mobile.css`-এ আছে।
9. **Reviews** — পেজের একদম নিচে customer review (নাম, অভিজ্ঞতা,
   5-star); review ছবি শুধু admin panel থেকে যোগ হয়।

## খেয়াল রাখবেন

- এই preview-তে আছে `index.html` + পুরো `assets/` folder।
  `_worker.js` (Cloudflare server-side dynamic layer) preview-র অংশ
  নয় — সেটা deploy bundle-এ আলাদা থাকে। Live deploy-এর সময়
  `index.html` + `assets/` + `_worker.js` একসাথে GitHub-এ যাবে।
- ফাইলের নম্বর/order বদলাবেন না — পরের ফাইল আগের ফাইলের
  function/variable ব্যবহার করে।
- 2026-12-22-এ Hasan-এর নির্দেশে এই separated-file version live deploy করা হয়েছে।
