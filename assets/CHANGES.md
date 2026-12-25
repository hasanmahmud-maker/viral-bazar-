# Viral Bazar 2.0 — কি কি চেঞ্জ হয়েছে (Changes)

## 2026-12-24 — ফোনে পড়ার মতো লেখা (phone1)

- শুধু ফোনে: ক্যাটাগরির পোস্টার পুরো দেখা যায়, প্রোডাক্ট দুই কলাম, কার্ট/চেকআউট ও বাকি লেখা বড়, খালি ক্যাটাগরি লুকানো।
- হেডার, হিরো, অ্যাডমিন প্যানেল, পিসি ও ট্যাবলেট অপরিবর্তিত।

## 2026-12-24 — ফোনে "Desktop site" এর মতো ভিউ (desk1)

- ফোনে সাইট ও অ্যাডমিন প্যানেল এখন 980px চওড়া ডেস্কটপ লেআউটে দেখায়। পিসি ও ট্যাবলেট অপরিবর্তিত।

## 2026-12-24 — থিম কাস্টমাইজার, ১০টা হিরো ছবি, অ্যাডমিন ডিজাইন ঠিক (studio1)

- পুরনো "থিম কাস্টমাইজেশন" আর "Visual Customizer" মিলিয়ে এখন একটাই থিম কাস্টমাইজার।
- হিরোতে ১০টা পর্যন্ত ছবি, ক্রম বদল, মোছা, প্রতি স্লাইডে আলাদা লেখা।
- নতুন হোমপেজের লেখা এখন কাস্টমাইজার থেকে বদলানো যায়।
- ফোনে: নিচে Preview/Reset/Draft/Publish বার, টেবিল লেবেলসহ কার্ড।
- courier, seller, profit, history, team, API, dashboard পাতার এলোমেলো লেআউট ঠিক।

## 2026-12-24 — Admin panel glitch fix (PREVIEW, live deploy হয়নি)

- **Google / password-reset login-এর পর panel নিজে নিজে বন্ধ হয়ে যেত:**
  OAuth return panel খোলার পরপরই hash router সেটা আবার বন্ধ করে
  storefront-এ ফেলে দিত। এখন প্রথম route-এ panel বন্ধ হয় না।
- **Mobile-এ login card-এর নিচের অংশে পৌঁছানো যেত না:** card
  viewport-এর বাইরে বেড়ে যেত, scroll আটকে থাকত — Design Preview
  button-ই চাপা যেত না। এখন login screen ভেতরে scroll হয়।
- **Panel-এর sidebar চাপা ছিল:** app shell grid-এর বদলে flex হয়ে
  যাচ্ছিল। এখন sidebar পুরো 16.5rem, KPI সংখ্যা আর ভাঙে না,
  date-range select নিজের মাপে, dashboard-এ greeting/KPI আগে,
  fraud checker নিচে, Top Selling / seller alert / courier cell-এর
  জড়ানো লেখা আলাদা লাইনে।
- **Tablet (861–1023px)-এ menu খুলত না:** burger এখন 1024px-এর
  নিচে sidebar খোলে; desktop-এ burger sidebar লুকায়/দেখায়।
- **Mobile table অক্ষরে অক্ষরে ভাঙত:** এখন প্রতিটা row card হয়ে
  stack হয়, sideways scroll নেই।
- Server permission যাচাই fail হলে "not approved" না বলে আসল কারণ
  + Retry verification button দেখায় (অনুমতি আগের মতোই শুধু
  server profile থেকে; email দিয়ে কোনো ছাড় নেই)।
- Admin storefront-এ আগের মতোই লুকানো: শুধু domain-এর পরে
  `#admin` লিখলেই login আসে। Cache-bust adminfix1।

## 2026-12-24 (ভোর) — Glitch fix sweep (PREVIEW, live deploy হয়নি — Hasan confirm করলে deploy)

- Mobile hero: ছবি exact 3:2 frame-এ (360px→360×240, 390px→390×260,
  430px→430×287), পুরো ছবি, crop/stretch নেই; লেখা/বাটন ছবির নিচে।
  Desktop hero আগের মতোই (650px full-bleed)।
