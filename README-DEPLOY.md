# Viral Bazar — Deploy Instructions (Drag & Drop)

এই zip-এ live website-এর পুরো code আছে: নতুন design, mobile hero 3:2,
admin link hide, সব glitch fix — সবসহ। নিচের step গুলো follow করলেই
viral-bazar.pages.dev update হয়ে যাবে।

## আগে zip-টা unzip করো

1. `viral-bazar-deploy-2026-12-24.zip` download করো।
2. Right-click → **Extract All** (unzip) করো।
3. ভেতরে পাবে: `index.html`, `_worker.js`, `_headers`,
   `README-DEPLOY.md` আর `assets` folder।
4. **Zip file-টা নিজে upload করবে না** — unzip করা file গুলো upload করবে।

## GitHub-এ upload (মোট ৪ বার, প্রতিবার Commit)

GitHub একবারে ১০০-র বেশি file নেয় না, তাই ভাগ করে দিলাম।
প্রতিবার file drag করার পর নিচে সবুজ **Commit changes** button চাপবে।
একই নামের file থাকলে GitHub নিজেই replace করে দেবে — ভয় নেই।

### বার ১ — মূল ৩টা file (repo-র root-এ)

1. Browser-এ যাও: **github.com/hasanmahmud-maker/viral-bazar-**
2. **Add file → Upload files** চাপো।
3. Unzip করা folder থেকে এই ৩টা file drag করে ছাড়ো:
   `index.html`, `_worker.js`, `_headers`
4. **Commit changes** চাপো।

### বার ২ — CSS + JS (assets folder-এর ভেতরে)

1. Repo-তে **`assets`** folder-এ click করে ভেতরে ঢোকো।
2. **Add file → Upload files** চাপো।
3. Unzip করা `assets` folder-এর ভেতর থেকে **`css`** আর **`js`**
   — এই ২টা folder drag করে ছাড়ো।
4. **Commit changes** চাপো।

### বার ৩ — ছবি (assets folder-এর ভেতরে)

1. আবার `assets` folder-এর ভেতরে **Add file → Upload files**।
2. Unzip করা `assets` folder-এর সব ছবি select করে drag করো
   (`img-1.png` … `img-25.jpg`, `hero-slide-1/2/3` jpg+webp,
   `hero-home.jpg`, `hero-editorial.webp`, `hero-default.webp`,
   `vb-logo.png`)।
3. **Commit changes** চাপো।

### বার ৪ — Card ছবি + Font (assets folder-এর ভেতরে)

1. আবার `assets` folder-এর ভেতরে **Add file → Upload files**।
2. **`card`** আর **`fonts`** — এই ২টা folder drag করে ছাড়ো।
3. **Commit changes** চাপো।

## তারপর

- শেষ Commit-এর ১–২ মিনিটের মধ্যে Cloudflare নিজে নিজে deploy করে দেবে।
- **viral-bazar.pages.dev** খুলে **Ctrl+Shift+R** (hard refresh) দাও।
  Phone-এ tab বন্ধ করে আবার খোলো।
- Check করো: mobile hero পুরো ছবি 3:2, human icon আছে,
  footer/menu-তে Admin লেখা নেই।
- **Admin panel:** address-এর শেষে `#admin` লিখে ঢোকো —
  `viral-bazar.pages.dev/#admin` (customer-রা দেখতে পাবে না)।
- এই `README-DEPLOY.md` file-টা upload করার দরকার নেই,
  শুধু তোমার পড়ার জন্য।

## খেয়াল রাখো

- কোনো file-এর নাম বদলাবে না, folder-এর ভেতরের file বাইরে আনবে না।
- `assets`-এর file root-এ আর root-এর file `assets`-এ দেবে না —
  উপরের বার অনুযায়ী দাও।
- পুরনো বাড়তি file repo-তে থেকে গেলে সমস্যা নেই, ওগুলো site-এ
  load হয় না।
