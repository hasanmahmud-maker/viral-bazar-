# Viral Bazar — Admin Panel Glitch Fix (2026-12-24)

শুধু change হওয়া file গুলোই এই zip-এ আছে। প্রতিটা file GitHub
repository-তে তার নিজের জায়গায় upload করে Commit changes চাপুন।
সব upload শেষ হলে ১–২ মিনিট পর https://viral-bazar.pages.dev
refresh করুন (দরকার হলে hard refresh: Ctrl+Shift+R)।

## কোন file কোথায় upload করবেন

| File | GitHub-এ কোথায় |
|---|---|
| `index.html` | repository-র root (সবার উপরে) |
| `assets/css/06-editorial-admin.css` | `assets` → `css` folder |
| `assets/css/05-editorial-account.css` | `assets` → `css` folder |
| `assets/js/10-admin-auth-and-data.js` | `assets` → `js` folder |
| `assets/js/11-admin-views.js` | `assets` → `js` folder |
| `assets/js/15-autosave-and-backup.js` | `assets` → `js` folder |
| `assets/js/16-live-content-and-init.js` | `assets` → `js` folder |
| `assets/js/19-seller-panel.js` | `assets` → `js` folder |
| `assets/js/09-server-quote-and-address-book.js` | `assets` → `js` folder |
| `assets/CHANGES.md` | `assets` folder |

Upload করার নিয়ম: GitHub-এ folder-এ ঢুকুন → **Add file → Upload
files** → file drag করে ছাড়ুন → **Commit changes**। একই নামের
পুরনো file থাকলে সেটা replace হয়ে যাবে, সেটাই চাই।

খেয়াল করুন: `05-editorial-account.css` আর
`09-server-quote-and-address-book.js` আগের My Account fix-এর file —
live site-এ এখনো ওঠেনি, তাই এই zip-এ আবার দেওয়া হলো। এই দুটো
বাদ দিলে My Account আবার এলোমেলো দেখাবে।

## কী কী fix হলো

1. Google / password-reset login-এর পর admin panel নিজে নিজে বন্ধ
   হয়ে storefront-এ ফেলে দিত — এখন panel খোলাই থাকে।
2. Mobile-এ admin login card-এর নিচের অংশ (Design Preview button
   সহ) scroll করে পৌঁছানো যেত না — এখন পুরো card scroll হয়।
3. Panel-এর sidebar চাপা ছিল, KPI সংখ্যা ভেঙে যেত, লেখা জড়িয়ে
   থাকত — sidebar এখন পুরো মাপের, সব গোছানো।
4. Tablet / ছোট laptop-এ (861–1023px) menu button কাজ করত না —
   এখন sidebar খোলে।
5. Mobile-এ Products/Orders table অক্ষরে অক্ষরে ভেঙে যেত — এখন
   প্রতিটা row card হয়ে সাজানো, sideways scroll নেই।
6. Server থেকে permission যাচাই fail হলে ভুল message-এর বদলে
   আসল কারণ + "আবার যাচাই করুন" button আসে।

Admin আগের মতোই লুকানো: website-এ কোনো Admin link নেই, শুধু
domain-এর পরে `#admin` লিখলেই login screen আসবে
(https://viral-bazar.pages.dev/#admin)।