- Admin hide: footer / mobile menu / three-dot menu থেকে Admin Panel ও
  Admin Preview link সরানো; team card-এর "add details from admin" লেখাও
  সরানো ("Details coming soon")। Admin শুধু domain-এর পরে #admin লিখলে
  login screen আসে; #admin-preview-ও login-এই যায়, Design Preview শুধু
  login screen-এর button থেকে।
- My Account (PC): sign-in drawer 74rem থেকে 34rem, Welcome লেখা এক
  কলামে, Email/Phone tab icon+লেখা এক লাইনে, সব row একই edge-এ।
  Signed-in dashboard আগের wide shell-এই থাকে।
- Mobile human icon: 400px-এর নিচে hide করা ছিল, এখন সব phone width-এ
  header-এ দেখা যায়, tap করলে account খোলে।
- আরো glitch fix: dark mode পুরো page-এ কাজ করে (আগে শুধু header কালো
  হতো, EN লেখা অদৃশ্য ছিল); search suggestion box জায়গামতো full-width,
  search input-এর বাড়তি border সরানো, duplicate result লুকানো; catalog
  filter bar নিজের full row-তে; cart/wishlist Remove icon+লেখা এক লাইনে;
  product page-এ Add to Cart ও delivery/checked/help row গোছানো;
  drawer close button ডান edge-এ; district নাম পুরো লিখলে dropdown বন্ধ;
  footer newsletter input dark footer-এ পড়া যায়; review textarea
  placeholder clip হয় না; duplicate trust-strip (svcRow) সরানো।
- Preview load: bundle 15MB → 6.5MB, file 164 → 123। Unused পুরনো sample
  ছবি (blender/football/moon ইত্যাদি) আর vb-*-001.jpg duplicate গুলো বাদ —
  product ছবি img-3…img-25.jpg-ই ব্যবহার হয়, কোনো card ভাঙেনি (probe-এ
  যাচাই)। Cache-bust glitchfix1।
- Option sweep (desktop+mobile probe): menu, search, category, filter/
  sort/load-more, product card/detail, wishlist, cart, checkout validation
  + district delivery charge (Barishal ৳60), track, my orders, language
  BN/EN, dark/light, three-dot, footer, newsletter, review stars — সব
  কাজ করে; উপরের glitch গুলোই ভাঙা ছিল, সব fix ও re-verify করা।

## 2026-12-24 (রাত) — Hero আগের design-এ ফেরত + mobile-এ PC-র মতো composition (live deploy হয়েছে, commit caebc5d1)

Hasan-এর নির্দেশে শেষ hero edit (3:2 frame, ছবি উপরে + লেখা নিচে)
সম্পূর্ণ বাদ। Hero ফিরে গেছে তার পছন্দের editorial design-এ
(401b1fa5): full-bleed photo background, বামে লেখা ছবির উপর,
Ken Burns animation, progress bar + chevron নিচে, কোনো product
card নেই। Desktop একদম আগের মতোই। Mobile-এ শুধু responsive
tweak যাতে PC-র মতোই দেখায়: kicker এক লাইনে, দুই button পাশাপাশি,
লেখা বাম দিকে সীমাবদ্ধ যাতে ডানে ছবি দেখা যায়, shade একটু
শক্ত যাতে লেখা পড়া যায়। রঙ/font/layout/design বদলায়নি।
Hasan-এর নির্দেশে live deploy হয়েছে (preview panel load না হওয়ায় সরাসরি live-এ)। সাথে load fix: script defer, নিচের ছবি lazy, cache-bust loadfix1।

## 2026-12-24 — Hero image aspect-ratio lock + phone/PC equal optimization (live deploy হয়েছে, পরে বাতিল — উপরে দেখো)

