/* ============================================================
   Viral Bazar — 07-admin-panel-core.js
   Admin panel entry (dashboard, Supabase auth + roles) and Supabase helpers.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- admin panel (dashboard, Supabase auth + roles) ---------- */
      var SUPER_EMAIL = "fardeeenmahamud@gmail.com";
      var PERM_DEFS = [
        { k: "orders.view", bn: "অর্ডার দেখা", en: "Orders — view" },
        { k: "orders.manage", bn: "অর্ডার ম্যানেজ (স্ট্যাটাস/কুরিয়ার)", en: "Orders — manage status & courier" },
        { k: "products.view", bn: "পণ্য দেখা", en: "Products — view" },
        { k: "products.manage", bn: "পণ্য ম্যানেজ (যোগ/এডিট/ডিলিট)", en: "Products — add / edit / delete" },
        { k: "inventory.manage", bn: "ইনভেন্টরি / স্টক", en: "Inventory & stock" },
        { k: "customers.view", bn: "কাস্টমার দেখা", en: "Customers — view" },
        { k: "marketing.manage", bn: "মার্কেটিং / কুপন / ক্যাম্পেইন", en: "Marketing, coupons & campaigns" },
        { k: "content.manage", bn: "কনটেন্ট (পেজ/ব্যানার/ব্লগ/রিভিউ)", en: "Content — pages, banners, blog, testimonials" },
        { k: "reports.view", bn: "রিপোর্ট", en: "Reports" },
        { k: "settings.manage", bn: "সেটিংস", en: "Settings" }
      ];
      var ALL_PERMS = PERM_DEFS.map(function(p){ return p.k; });
      function L(bn, en){ return lang === "bn" ? bn : en; }
      function permLabel(k){ var d = PERM_DEFS.filter(function(p){ return p.k === k; })[0]; return d ? (lang === "bn" ? d.bn : d.en) : k; }

      var adminToken = null, adminRefresh = null, adminUser = null, adminProfile = null;
      var adminOrders = [], adminFilter = "All", adminQuery = "", adminBackendMissing = false;
      var admView = "dashboard", admRange = 30, admRemoteNote = "";
      var admProducts = [], admProdEdit = null, admProdReturnView = "products", admProdError = "", admProdSaving = false;
      var admCollEdit = {}, admAdmins = [], admInvites = [], admExtMissing = false, admRpcAdmins = false;
      var admSettings = null;
      var admPreview = false, admPreviewBackup = null;
      var admAuthProviders = null, admPendingMsg = null, admRecovery = false;

      var NAV_GROUPS = [
        { grp: null, items: [ { v: "dashboard", bn: "ড্যাশবোর্ড", en: "Dashboard", perm: null, icon: "home" } ] },
        { grp: ["ই-কমার্স ম্যানেজমেন্ট", "E-Commerce Management"], items: [
          { v: "products", bn: "পণ্য", en: "Products", perm: "products.view", icon: "box" },
          { v: "categories", bn: "ক্যাটাগরি", en: "Categories", perm: "products.view", icon: "grid" },
          { v: "brands", bn: "ব্র্যান্ড", en: "Brands", perm: "products.view", icon: "tag" },
          { v: "variants", bn: "ভ্যারিয়েন্ট ও অ্যাট্রিবিউট", en: "Variants & Attributes", perm: "products.view", icon: "layers" },
          { v: "inventory", bn: "ইনভেন্টরি", en: "Inventory", perm: "inventory.manage", icon: "stack" },
          { v: "bulk", bn: "বাল্ক আপলোড (CSV)", en: "Bulk Upload", perm: "products.manage", icon: "upload" }
        ] },
        { grp: ["সেলস ও অর্ডার", "Sales & Orders"], items: [
          { v: "orders", bn: "অর্ডার", en: "Orders", perm: "orders.view", icon: "cart", badge: "pending" },
          { v: "customers", bn: "কাস্টমার", en: "Customers", perm: "customers.view", icon: "users" },
          { v: "refunds", bn: "রিফান্ড ও রিটার্ন", en: "Refunds & Returns", perm: "orders.view", icon: "undo" }
        ] },
        { grp: ["মার্কেটিং", "Marketing"], items: [
          { v: "coupons", bn: "কুপন ও ডিসকাউন্ট", en: "Coupons & Discounts", perm: "marketing.manage", icon: "pct" },
          { v: "promotions", bn: "প্রমোশন", en: "Promotions", perm: "marketing.manage", icon: "mega" },
          { v: "emailcamp", bn: "ইমেইল ক্যাম্পেইন", en: "Email Campaign", perm: "marketing.manage", icon: "mail" },
          { v: "smscamp", bn: "SMS / WhatsApp ক্যাম্পেইন", en: "SMS Campaign", perm: "marketing.manage", icon: "chat" }
        ] },
        { grp: ["ওয়েবসাইট ম্যানেজমেন্ট", "Website Management"], items: [
          { v: "pages", bn: "পেজ", en: "Pages", perm: "content.manage", icon: "file" },
          { v: "menus", bn: "মেনু", en: "Menus", perm: "content.manage", icon: "menu" },
          { v: "banners", bn: "স্লাইডার ও ব্যানার", en: "Sliders & Banners", perm: "content.manage", icon: "img" },
          { v: "blog", bn: "ব্লগ", en: "Blog", perm: "content.manage", icon: "pen" },
          { v: "testimonials", bn: "কাস্টমার রিভিউ", en: "Customer Reviews", perm: "content.manage", icon: "quote" },
          { v: "team", bn: "টিম মেম্বার", en: "Team Members", perm: "content.manage", icon: "users" },
          { v: "theme", bn: "থিম কাস্টমাইজেশন", en: "Theme Customization", permAny: ["content.manage", "settings.manage"], icon: "pen" },
          { v: "customizer", bn: "ভিজ্যুয়াল কাস্টমাইজার", en: "Visual Customizer", permAny: ["content.manage", "settings.manage"], icon: "palette" },
          { v: "api", bn: "API ও AI কানেকশন", en: "API & AI Connection", permAny: ["settings.manage", "content.manage"], icon: "plug" }
        ] },
        { grp: ["রিপোর্ট", "Reports"], items: [
          { v: "reports", bn: "রিপোর্ট", en: "Reports", perm: "reports.view", icon: "chart" },
          { v: "profit", bn: "লাভের হিসাব", en: "Profit", perm: "reports.view", icon: "profit" }
        ] },
        { grp: ["সেটিংস", "Settings"], items: [
          { v: "set-general", bn: "জেনারেল সেটিংস", en: "General Settings", perm: "settings.manage", icon: "gear" },
          { v: "set-payment", bn: "পেমেন্ট মেথড", en: "Payment Methods", perm: "settings.manage", icon: "card" },
          { v: "set-shipping", bn: "শিপিং মেথড", en: "Shipping Methods", perm: "settings.manage", icon: "truck" },
          { v: "set-site", bn: "সাইট সেটিংস", en: "Site Settings", perm: "settings.manage", icon: "globe" },
          { v: "history", bn: "ইতিহাস / History", en: "History", permAny: ["settings.manage", "content.manage", "reports.view"], icon: "history" },
          { v: "deleted", bn: "মুছে ফেলা / Deleted", en: "Deleted", permAny: ["products.view", "content.manage"], icon: "trash" },
          { v: "backup", bn: "ব্যাকআপ ও এক্সপোর্ট", en: "Backup & Export", permAny: ["settings.manage", "reports.view"], icon: "backup" }
        ] },
        { grp: ["অ্যাডমিন", "Administration"], items: [
          { v: "admins", bn: "অ্যাডমিন ম্যানেজমেন্ট", en: "Admin Management", perm: "__super__", icon: "shield" }
        ] }
      ];
      var NAV_ICONS = {
        home: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
        box: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
        grid: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
        tag: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12.6 2.6 21.4 11.4a2 2 0 0 1 0 2.8l-7.2 7.2a2 2 0 0 1-2.8 0L2.6 12.6A2 2 0 0 1 2 11.2V4a2 2 0 0 1 2-2h7.2a2 2 0 0 1 1.4.6Z"/><circle cx="7.5" cy="7.5" r="1"/></svg>',
        layers: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>',
        stack: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z"/><path d="M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
        upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="m6 10 6-6 6 6"/><path d="M4 20h16"/></svg>',
        cart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
        users: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        undo: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
        pct: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
        mega: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-6-4.5 14L12 13l-9-2Z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
        mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
        chat: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 8.5-8.5 8.38 8.38 0 0 1 8.5 8.5Z"/></svg>',
        file: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>',
        menu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
        img: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L6 21"/></svg>',
        pen: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
        quote: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg>',
        chart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/></svg>',
        profit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
        gear: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
        card: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
        truck: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/><path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
        globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 0 20 15.3 15.3 0 0 1 0-20Z"/></svg>',
        palette: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="8.5" cy="10" r=".6" fill="currentColor"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/><circle cx="15.5" cy="10" r=".6" fill="currentColor"/><path d="M12 22a2.5 2.5 0 0 1 2.5-2.5H17a5 5 0 0 0 5-5c0-5.5-4.5-10-10-10S2 9 2 14.5 6.5 22 12 22Z"/></svg>',
        plug: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v5"/></svg>',
        history: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
        trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>',
        backup: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
        shield: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>'
      };

      /* ---------- supabase helpers ----------
         Connection fix: every Supabase call goes through sbFetchCore, which
         always uses mode:"cors" + credentials:"omit" with a 15s timeout. If
         the browser blocks the standard request (a failed CORS preflight for
         the custom apikey/Authorization headers is the usual cause inside
         sandboxed frames and some webviews), it automatically retries once
         with the most compatible shape:
           - Auth (GoTrue) calls: apikey moves to the URL query string and a
             JSON body is sent as text/plain, making the request a CORS
             "simple request" with NO preflight at all. Verified live against
             this project: /auth/v1/settings, /auth/v1/token and
             /auth/v1/recover all accept this shape. (A form-encoded token
             body does NOT work — GoTrue answers bad_json — so the body stays
             JSON; only the content-type changes.)
           - REST/RPC calls: PostgREST requires Content-Type application/json,
             so the retry only moves apikey to the query string and keeps
             Authorization + JSON (fewest possible preflight headers).
         The real underlying error (exception name/message or HTTP status) is
         kept in sbDiag and shown in the login troubleshooter instead of a
         generic "check your internet" message. */
      var sbDiag = { err: "", where: "", status: 0, shape: "" };
      function sbNoteDiag(where, err, status, shape){
        sbDiag = { err: err ? String((err && err.name ? err.name + ": " : "") + (err && err.message ? err.message : err)) : sbDiag.err, where: where || sbDiag.where, status: status || sbDiag.status, shape: shape || sbDiag.shape };
        paintSbDiag();
      }
      function sbDiagText(){
        if (!sbDiag.err && !sbDiag.status) return "";
        var parts = [];
        if (sbDiag.where) parts.push(sbDiag.where);
        if (sbDiag.status) parts.push("HTTP " + sbDiag.status);
        if (sbDiag.err) parts.push(sbDiag.err);
        if (sbDiag.shape) parts.push(sbDiag.shape);
        return parts.join(" · ");
      }
      function sbNetErrMsg(){
        var d = sbDiagText();
        return L("সার্ভারে পৌঁছানো যায়নি — দুটি সংযোগ পদ্ধতিতেই চেষ্টা করা হয়েছে।" + (d ? " আসল ত্রুটি: " + d + "।" : "") + " এই বার্তাটির স্ক্রিনশট রেখে দিন। Chrome ব্রাউজারে বা অন্য নেটওয়ার্কে চেষ্টা করলেও একই হলে বুঝবেন এই ডিভাইস/নেটওয়ার্ক থেকে Supabase-এর সরাসরি সংযোগ ব্লক হচ্ছে — সেক্ষেত্রে পরের ধাপ: Supabase Dashboard থেকে সরাসরি ইউজার যাচাই করা।",
                 "Could not reach the server — both connection methods were tried." + (d ? " Real error: " + d + "." : "") + " Keep a screenshot of this message. If it also fails in Chrome or on another network, direct access to Supabase is blocked from this device/network — next step then: verify the user directly in the Supabase Dashboard.");
      }
      function paintSbDiag(){
        var el = document.getElementById("admDiagText");
        if (el) el.textContent = sbDiagText() || L("এখনো কোনো ত্রুটি ধরা পড়েনি।", "No error captured yet.");
      }
      function sbWithKey(url){
        return url + (url.indexOf("?") > -1 ? "&" : "?") + "apikey=" + encodeURIComponent(SETTINGS.order_system.supabaseAnonKey);
      }
      function sbFetchCore(url, init){
        init = init || {};
        init.mode = "cors";
        init.credentials = "omit";
        var ctrl = null, timer = null;
        try {
          if (typeof AbortController !== "undefined"){
            ctrl = new AbortController();
            init.signal = ctrl.signal;
            timer = setTimeout(function(){ try { ctrl.abort(); } catch(e){} }, 15000);
          }
        } catch(e){}
        return fetch(url, init).then(function(res){ if (timer) clearTimeout(timer); return res; }, function(err){ if (timer) clearTimeout(timer); throw err; });
      }
      function sbParse(res){
        return res.text().then(function(t){ var d = null; try { d = t ? JSON.parse(t) : null; } catch(e){} return { ok: res.ok, status: res.status, data: d, raw: t }; });
      }
      function sbBase(){ return SETTINGS.order_system.supabaseUrl.replace(/\/$/, ""); }
      function sbHeaders(json){
        var h = { "apikey": SETTINGS.order_system.supabaseAnonKey, "Authorization": "Bearer " + (adminToken || SETTINGS.order_system.supabaseAnonKey) };
        if (json) h["Content-Type"] = "application/json";
        return h;
      }
      function sbRest(method, path, body, extra){
        var url = sbBase() + "/rest/v1/" + path;
        var payload = body !== undefined ? JSON.stringify(body) : undefined;
        var h1 = sbHeaders(body !== undefined); if (extra) for (var k in extra) h1[k] = extra[k];
        return sbFetchCore(url, { method: method, headers: h1, body: payload })
          .then(sbParse)
          .catch(function(err){
            sbNoteDiag("REST " + method + " /rest/v1/" + path, err, 0, "standard");
            var h2 = { "Authorization": "Bearer " + (adminToken || SETTINGS.order_system.supabaseAnonKey) };
            if (body !== undefined) h2["Content-Type"] = "application/json";
            if (extra) for (var k2 in extra) h2[k2] = extra[k2];
            return sbFetchCore(sbWithKey(url), { method: method, headers: h2, body: payload })
              .then(function(res){ sbDiag.shape = "query-key"; return sbParse(res); })
              .catch(function(err2){ sbNoteDiag("REST " + method + " /rest/v1/" + path, err2, 0, "query-key"); throw err2; });
          });
      }
      function sbRpc(name, args){
        return sbRest("POST", "rpc/" + name, args || {});
      }
      /* GoTrue (auth) calls. Never rejects: resolves {ok,status,data,raw,netErr}. */
      function sbAuth(path, opts){
        opts = opts || {};
        var method = opts.method || "GET";
        var payload = opts.body !== undefined ? JSON.stringify(opts.body) : undefined;
        var url = sbBase() + path;
        var bearer = opts.token || (opts.user ? (adminToken || "") : SETTINGS.order_system.supabaseAnonKey);
        var h1 = { "apikey": SETTINGS.order_system.supabaseAnonKey };
        if (opts.user || opts.sendAuth) h1["Authorization"] = "Bearer " + bearer;
        if (payload !== undefined) h1["Content-Type"] = "application/json";
        return sbFetchCore(url, { method: method, headers: h1, body: payload })
          .then(sbParse)
          .catch(function(err){
            sbNoteDiag("Auth " + method + " " + path, err, 0, "standard");
            var h2 = {};
            if (opts.user || opts.sendAuth) h2["Authorization"] = "Bearer " + bearer;
            if (payload !== undefined) h2["Content-Type"] = "text/plain;charset=UTF-8";
            return sbFetchCore(sbWithKey(url), { method: method, headers: h2, body: payload })
              .then(function(res){ sbDiag.shape = "simple (no preflight)"; return sbParse(res); })
              .catch(function(err2){
                sbNoteDiag("Auth " + method + " " + path, err2, 0, "simple (no preflight)");
                return { ok: false, status: 0, data: null, raw: "", netErr: String((err2 && err2.name ? err2.name + ": " : "") + (err2 && err2.message ? err2.message : err2)) };
              });
          });
      }
      /* Edge Function calls. Never rejects.
         Public/guest calls (create-order, track-order, send-order-email —
         no admin token) go PREFLIGHT-FREE first: Content-Type text/plain
         with the JSON string as body, apikey as a query parameter, and no
         Authorization/custom headers. Inside some webviews/frames the
         CORS preflight of a normal JSON+Authorization fetch is blocked
         (that is why ordering worked on pages.dev but not in the app
         webview, and the Telegram seller alert never fired). The server
         function parses the JSON body itself and sends the Telegram
         alert server-side. If the simple shape is rejected or blocked,
         the normal JSON fetch runs as fallback (same payload, same
         idempotency key, so no duplicate order). Admin calls keep the
         Authorization Bearer JWT + apikey header shape. */
      function osFetch(path, bodyObj, token){
        var __apiMap = {"/create-order":"/order","/track-order":"/track","/validate-coupon":"/coupon","/fraud-check":"/fraud-check","/courier-dispatch":"/courier-dispatch","/admin-order-action":"/admin-order-action"};
        var __apiPath = __apiMap[path];
        if (__apiPath && typeof window !== "undefined" && window.__VB_API_BASE__){
          return fetch(window.__VB_API_BASE__ + __apiPath, { method: "POST", headers: osHeaders(token), body: JSON.stringify(bodyObj || {}) })
            .then(sbParse).then(function(r){ if (!r.data) r.data = {}; sbDiag.shape = "same-origin /api"; return r; })
            .catch(function(err){ sbNoteDiag("Function " + path, err, 0, "same-origin /api"); return osFetchDirect(path, bodyObj, token); });
        }
        return osFetchDirect(path, bodyObj, token);
      }
      function osFetchDirect(path, bodyObj, token){
        var url = osBase() + path;
        var payload = JSON.stringify(bodyObj || {});
        function norm(r){ if (!r.data) r.data = {}; return r; }
        function netFail(err){
          return { ok: false, status: 0, data: {}, raw: "", netErr: String((err && err.name ? err.name + ": " : "") + (err && err.message ? err.message : err)) };
        }
        function standard(){
          return sbFetchCore(url, { method: "POST", headers: osHeaders(token), body: payload })
            .then(sbParse).then(norm);
        }
        function simple(){
          return sbFetchCore(sbWithKey(url), { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: payload })
            .then(sbParse).then(norm);
        }
        if (!token){
          return simple()
            .then(function(r){
              if (r.ok){ sbDiag.shape = "simple (no preflight)"; return r; }
              sbNoteDiag("Function " + path, new Error("HTTP " + r.status), r.status, "simple (no preflight)");
              return standard().catch(function(err){
                sbNoteDiag("Function " + path, err, 0, "standard");
                return r;
              });
            })
            .catch(function(err){
              sbNoteDiag("Function " + path, err, 0, "simple (no preflight)");
              return standard().catch(function(err2){
                sbNoteDiag("Function " + path, err2, 0, "standard");
                return netFail(err2);
              });
            });
        }
        return standard()
          .catch(function(err){
            sbNoteDiag("Function " + path, err, 0, "standard");
            var h2 = { "Content-Type": "application/json", "Authorization": "Bearer " + token };
            return sbFetchCore(sbWithKey(url), { method: "POST", headers: h2, body: payload })
              .then(sbParse).then(function(r){ sbDiag.shape = "query-key"; return norm(r); })
              .catch(function(err2){
                sbNoteDiag("Function " + path, err2, 0, "query-key");
                return netFail(err2);
              });
          });
      }