Hero ছবি এখন phone আর PC — দুটোতেই একই aspect ratio-তে, পুরোটা
দেখা যায়; crop/stretch হয় না। একটাই fixed 3:2 frame সব width-এ,
ভেতরে object-fit:contain: slide 1 (1800x1202) ও slide 2
(1800x1200) ঠিক 3:2 বলে frame পুরো ভরে, slide 3 (1800x1013,
16:9) একই frame-এর ভেতরে পুরোটা বসে (dark ground ছবির সাথে
মেশে)। Admin থেকে বসানো যেকোনো ratio-র hero ছবিও পুরোটা দেখাবে।
Phone-এ ছবি উপরে পুরো width-এ (height = width x 2/3), লেখা/বাটন
নিচে; PC-তে লেখা বামে, ছবি ডানে — লেখা ছবিকে ঢাকে না। Ken Burns
zoom (scale 1.09, edge crop করত) বদলে scale .985 -> 1 settle
animation; fade, stagger, progress bar, chevron, auto-slide সব
আগের মতোই, hero-তে কোনো product card নেই। সাথে responsive
sweep: filter pill এখন phone-এ wrap হয় (sideways scroll নয়),
ছোট phone-এ product-card বাটনের লেখা clip হয় না, announcement
bar wrap হয়, 400px-এর নিচে header-এ account icon ⋮ menu-তে
থাকে যাতে logo/icon চাপা না পড়ে। Product card (4/4.6) ও
category card (3/4) ratio আগের মতোই অপরিবর্তিত।

## 2026-12-23 — Admin link fix + three-dot (⋮) menu ফেরত (preview)

Admin Panel / Admin Preview link এখন hash-navigation-এর উপর নির্ভর
করে না: click সরাসরি panel খোলে (22-editorial-ui.js-এ delegation,
data-admin-open), hash route শুধু deep-link fallback। সব asset-এর
version bump (adminfix1) যাতে পুরনো cache মিশতে না পারে। Header-এর
ডানদিকে cart-এর পাশে three-dot (⋮) menu ফেরত এসেছে (mobile +
desktop, editorial style): My Account, My Orders, Track Order,
Wishlist, Cart, Admin Panel, Admin Preview, Language EN/বাংলা,
Light/Dark — সব item আগের action-এই wired, BN/EN label সহ।

## 2026-12-23 — Editorial Storefront সম্পূর্ণ redesign (preview)

Hasan-এর দেওয়া `viral_bazaar_editorial_storefront.html` ফাইলটাই এখন
নতুন UI, আক্ষরিকভাবে: sticky header (category বামে, logo মাঝে,
search + icon ডানে), slide-down search overlay, বড় hero carousel
(progress bar + chevron), tall category card, obsidian marquee,
dark trending section, editorial product card (neutral Add to Cart /
espresso Order Now), surface department section, trust strip, dark
footer + newsletter। পুরনো Shop design (বেগুনি, pill search, পুরনো
hero/header/card/footer) সম্পূর্ণ বাদ — শুধু logo artwork আগেরটাই।
Admin panel-ও একই editorial ভাষায় নতুন UI (obsidian sidebar, paper
content, Playfair heading), সব option আগের মতোই। কোনো functionality
বাদ যায়নি: 23 product, search/typeahead/filter/sort/load-more, cart,
wishlist, checkout (64 জেলা + থানা, district অনুযায়ী delivery charge),
coupon, COD, WhatsApp/Messenger, Track Order, customer account +
dashboard, reviews, Bangla/English, light/dark, team, customizer,
seller panel, fraud checker, backup/history, AI API — সব আছে।
CSS এখন 7টা Editorial ফাইলে (`assets/css/01`–`07`), নতুন
`js/22-editorial-ui.js`। Customizer-এর default রঙ/ফন্টও Editorial;
আগের saved design-এর legacy বেগুনি/সাদা default আপনাআপনি Editorial
palette-এ map হয়। Preview only — live deploy Hasan-এর go-ahead ছাড়া নয়।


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

## 2026-12-22 (রাত) — My Account fix + redesign

1. **Order leak fix** — নতুন account-এ আর device-এর পুরোনো local order
   (যেমন test #ORD-1003 Mini USB Blender) দেখা যাবে না। Account-এর
   My Orders-এ শুধু ওই account-এর server order; order না থাকলে
   empty state। Guest My Orders / Track Order আগের মতোই।
2. **District + Thana/Upazila** — My details ও Saved addresses দুই
   form-এই checkout-এর মতো searchable ৬৪ জেলা + নির্ভরশীল
   থানা/উপজেলা তালিকা (বাংলা/English search)। Save করলে preselected
   হয়ে ফিরে আসে, checkout-এও prefill হয়।
3. **Add to Cart button** — outline বাদ, হালকা ধূসর fill
   (`--vb-soft` #f2f4f5), Order Now বেগুনি — product card, hero
   strip ও product page সব জায়গায় একই।
4. **My Account redesign** — avatar/name/email header, orders/cart/
   wishlist stat, tab: My details, Saved addresses, My orders,
   My cart (quantity/remove/total/checkout), Wishlist
   (add-to-cart/remove)। Count live update হয়, empty state-এ
   shop button। Bangla/English + light/dark দুটোই।

## 2026-12-22 (রাত ২) — Customer Dashboard Panel

1. **Dashboard panel** — সাইন ইন করা customer My Account চাপলেই full
   dashboard: desktop-এ বাম sidebar (Dashboard, My Orders & History
   count badge-সহ, Saved Addresses, Personal Details, My Reviews &
   Q&A, Wallet & Refund Balance, Wishlist, My Cart, Account Settings
   & Security, লাল Sign Out), header-এ "আমার অ্যাকাউন্ট / My Account"।
   Mobile-এ উপরে profile header + Orders/Addresses/Profile/Wallet/
   More tab। সাইন আউট অবস্থায় আগের sign-in form-ই আগে আসে।
2. **আসল সংখ্যা শুধু** — profile card (নাম/ফোন/email), Total Orders,
   Active Orders (mini progress-সহ), Saved Addresses, Wallet ৳0
   (wallet backend এখনো নেই, চালু হলে এখানেই দেখা যাবে বলে নোট)।
   কোনো fake সংখ্যা/Gold Member নেই।
3. **Order timeline** — সর্বশেষ order ও সব order-এ Order Placed →
   Processing → In Transit → Delivered, আসল order_status অনুযায়ী;
   cancelled/returned সৎভাবে আলাদা দেখায়। Track Order, View
   Invoice, Need Help (WhatsApp) button কাজ করে। নতুন account-এ
   পুরনো device order leak fix আগের মতোই আছে।
4. **Address Book** — Default badge-সহ card, edit/delete/default,
   dashed "+ Add New Address" card; form-এ searchable ৬৪ জেলা +
   থানা/উপজেলা। Personal Details-এ নাম/ফোন/email (read-only)/
   জেলা/থানা/ঠিকানা, save হলে checkout-এ prefill।
5. **Reviews/Q&A, Wishlist, Cart** — review লেখার button আসল review
   section-এ নিয়ে যায় (fake review নেই); wishlist add-to-cart/
   remove, cart quantity/remove/total/checkout।
6. **Confirm password + phone** — account তৈরিতে Password + Confirm
   password (মিল না হলে error) আর mobile number (01XXXXXXXXX,
   বাংলা সংখ্যা চলবে) profile-এ সেভ হয়। Dashboard Settings থেকে
   phone বদলানো ও password change (নতুন + confirm) যায়; Google-only
   account-এ সৎ নোট।
7. **Phone sign-up tab** — Email/Phone tab; Supabase phone OTP
   endpoint-এ wired, কিন্তু SMS provider এখনো চালু নেই বলে settings
   check করে "শীঘ্রই আসছে" সৎ message দেখায়, fake OTP নয়। Provider
   চালু হলেই একই UI কাজ করবে।


## 2026-12-22 (রাত ৩) — Image + cache optimization

1. **Local product image** — 23টা known SKU-র card/cart/wishlist/
   dashboard/search/department/hero featured ও product detail ছবি
   এখন Cloudflare-এর repo-তে আগে থেকেই থাকা
   `assets/img-3.jpg` … `assets/img-25.jpg` (600–800px) থেকে যাবে।
   Live Supabase row-এর Storage `image_url` known SKU-তে আর
   storefront/SSR/API-তে ব্যবহার হবে না। নতুন admin-uploaded
   product-এর Supabase ছবি আগের মতোই কাজ করবে। (600px WebP card
   version preview-তে `assets/card/`-এ তৈরি আছে, কিন্তু GitHub
   push tool binary file upload করতে পারে না বলে live-এ repo
   JPG-ই যাচ্ছে; WebP গুলো manually upload করলে পরে switch করা
   যাবে।)
2. **Image weight** — 23টা product ছবি Supabase full poster মোট
   5,082,511 bytes-এর বদলে এখন Cloudflare থেকে মোট 1,365,989
   bytes; Supabase Storage egress এই ছবিগুলোর জন্য প্রায় শূন্য।
   Hero একই ছবির WebP version (39,847 → 27,416 bytes) preload +
   fetchpriority high।
3. **Loading** — hero ও featured প্রথম row eager; বাকি product/
   category/department/search/cart/dashboard ছবি lazy + async decode,
   width/heightসহ যাতে layout shift না হয়।
4. **Cache** — live `_worker.js`-এ known-SKU image rewrite,
   homepage/product/API 60s edge cache (stale-while-revalidate
   300s), sitemap/robots 3600s, static asset immutable/moderate
   cache আর repo-root `_headers` deploy হয়েছে
   (`assets/IMAGE-CACHE-DEPLOY.md`)। Price/stock বদল সর্বোচ্চ
   প্রায় 60 সেকেন্ড দেরিতে দেখাতে পারে; order/auth/admin কখনো
   cache হবে না।
5. **CSS/JS version** — `index.html`-এ `?v=20261222-imgcache1`;
   পরের code deploy-এ version বাড়াতে হবে।

## 2026-12-22 (রাত ৪) — Auto-optimize product image upload + footer delivery-charge fix

1. **Auto-optimize upload** — Admin product editor-এ ছবি বেছে নিলেই
   browser-এ optimize হয়ে Supabase Storage `product-images`
   bucket-এ upload হবে: বড় version সর্বোচ্চ 1200px, card version
   600px, দুটোই WebP quality 0.82 (WebP না চললে JPEG)। ফাইলের নাম
   `<sku>-<timestamp>.webp` ও `<sku>-<timestamp>-600.webp`;
   product-এ শুধু বড় ছবির public URL সেভ হয়, card ছবি নাম থেকেই
   derive হয় (card ফাইল না থাকলে বড় ছবিতে fallback)। Upload-এর
   সময় status দেখায় ও Save বন্ধ থাকে। Design Preview / login
   session না থাকলে / upload fail হলে ছবি আগের মতো inline
   (data URL) হিসেবে বসে, কারণসহ নোট দেখায় — ছবি হারায় না।
   23টা known product-এর Cloudflare local ছবি আগের মতোই; তবে
   কোনো known product-এর ছবি নতুন upload দিয়ে বদলালে নতুনটাই
   দেখাবে। Manual URL/path বসানো আগের মতোই কাজ করে।
2. **Footer fixed delivery charge সরানো** — Live settings থেকে আসা
   "delivery charge ৳60 inside Dhaka, ৳120 outside Dhaka" জাতীয়
   লেখা এখন render-এর আগেই scrub হয় (footer delivery note,
   footer contact/text, announcement, hero, live content texts):
   fixed-charge অংশটুকু বাদ গিয়ে শুধু neutral লেখা থাকে
   ("Cash on delivery" / "ডেলিভারি চার্জ এলাকা অনুযায়ী")।
   Checkout-এর জেলা অনুযায়ী হিসাব ও admin settings-এর rate
   আগের মতোই আছে।
3. **CSS/JS version** — `index.html`-এ `?v=20261222-autoupload1`;
   পরের code deploy-এ version বাড়াতে হবে।

## 2026-12-25 — Mobile redesign (mobile1)

- ফোনে জোর করে 980px desktop layout দেখানো বন্ধ (`00-viewport.js` সরানো), এখন আসল mobile layout।
- `12-phone-readable.css` বদলে `12-mobile.css`: header, category, product card, product page wishlist button, My Account tab bar ও dashboard order।
