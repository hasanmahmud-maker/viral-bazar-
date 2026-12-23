/* ============================================================
   Viral Bazar — 10-admin-auth-and-data.js
   Admin panel open/close, design preview, auth, admin data loading.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- panel open/close ---------- */
      /* Set while we clear an #admin / #admin-preview hash ourselves, so
         the hashchange router does not treat it as a fresh navigation. */
      var admHashGuard = false;
      function clearAdminHash(){
        var h = window.location.hash || "";
        if (h === "#admin" || h === "#admin-preview"){
          admHashGuard = true;
          window.location.hash = "";
        }
      }
      function openAdmin(){
        /* Two hash routers (16 + 22) both fire for one #admin
           navigation; the second call must not re-render the login
           form under the admin's fingers. */
        if (adminIsOpen()) return;
        closeCart(); closeWish(); closeOrders(); closeTrack(); closeAccount();
        document.getElementById("adminDrawer").classList.add("show");
        syncOverlay();
        document.getElementById("overlay").classList.remove("show");
        renderAdmin();
      }
      /* Direct entry to the no-login Design Preview (deep link
         #admin-preview, or the labelled Admin Preview links): lands
         straight on the preview dashboard — no storefront, no login
         step. Same demo data and no-save guards as the Design
         Preview button on the login card. */
      function openAdminPreview(){
        closeCart(); closeWish(); closeOrders(); closeTrack(); closeAccount();
        document.getElementById("adminDrawer").classList.add("show");
        syncOverlay();
        document.getElementById("overlay").classList.remove("show");
        if (admPreview){ admView = "dashboard"; renderAdmin(); }
        else enterAdminPreview();
      }
      function closeAdmin(){ if (admPreview) teardownAdminPreview(); document.getElementById("adminDrawer").classList.remove("show"); syncOverlay(); clearAdminHash(); }
      function adminIsOpen(){ return document.getElementById("adminDrawer").classList.contains("show"); }
      /* Back to the storefront homepage. The admin session is left untouched,
         so returning to the panel does not force a fresh login. */
      function goHomeFromAdmin(){
        var sb = document.getElementById("admSidebar");
        if (sb) sb.classList.remove("open");
        closeAdmin();
        try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch(e){ window.scrollTo(0, 0); }
      }
      function admHomeBtnHTML(cls, label){
        return '<button type="button" class="' + cls + '" data-act="go-home">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>' +
          '<span>' + (label || L("হোমপেজে ফিরুন", "Back to Homepage")) + '</span></button>';
      }

      /* ---------- design preview (demo data, no login) ---------- */
      function demoItem(en, price, qty){ return { name_en: en, name_bn: en, price: price, qty: qty || 1 }; }
      function demoOrder(code, name, phone, items, total, status, hoursAgo){
        var demoEmail = name.toLowerCase().replace(/[^a-z]+/g, ".") + "@example.com";
        var demoEmailStatus = (status === "Delivered" || status === "Shipped" || status === "Confirmed") ? "sent" : (status === "Packed" ? "failed" : "pending");
        var demoSubtotal = items.reduce(function(sum, it){ return sum + (Number(it.price) || 0) * (Number(it.qty) || 1); }, 0); return { order_code: code, customer_name: name, customer_phone: phone, phone: phone, customer_email: demoEmail, email_status: demoEmailStatus, items: items, total: demoSubtotal + 135, subtotal: demoSubtotal, delivery_charge: 135, delivery: 135, discount: 0, status: status, created_at: new Date(Date.now() - hoursAgo * 3600000).toISOString(), address: "Demo address", district: "Dhaka" };
      }
      function enterAdminPreview(){
        if (admPreview) return;
        admPreviewBackup = { orders: adminOrders, products: admProducts, settings: admSettings, admins: admAdmins, invites: admInvites, view: admView, range: admRange, filter: adminFilter };
        admPreview = true;
        admTeam = null; admTeamEdit = null; admTeamErr = "";
        czState = null; czLoadedFor = ""; apiChanges = null; apiHealth = null;
        if (typeof vbHist !== "undefined"){ vbHist.rows = null; vbHist.arm = ""; }
        if (typeof vbDel !== "undefined"){ vbDel.rows = null; vbDel.previewHidden = {}; }
        if (typeof vbAuto !== "undefined"){ vbAuto.status = {}; vbAuto.pending = {}; vbAuto.dismissed = {}; }
        admView = "dashboard"; admRange = 30; adminFilter = "All";
        admProducts = seedAdmProducts();
        loadAdmCosts();
        profitState.loaded = false; loadProfitData(false);
        admSettings = { shop_name: "Viral Bazar", whatsapp: SETTINGS.whatsapp_display, facebook: SETTINGS.facebook, email: "", address: SETTINGS.shop_address_en, address_bn: SETTINGS.shop_address_bn, address_en: SETTINGS.shop_address_en, cod: true, bkash: "", nagad: "", fb_pixel_id: "", ga_measurement_id: "", delivery_charge_home_district: 60, delivery_charge_other_district: 135, currency: "BDT (৳)", site_title: "Viral Bazar", maintenance: false, tagline: (lang === "bn" ? SETTINGS.tagline_bn : SETTINGS.tagline_en) };
        adminOrders = [
          demoOrder("#VB100245", "Tanjim Ahmed", "01700000001", [demoItem("Smart Watch Series 8", 2999), demoItem("Wireless Earbuds Pro", 1999)], 5980, "Delivered", 1),
          demoOrder("#VB100244", "Raisa Akter", "01700000002", [demoItem("Wireless Earbuds Pro", 1999)], 1999, "Shipped", 3),
          demoOrder("#VB100243", "Arif Hasan", "01700000003", [demoItem("RGB LED Ring Light", 1299)], 1299, "Packed", 5),
          demoOrder("#VB100242", "Nusrat Jahan", "01700000004", [demoItem("Travel Backpack", 1499)], 1499, "Pending", 7),
          demoOrder("#VB100241", "Md. Rakib", "01700000005", [demoItem("Portable Bluetooth Speaker", 1799)], 1799, "Delivered", 9)
        ];
        admAdmins = [ { user_id: "demo-admin-1", email: "demo.admin@example.com", role: "admin", permissions: ["orders.view", "orders.manage", "products.view"] } ];
        admInvites = [ { email: "demo.invite@example.com", permissions: ["orders.view"] } ];
        renderAdmin();
      }
      function teardownAdminPreview(){
        if (!admPreview) return;
        admPreview = false;
        admTeam = null; admTeamEdit = null; admTeamErr = "";
        if (typeof vbHist !== "undefined"){ vbHist.rows = null; vbHist.arm = ""; }
        if (typeof vbDel !== "undefined"){ vbDel.rows = null; vbDel.previewHidden = {}; }
        if (typeof vbAuto !== "undefined"){ vbAuto.status = {}; vbAuto.pending = {}; vbAuto.dismissed = {}; }
        admCosts = {}; admCostsLoaded = false; admCostsErr = "";
        profitState.loaded = false; profitState.orders = []; profitState.items = []; profitState.costs = {};
        czState = null; czLoadedFor = ""; apiChanges = null; apiHealth = null;
        if (admPreviewBackup){
          adminOrders = admPreviewBackup.orders; admProducts = admPreviewBackup.products; admSettings = admPreviewBackup.settings; admAdmins = admPreviewBackup.admins; admInvites = admPreviewBackup.invites;
          admView = admPreviewBackup.view || "dashboard"; admRange = admPreviewBackup.range || 30; adminFilter = admPreviewBackup.filter || "All";
          admPreviewBackup = null;
        }
      }
      function exitAdminPreview(){ teardownAdminPreview(); clearAdminHash(); renderAdmin(); }

      /* ---------- auth ---------- */
      function renderAdmin(){
        var loginView = document.getElementById("adminLoginView");
        var app = document.getElementById("adminApp");
        var closeBtn = document.getElementById("closeAdminBtn");
        if (admPreview){
          loginView.style.display = "none"; closeBtn.style.display = "none";
          app.style.display = "grid";
          renderAdmChrome();
          renderAdmView();
          return;
        }
        if (!osConfigured()){
          app.style.display = "none"; closeBtn.style.display = "flex";
          loginView.style.display = "flex";
          loginView.innerHTML = '<div class="adm-login"><div class="adm-login-card">' + admHomeBtnHTML("adm-home-login") + '<span class="adm-logo-badge"><img class="vb-logo-img" src="assets/img-1.png" alt="Viral Bazar logo" width="44" height="44" />Viral Bazar</span>' +
            '<h2>' + s("admin_setup_title") + '</h2><p class="sub">' + s("admin_setup_body") + '</p></div></div>';
          return;
        }
        if (!adminToken){
          app.style.display = "none"; closeBtn.style.display = "flex";
          loginView.style.display = "flex";
          if (admRecovery){
            loginView.innerHTML =
              '<div class="adm-login"><div class="adm-login-card">' + admHomeBtnHTML("adm-home-login") +
              '<span class="adm-logo-badge"><img class="vb-logo-img" src="assets/img-1.png" alt="Viral Bazar logo" width="44" height="44" />Viral Bazar</span>' +
              '<h2>' + L("নতুন পাসওয়ার্ড দিন", "Set a new password") + '</h2>' +
              '<p class="sub">' + L("আপনার অ্যাকাউন্টের জন্য একটি নতুন, শক্তিশালী পাসওয়ার্ড দিন। সেভ হলেই সরাসরি প্যানেলে ঢুকে যাবেন।", "Enter a new, strong password for your account. Once saved you will go straight into the panel.") + '</p>' +
              '<div class="adm-field"><label for="aNewPass">' + L("নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)", "New password (at least 6 characters)") + '</label><div class="adm-passwrap"><input id="aNewPass" type="password" autocomplete="new-password" placeholder="••••••••" /><button type="button" class="adm-eye" id="aNewPassEye">' + L("দেখুন", "Show") + '</button></div></div>' +
              '<p class="adm-err" id="adminErr"></p><p class="adm-ok" id="adminOk"></p>' +
              '<button type="button" class="adm-btn" id="adminSetPassBtn" style="width:100%;margin-top:1.1rem">' + L("পাসওয়ার্ড সেভ করুন", "Save password") + '</button>' +
              '</div></div>';
            document.getElementById("adminSetPassBtn").addEventListener("click", adminSetNewPassword);
            document.getElementById("aNewPass").addEventListener("keydown", function(e){ if (e.key === "Enter") adminSetNewPassword(); });
            wirePassEye("aNewPass", "aNewPassEye");
            return;
          }
          loginView.innerHTML =
            '<div class="adm-login"><div class="adm-login-card">' + admHomeBtnHTML("adm-home-login") +
            '<span class="adm-logo-badge"><img class="vb-logo-img" src="assets/img-1.png" alt="Viral Bazar logo" width="44" height="44" />Viral Bazar</span>' +
            '<h2>' + L("অ্যাডমিন লগইন", "Admin sign in") + '</h2>' +
            '<p class="sub">' + L("শুধুমাত্র অনুমোদিত অ্যাডমিনরা এই প্যানেলে ঢুকতে পারবেন।", "Only authorised admins can open this panel.") + '</p>' +
            '<div class="adm-status" id="admAuthStatus"><p class="st-t">' + L("লগইন সিস্টেমের অবস্থা", "Sign-in system status") + '</p><p class="adm-chip"><span class="dot"></span>' + L("Supabase-এর সাথে সংযোগ যাচাই করা হচ্ছে…", "Checking the connection to Supabase…") + '</p></div>' +
            '<button type="button" class="adm-google" id="adminGoogleBtn">' +
            '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9Z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44Z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9Z"/></svg>' +
            L("Google দিয়ে চালিয়ে যান", "Continue with Google") + '</button>' +
            '<div class="adm-or">' + L("অথবা ইমেইল দিয়ে", "or with email") + '</div>' +
            '<div class="adm-field"><label for="aEmail">' + s("admin_email") + '</label><input id="aEmail" type="email" autocomplete="username" placeholder="fardeeenmahamud@gmail.com" /></div>' +
            '<div class="adm-field"><label for="aPass">' + s("admin_pass") + '</label><div class="adm-passwrap"><input id="aPass" type="password" autocomplete="current-password" placeholder="' + L("আপনার পাসওয়ার্ড", "Your password") + '" /><button type="button" class="adm-eye" id="aPassEye">' + L("দেখুন", "Show") + '</button></div></div>' +
            '<p class="adm-err" id="adminErr"></p><p class="adm-ok" id="adminOk"></p>' +
            '<button type="button" class="adm-btn" id="adminLoginBtn" style="width:100%;margin-top:1.1rem">' + s("admin_login") + '</button>' +
            '<button type="button" class="adm-forgot" id="adminForgotBtn">' + L("পাসওয়ার্ড ভুলে গেছেন? রিসেট লিংক পাঠান", "Forgot your password? Send a reset link") + '</button>' +
            '<button type="button" class="adm-preview-btn" id="adminPreviewBtn">' +
            '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>' +
            'Design Preview / ' + L("ডিজাইন প্রিভিউ দেখুন", "See the design preview") + '</button>' +
            '<p class="adm-preview-note">' + L("লগইন ছাড়াই পুরো ড্যাশবোর্ডের ডিজাইন দেখুন — ভেতরের সংখ্যাগুলো ডেমো/নমুনা, আসল বিক্রি নয়।", "See the full dashboard design without logging in — the numbers inside are demo samples, not real sales.") + '</p>' +
            '<details class="adm-help"><summary>' + L("লগইন করতে পারছেন না? কারণ ও সমাধান দেখুন", "Can't sign in? See the causes and fixes") + '</summary><ol>' +
            '<li><strong>' + L("Google লগইন:", "Google sign-in:") + '</strong> ' + L("উপরের সবুজ/লাল চিহ্ন দেখুন। লাল হলে Supabase Dashboard → Authentication → Providers → Google চালু করতে হবে, নাহলে Google লগইন কাজ করবে না — ততদিন ইমেইল + পাসওয়ার্ড দিয়ে ঢুকুন।", "Check the green/red marks above. If Google is red, it must be enabled in Supabase Dashboard → Authentication → Providers → Google, otherwise Google sign-in cannot work — use email + password until then.") + '</li>' +
            '<li><strong>' + L("“Invalid login credentials” এলে:", "If you see “Invalid login credentials”:") + '</strong> ' + L("হয় পাসওয়ার্ড ভুল, নয়তো এই ইমেইলে Supabase-এ কোনো ইউজার-ই তৈরি হয়নি। Supabase → Authentication → Users-এ fardeeenmahamud@gmail.com দিয়ে “Create new user” করে “Auto Confirm User” টিক দিয়ে ইউজার বানাতে হবে।", "Either the password is wrong, or no user exists for this email in Supabase yet. In Supabase → Authentication → Users, create the user fardeeenmahamud@gmail.com with “Auto Confirm User” ticked.") + '</li>' +
            '<li><strong>' + L("পাসওয়ার্ড মনে না থাকলে:", "Forgot the password:") + '</strong> ' + L("উপরের “পাসওয়ার্ড ভুলে গেছেন?” বাটনে চাপ দিন — ইমেইলে রিসেট লিংক যাবে, সেখান থেকে নতুন পাসওয়ার্ড দিয়ে সরাসরি ঢুকতে পারবেন।", "Tap “Forgot your password?” above — a reset link goes to your email, and from there you can set a new password and enter directly.") + '</li>' +
            '<li><strong>' + L("লগইন হয়েও আবার লগইন পেজ এলে:", "If you get logged out again:") + '</strong> ' + L("এখন লগইন এই ব্রাউজার ট্যাবে মনে রাখা হয় — পেজ রিলোড হলেও লগইন থাকবে, শুধু ট্যাব বন্ধ করলে বা লগ আউট করলেই বের হবেন।", "Your sign-in is now remembered in this browser tab — a page reload keeps you signed in; only closing the tab or logging out ends it.") + '</li>' +
            '<li><strong>' + L("সর্বশেষ ত্রুটির বিস্তারিত:", "Last error detail:") + '</strong> <span id="admDiagText">' + L("এখনো কোনো ত্রুটি ধরা পড়েনি।", "No error captured yet.") + '</span></li>' +
            '</ol></details>' +
            '<div class="adm-note">' + L("Super Admin: <strong>fardeeenmahamud@gmail.com</strong> — এই ইমেইল দিয়ে লগইন করলেই সব ক্ষমতা পাওয়া যাবে।", "Super Admin: <strong>fardeeenmahamud@gmail.com</strong> — sign in with this email for full power.") + '</div>' +
            '</div></div>';
          document.getElementById("adminLoginBtn").addEventListener("click", adminLogin);
          document.getElementById("adminPreviewBtn").addEventListener("click", enterAdminPreview);
          document.getElementById("adminGoogleBtn").addEventListener("click", adminGoogleLogin);
          document.getElementById("adminForgotBtn").addEventListener("click", adminForgotPassword);
          wirePassEye("aPass", "aPassEye");
          document.getElementById("aPass").addEventListener("keydown", function(e){ if (e.key === "Enter") adminLogin(); });
          document.getElementById("aEmail").addEventListener("keydown", function(e){ if (e.key === "Enter") adminLogin(); });
          if (admPendingMsg){ setAdmMsg(admPendingMsg.kind, admPendingMsg.text); admPendingMsg = null; }
          paintSbDiag();
          checkAuthProviders();
          return;
        }
        loginView.style.display = "none"; closeBtn.style.display = "none";
        app.style.display = "grid";
        renderAdmChrome();
        renderAdmView();
      }
      /* ---------- auth helpers: messages, provider status, session ---------- */
      function setAdmMsg(kind, text){
        var err = document.getElementById("adminErr"), ok = document.getElementById("adminOk");
        if (err){ err.textContent = kind === "err" ? text : ""; err.style.display = kind === "err" ? "block" : "none"; }
        if (ok){ ok.textContent = kind === "ok" ? text : ""; ok.style.display = kind === "ok" ? "block" : "none"; }
      }
      function authErrMsg(data, status){
        var code = String((data && (data.error_code || data.code)) || "").toLowerCase();
        var raw = String((data && (data.error_description || data.msg || data.message || data.error)) || "").toLowerCase();
        if (code.indexOf("email_not_confirmed") > -1 || raw.indexOf("not confirmed") > -1 || raw.indexOf("not verified") > -1)
          return L("আপনার ইমেইল এখনো কনফার্ম হয়নি, তাই লগইন আটকে আছে। Supabase → Authentication → Users-এ আপনার ইউজারটি খুলে কনফার্ম করুন, অথবা ইউজার বানানোর সময় “Auto Confirm User” টিক দিয়ে আবার বানান।", "Your email is not confirmed yet, so sign-in is blocked. In Supabase → Authentication → Users, confirm your user — or recreate it with “Auto Confirm User” ticked.");
        if (code.indexOf("invalid_credentials") > -1 || raw.indexOf("invalid login") > -1 || raw.indexOf("invalid credentials") > -1)
          return L("ইমেইল বা পাসওয়ার্ড মিলছে না। দুটি কারণ হতে পারে: (১) পাসওয়ার্ড ভুল — “পাসওয়ার্ড ভুলে গেছেন?” দিয়ে রিসেট করুন; (২) এই ইমেইলে Supabase-এ এখনো কোনো ইউজার তৈরি হয়নি — Supabase → Authentication → Users → Add user দিয়ে fardeeenmahamud@gmail.com ইউজারটি বানিয়ে “Auto Confirm User” টিক দিন।", "The email or password does not match. Two possible causes: (1) wrong password — reset it with “Forgot your password?”; (2) no user exists for this email in Supabase yet — create fardeeenmahamud@gmail.com under Supabase → Authentication → Users → Add user, with “Auto Confirm User” ticked.");
        if (raw.indexOf("rate") > -1 || status === 429)
          return L("অনেকবার ভুল চেষ্টা হয়েছে বলে Supabase কিছুক্ষণের জন্য লগইন থামিয়ে দিয়েছে। ২–৩ মিনিট অপেক্ষা করে আবার চেষ্টা করুন।", "Too many failed attempts — Supabase has paused sign-in for a short while. Wait 2–3 minutes and try again.");
        if (raw.indexOf("provider is not enabled") > -1 || raw.indexOf("unsupported provider") > -1)
          return L("এই লগইন পদ্ধতিটি Supabase-এ এখনো চালু হয়নি। Supabase Dashboard → Authentication → Providers থেকে চালু করতে হবে।", "This sign-in method is not enabled in Supabase yet. Enable it under Supabase Dashboard → Authentication → Providers.");
        if (raw.indexOf("user not found") > -1)
          return L("এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। Supabase → Authentication → Users-এ এই ইমেইল দিয়ে আগে ইউজার বানাতে হবে।", "No account was found for this email. Create the user first under Supabase → Authentication → Users.");
        return s("admin_login_err") + (status ? " (HTTP " + status + ")" : "");
      }
      function saveAdminSession(){
        try {
          if (adminToken) sessionStorage.setItem("vb_admin_session", JSON.stringify({ t: adminToken, r: adminRefresh || null, e: (adminUser && adminUser.email) || "" }));
          else sessionStorage.removeItem("vb_admin_session");
        } catch(e){}
      }
      function clearAdminSession(){ try { sessionStorage.removeItem("vb_admin_session"); } catch(e){} }
      function restoreAdminSession(){
        var raw = null;
        try { raw = sessionStorage.getItem("vb_admin_session"); } catch(e){}
        if (!raw) return;
        var sess = null; try { sess = JSON.parse(raw); } catch(e){}
        if (!sess || !sess.t) return;
        adminToken = sess.t; adminRefresh = sess.r || null;
        adminUser = { email: sess.e || "" };
        admAuthFallback = "silent";
        sbAuth("/auth/v1/user", { user: true })
          .then(function(r){ if (!r.ok || !r.data) throw new Error("expired"); adminUser = r.data; afterSignIn(); })
          .catch(function(){
            admAuthFallback = null;
            adminToken = null; adminRefresh = null; adminUser = null; clearAdminSession();
            if (adminIsOpen()) renderAdmin();
          });
      }
      function checkAuthProviders(){
        var box = document.getElementById("admAuthStatus");
        if (!box) return;
        if (admAuthProviders){ renderAuthStatus(); return; }
        sbAuth("/auth/v1/settings", {})
          .then(function(r){
            if (!r.ok || !r.data){ admAuthProviders = { ok: false }; renderAuthStatus(); return; }
            var st = r.data;
            var ext = st.external || {};
            admAuthProviders = { ok: true, email: ext.email !== false, google: !!ext.google, signupOff: !!st.disable_signup };
            renderAuthStatus();
          });
      }
      function renderAuthStatus(){
        var box = document.getElementById("admAuthStatus");
        if (!box || !admAuthProviders) return;
        var p = admAuthProviders;
        function chip(on, label, offNote){
          return '<p class="adm-chip ' + (on ? "on" : "off") + '"><span class="dot"></span>' + label + (on ? "" : ' <small>— ' + offNote + '</small>') + '</p>';
        }
        var h = '<p class="st-t">' + L("লগইন সিস্টেমের অবস্থা (Supabase থেকে লাইভ)", "Sign-in system status (live from Supabase)") + '</p>';
        if (!p.ok){
          h += chip(false, L("Supabase সার্ভারে পৌঁছানো যাচ্ছে না", "Cannot reach the Supabase server"), L("দুটি সংযোগ পদ্ধতিতেই চেষ্টা হয়েছে", "both connection methods were tried"));
          var dt = sbDiagText();
          if (dt) h += '<p class="adm-diag">' + esc(dt) + '</p>';
          h += '<button type="button" class="adm-btn ghost sm" id="admRetryConn" style="margin-top:.45rem">' + L("আবার যাচাই করুন", "Retry connection") + '</button>';
        } else {
          h += chip(true, L("Supabase সংযোগ ঠিক আছে", "Supabase connection is OK"), "");
          h += chip(p.email, L("ইমেইল + পাসওয়ার্ড লগইন", "Email + password sign-in"), L("বন্ধ আছে", "disabled"));
          h += chip(p.google, "Google " + L("লগইন", "sign-in"), L("এখনো চালু হয়নি — Supabase → Authentication → Providers → Google চালু করুন", "not enabled yet — turn it on in Supabase → Authentication → Providers → Google"));
        }
        box.innerHTML = h;
        var rc = document.getElementById("admRetryConn");
        if (rc) rc.addEventListener("click", function(){ admAuthProviders = null; box.innerHTML = '<p class="st-t">' + L("লগইন সিস্টেমের অবস্থা", "Sign-in system status") + '</p><p class="adm-chip"><span class="dot"></span>' + L("আবার যাচাই করা হচ্ছে…", "Checking again…") + '</p>'; checkAuthProviders(); });
        paintSbDiag();
        var g = document.getElementById("adminGoogleBtn");
        if (g && p.ok && !p.google){
          g.disabled = true;
          g.title = L("Google লগইন Supabase-এ এখনো চালু হয়নি", "Google sign-in is not enabled in Supabase yet");
        }
      }
      function adminLogin(){
        var emailEl = document.getElementById("aEmail"), passEl = document.getElementById("aPass");
        var email = emailEl.value.trim().toLowerCase();
        var pass = passEl.value;
        var btn = document.getElementById("adminLoginBtn");
        maskPassword("aPass", "aPassEye");
        if (!email || !pass){ setAdmMsg("err", !email ? L("আগে আপনার ইমেইলটি লিখুন।", "Enter your email first.") : L("আগে পাসওয়ার্ডটি লিখুন।", "Enter your password first.")); return; }
        if (admAuthProviders && admAuthProviders.ok && !admAuthProviders.email){ setAdmMsg("err", L("Supabase-এ ইমেইল লগইন বন্ধ আছে। Supabase → Authentication → Providers → Email চালু করুন।", "Email sign-in is disabled in Supabase. Enable it under Supabase → Authentication → Providers → Email.")); return; }
        var oldLabel = btn ? btn.textContent : "";
        if (btn){ btn.disabled = true; btn.textContent = L("লগইন হচ্ছে…", "Signing in…"); }
        sbAuth("/auth/v1/token?grant_type=password", { method: "POST", body: { email: email, password: pass } })
        .then(function(r){
          if (btn){ btn.disabled = false; btn.textContent = oldLabel; }
          if (r.netErr || r.status === 0){ setAdmMsg("err", sbNetErrMsg()); paintSbDiag(); return; }
          if (!r.data || !r.data.access_token){ setAdmMsg("err", authErrMsg(r.data, r.status)); return; }
          adminToken = r.data.access_token; adminRefresh = r.data.refresh_token || null;
          adminUser = r.data.user || { email: email };
          if (passEl) passEl.value = "";
          admAuthFallback = null;
          vbClearAuthIntent();
          saveAdminSession();
          afterSignIn();
        });
      }
      function adminGoogleLogin(){
        if (admAuthProviders && admAuthProviders.ok && !admAuthProviders.google){
          setAdmMsg("err", L("Google লগইন এখনো চালু হয়নি — এজন্যই Google দিয়ে ঢোকা যাচ্ছিল না। চালু করতে: Supabase Dashboard → Authentication → Providers → Google → Enable করে Google Client ID ও Secret বসাতে হবে। ততদিন নিচে ইমেইল + পাসওয়ার্ড দিয়ে লগইন করুন।", "Google sign-in is not enabled yet — that is why Google login was not working. To enable it: Supabase Dashboard → Authentication → Providers → Google → Enable, and add a Google Client ID and Secret. Until then, sign in with email + password below."));
          return;
        }
        vbSetAuthIntent("admin");
        var redirect = window.location.href.split("#")[0].split("?")[0];
        var url = sbBase() + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(redirect);
        var inFrame = false;
        try { inFrame = window.self !== window.top; } catch(e){ inFrame = true; }
        if (inFrame){
          var w = null;
          try { w = window.open(url, "_blank"); } catch(e){}
          if (w){ setAdmMsg("ok", L("Google লগইন নতুন ট্যাবে খোলা হয়েছে — ওই ট্যাবেই সাইন ইন শেষ করুন, প্যানেল সেখানেই খুলবে।", "Google sign-in opened in a new tab — finish signing in there and the panel will open in that tab.")); return; }
        }
        try { window.location.href = url; }
        catch(e){ setAdmMsg("err", L("Google লগইন শুরু করা যায়নি। Supabase-এ Google provider চালু আছে কিনা দেখুন।", "Could not start Google sign-in. Check that the Google provider is enabled in Supabase.")); }
      }
      function adminForgotPassword(){
        vbSetAuthIntent("admin");
        var emailEl = document.getElementById("aEmail");
        var email = emailEl.value.trim().toLowerCase();
        if (!email){ setAdmMsg("err", L("আগে উপরের ঘরে আপনার ইমেইলটি লিখুন, তারপর আবার এই বাটনে চাপ দিন — রিসেট লিংক ওই ইমেইলেই যাবে।", "Type your email in the field above first, then tap this button again — the reset link goes to that email.")); emailEl.focus(); return; }
        var redirect = window.location.href.split("#")[0].split("?")[0];
        sbAuth("/auth/v1/recover", { method: "POST", body: { email: email, redirect_to: redirect } })
        .then(function(r){
          if (r.netErr || r.status === 0){ setAdmMsg("err", sbNetErrMsg()); paintSbDiag(); return; }
          if (r.ok) setAdmMsg("ok", L("রিসেট লিংক পাঠানো হয়েছে — আপনার ইমেইলের ইনবক্স (ও Spam ফোল্ডার) দেখুন। লিংকে চাপ দিলে এই পেজেই নতুন পাসওয়ার্ড দেওয়ার ঘর আসবে। ইমেইল না এলে বুঝবেন এই ইমেইলে Supabase-এ কোনো ইউজার নেই।", "Reset link sent — check your email inbox (and the Spam folder). Tapping the link brings the new-password form right here. If no email arrives, there is no Supabase user for this email."));
          else setAdmMsg("err", L("রিসেট লিংক পাঠানো যায়নি (HTTP " + r.status + ")। ইমেইলটি ঠিক আছে কিনা দেখুন — এই ইমেইলে Supabase-এ ইউজার না থাকলে লিংক যায় না।", "Could not send the reset link (HTTP " + r.status + "). Check the email — no link is sent when no Supabase user exists for it."));
        });
      }
      function adminSetNewPassword(){
        var inp = document.getElementById("aNewPass");
        var pass = inp ? inp.value : "";
        var btn = document.getElementById("adminSetPassBtn");
        if (!pass || pass.length < 6){ setAdmMsg("err", L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.")); return; }
        var oldLabel = btn ? btn.textContent : "";
        if (btn){ btn.disabled = true; btn.textContent = L("সেভ হচ্ছে…", "Saving…"); }
        sbAuth("/auth/v1/user", { method: "PUT", user: true, body: { password: pass } })
        .then(function(r){
          if (btn){ btn.disabled = false; btn.textContent = oldLabel; }
          maskPassword("aNewPass", "aNewPassEye");
          if (r.netErr || r.status === 0){ setAdmMsg("err", sbNetErrMsg()); paintSbDiag(); return; }
          if (!r.ok){ setAdmMsg("err", authErrMsg(r.data, r.status)); return; }
          if (inp) inp.value = "";
          admRecovery = false;
          admAuthFallback = null;
          vbClearAuthIntent();
          saveAdminSession();
          afterSignIn();
        });
      }
      function fetchAuthUser(){
        if (!adminToken) return Promise.resolve(null);
        return sbAuth("/auth/v1/user", { user: true })
          .then(function(r){ var u = (r && r.ok) ? r.data : null; if (u) adminUser = u; return u; })
          .catch(function(){ return null; });
      }
      /* Set when a sign-in that arrived through the admin path
         (Google OAuth with admin intent, or a restored admin
         session) still has to prove it is really an admin. If it
         turns out not to be, the person is a customer: hand the
         session to the customer dashboard with a friendly note
         instead of an admin-approval error panel. "open" = OAuth
         return, show the dashboard; "silent" = restored session,
         just convert it so My Account works. */
      var admAuthFallback = null;
      function admFallbackToCustomer(){
        var mode = admAuthFallback;
        admAuthFallback = null;
        var wasOpen = adminIsOpen();
        custToken = adminToken; custRefresh = adminRefresh;
        custUser = adminUser && adminUser.email ? adminUser : { email: "" };
        adminToken = null; adminRefresh = null; adminUser = null; adminProfile = null;
        admRecovery = false;
        clearAdminSession();
        closeAdmin();
        acctTab = "dashboard";
        var show = mode === "open" || wasOpen;
        afterCustSignIn(show).then(function(){
          if (show) setCustMsg("ok", L("আপনি সাইন ইন করেছেন ✓ এই অ্যাকাউন্টটি অ্যাডমিন অ্যাকাউন্ট নয়, তাই আপনার কাস্টমার ড্যাশবোর্ড খোলা হয়েছে।",
            "You are signed in ✓ This account is not an admin account, so your customer dashboard has been opened."));
        });
      }
      function admIsRealAdmin(){
        return !!(adminProfile && adminProfile.is_admin !== false);
      }
      function afterSignIn(){
        fetchAuthUser().then(function(){
          return sbRpc("my_admin_profile", {});
        }).then(function(r){
          if (r.ok && r.data){
            var d = Array.isArray(r.data) ? r.data[0] : r.data;
            if (d) adminProfile = d;
            admExtMissing = false;
          } else {
            admExtMissing = true;
            adminProfile = null;
          }
          if (!adminProfile){
            /* Security: admin rights come ONLY from the server-side
               my_admin_profile RPC (admin_users/RBAC). No email match
               and no localStorage invite may grant the panel — if the
               server does not confirm an admin, this is a customer. */
            adminProfile = { is_admin: false, role: "customer", is_super_admin: false, permissions: [], email: (adminUser && adminUser.email || "").toLowerCase() };
          }
          if (!admIsRealAdmin() && admAuthFallback){ admFallbackToCustomer(); return; }
          admAuthFallback = null;
          admView = "dashboard";
          renderAdmin();
          if (admIsRealAdmin()) loadAdmData();
          else if (adminProfile && adminProfile.is_admin === false) renderAdmView();
        }).catch(function(){
          admExtMissing = true;
          /* Server check unreachable: grant nothing (see above). */
          adminProfile = { is_admin: false, role: "customer", is_super_admin: false, permissions: [], email: (adminUser && adminUser.email || "").toLowerCase() };
          if (!admIsRealAdmin() && admAuthFallback){ admFallbackToCustomer(); return; }
          admAuthFallback = null;
          renderAdmin();
          if (admIsRealAdmin()) loadAdmData();
        });
      }
      function adminLogout(){
        if (admPreview){ exitAdminPreview(); return; }
        if (adminToken){
          sbAuth("/auth/v1/logout", { method: "POST", user: true }).catch(function(){});
        }
        adminToken = null; adminRefresh = null; adminUser = null; adminProfile = null;
        adminOrders = []; admAdmins = []; admInvites = []; admView = "dashboard";
        admCosts = {}; admCostsLoaded = false; admCostsErr = "";
        profitState.loaded = false; profitState.orders = []; profitState.items = []; profitState.costs = {};
        admRecovery = false; admAuthFallback = null; clearAdminSession();
        vbClearAuthIntent();
        renderAdmin();
      }
      function handleOAuthReturn(){
        function parseParams(str){
          var out = {};
          String(str || "").replace(/^[#?]/, "").split("&").forEach(function(pair){
            if (!pair) return;
            var i = pair.indexOf("=");
            if (i > -1){ try { out[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, " ")); } catch(e){} }
          });
          return out;
        }
        var hp = parseParams(window.location.hash || "");
        var qp = parseParams(window.location.search || "");
        var params = {}; var k;
        for (k in qp) params[k] = qp[k];
        for (k in hp) params[k] = hp[k];
        var hasAuthBits = !!(params.access_token || params.error || params.error_description || params.code);
        if (!hasAuthBits) return;
        try { history.replaceState(null, "", window.location.pathname); } catch(e){}
        if (params.error || params.error_description){
          var desc = String(params.error_description || params.error || "");
          var low = desc.toLowerCase();
          var msg;
          if (low.indexOf("provider is not enabled") > -1 || low.indexOf("unsupported provider") > -1)
            msg = L("Google লগইন Supabase-এ এখনো চালু হয়নি — তাই Google দিয়ে লগইন আটকে গেছে। Supabase Dashboard → Authentication → Providers → Google চালু করুন, অথবা আপাতত ইমেইল + পাসওয়ার্ড দিয়ে লগইন করুন।", "Google sign-in is not enabled in Supabase yet — that is why Google login got stuck. Enable it under Supabase Dashboard → Authentication → Providers → Google, or sign in with email + password for now.");
          else if (low.indexOf("redirect") > -1)
            msg = L("Supabase এই ওয়েবসাইটের ঠিকানাটিকে লগইনের পর ফেরার ঠিকানা হিসেবে অনুমোদন করেনি। Supabase → Authentication → URL Configuration-এ এই সাইটের ঠিকানাটি “Redirect URLs”-এ যোগ করতে হবে। ততদিন ইমেইল + পাসওয়ার্ড দিয়ে লগইন করুন।", "Supabase has not approved this site's address as a post-login return address. Add this site's address under Supabase → Authentication → URL Configuration → “Redirect URLs”. Until then, sign in with email + password.");
          else if (low.indexOf("expired") > -1 || low.indexOf("invalid") > -1 && low.indexOf("link") > -1)
            msg = L("লিংকটির মেয়াদ শেষ হয়ে গেছে বা আগেই ব্যবহার হয়েছে। লগইন পেজ থেকে আবার রিসেট লিংক পাঠান।", "This link has expired or was already used. Send a fresh reset link from the sign-in page.");
          else
            msg = L("লগইন সম্পন্ন হয়নি: ", "Sign-in did not complete: ") + desc;
          /* Only an explicit admin intent may open the admin
             panel. A customer (or a lost intent on mobile) sees
             the message in My Account, never the admin panel. */
          if (vbTakeAuthIntent() === "admin"){
            admPendingMsg = { kind: "err", text: msg };
            openAdmin();
          } else {
            custMsg = { kind: "err", text: msg };
            openAccount();
          }
          return;
        }
        if (params.access_token){
          /* Default is CUSTOMER. Only an explicit stored "admin"
             intent (set by the admin Google button / admin forgot
             password, kept in localStorage so it survives the
             mobile app-switch) takes the admin path — and even
             then, a non-admin account falls back to the customer
             dashboard instead of an approval error. */
          var intent = vbTakeAuthIntent();
          if (intent !== "admin"){
            custToken = params.access_token; custRefresh = params.refresh_token || null;
            custUser = { email: "" };
            acctTab = "dashboard";
            if (params.type === "recovery"){
              afterCustSignIn(true).then(function(){
                acctTab = "settings";
                setCustMsg("ok", L("লিংক যাচাই হয়েছে ✓ এখন নিচে নতুন পাসওয়ার্ড দিন।",
                  "Link verified ✓ Now set a new password below."));
              });
            } else {
              afterCustSignIn(true);
            }
            return;
          }
          adminToken = params.access_token; adminRefresh = params.refresh_token || null;
          if (params.type === "recovery") admRecovery = true;
          admAuthFallback = "open";
          saveAdminSession();
          openAdmin();
          if (admRecovery) renderAdmin(); else afterSignIn();
        }
      }

      /* ---------- admin data loading ---------- */
      function loadAdmData(){
        loadAdmCosts();
        loadAdmCoupons();
        loadAdminOrders();
        loadAdmProducts();
        loadAdmSettings();
        if (isSuper()) loadAdmAdmins();
      }
      function loadAdminOrders(){
        if (!adminToken){ adminOrders = orders.slice(); renderAdmChrome(); renderAdmView(); return; }
        osFetch("/admin-order-action", { action: "list" }, adminToken)
        .then(function(r){
          if (r.netErr) r = { ok: false, status: 404, data: {} };
          if (r.status === 404 || !r.ok && !(r.data && r.data.orders)){
            /* Edge Function not deployed — try the orders table directly, then this device's orders. */
            return sbRest("GET", "orders?select=*&order=created_at.desc&limit=200").then(function(rr){
              if (rr.ok && Array.isArray(rr.data) && rr.data.length){ adminOrders = rr.data; admRemoteNote = ""; }
              else { adminOrders = orders.slice(); admRemoteNote = L("সার্ভার ফাংশন এখনো ডিপ্লয় হয়নি — এই ডিভাইসে করা অর্ডারগুলো দেখানো হচ্ছে।", "Server functions are not deployed yet — showing orders placed on this device."); }
              renderAdmChrome(); renderAdmView();
            });
          }
          adminOrders = (r.data && r.data.orders) || (Array.isArray(r.data) ? r.data : []);
          admRemoteNote = "";
          renderAdmChrome(); renderAdmView();
        })
        .catch(function(){
          adminOrders = orders.slice();
          admRemoteNote = L("সার্ভারের সাথে যোগাযোগ হয়নি — এই ডিভাইসের অর্ডার দেখানো হচ্ছে।", "Could not reach the server — showing this device's orders.");
          renderAdmChrome(); renderAdmView();
        });
      }
      function adminSetStatus(id, status){
        var local = orders.filter(function(o){ return o.id === id; })[0];
        if (local){ local.status = status; saveOrders(); updateOrdersBadge(); }
        adminOrders.forEach(function(o){ if ((o.order_code || o.id) === id) o.status = status; });
        renderAdmChrome(); renderAdmView();
        osFetch("/admin-order-action", { action: "update_status", order_id: id, status: status }, adminToken)
        .then(function(r){
          if (r.ok) showToast(statusLabel(status));
          /* automated status email to the customer (server-side Resend) */
          var o = adminOrders.filter(function(x){ return String(x.order_code || x.id) === String(id); })[0];
          var em = o ? orderCustEmail(o) : "";
          if (r.ok && o && em){
            o.email_status = "sending"; renderAdmView();
            osFetch("/send-order-email", { order_id: id, email: em, type: "status_update", status: status, total: orderTotal(o) }, adminToken)
            .then(function(r2){
              o.email_status = (r2.ok && !(r2.data && (r2.data.sent === false || r2.data.error))) ? "sent" : "failed";
              renderAdmView();
            })
            .catch(function(){ o.email_status = "failed"; renderAdmView(); });
          }
        })
        .catch(function(){});
      }
      function adminSendCourier(id){
        osFetch("/courier-dispatch", { order_id: id }, adminToken)
        .then(function(r){ if (r.netErr || r.status === 404){ showToast(L("কুরিয়ার ফাংশন এখনো ডিপ্লয় হয়নি", "Courier function is not deployed yet")); return; } if (r.ok) showToast(s("courier_sent")); loadAdminOrders(); })
        .catch(function(){ showToast(L("কুরিয়ার ফাংশন এখনো ডিপ্লয় হয়নি", "Courier function is not deployed yet")); });
      }
      function admProductRecord(p, o){
        o = o || {};
        return {
          id: p.id,
          sku: o.sku || p.sku || "",
          name_bn: o.name_bn || p.name_bn || "",
          name_en: o.name_en || p.name_en || "",
          desc_bn: o.desc_bn != null ? o.desc_bn : (p.desc_bn || ""),
          desc_en: o.desc_en != null ? o.desc_en : (p.desc_en || ""),
          price: o.price != null ? o.price : p.price,
          old_price: o.old_price !== undefined ? o.old_price : (p.old_price != null ? p.old_price : null),
          stock: o.stock != null ? o.stock : (typeof p.stock === "number" ? p.stock : (p.in_stock ? 25 : 0)),
          active: o.active != null ? !!o.active : (p.active != null ? !!p.active : true),
          cat: o.cat || p.cat || "home",
          brand: o.brand != null ? o.brand : (p.brand || ""),
          img: o.img != null ? o.img : (p.img || ""),
          badge: o.badge != null ? o.badge : (p.badge || ""),
          featured: o.featured != null ? !!o.featured : !!p.featured,
          trending: o.trending != null ? !!o.trending : !!p.trending,
          sizes: parseSizes(o.sizes || p.sizes),
          colours: (o.colours && o.colours.length ? o.colours.slice() : parseColours(p.colours).map(function(c){ return c.hex; }).filter(Boolean)),
          created_at: o.created_at || p.created_at || null,
          updated_at: o.updated_at || p.updated_at || null,
          deleted_at: o.deleted_at !== undefined ? o.deleted_at : (p.deleted_at || null)
        };
      }
      function seedAdmProducts(){
        var over = lsGet("vb_prod_over", {});
        var extra = lsGet("vb_prod_extra", []);
        var deleted = lsGet("vb_prod_deleted", []);
        var base = PRODUCTS.filter(function(p){ return deleted.indexOf(p.id) < 0; }).map(function(p){
          return admProductRecord(p, over[p.id] || {});
        });
        return base.concat((extra || []).map(function(p){ return admProductRecord(p, {}); }));
      }
      function loadAdmProducts(){
        admProducts = seedAdmProducts();
        sbRest("GET", "products?select=*&limit=200").then(function(r){
          if (r.ok && Array.isArray(r.data) && r.data.length){
            var over = lsGet("vb_prod_over", {});
            admProducts = r.data.map(function(row){
              var local = PRODUCTS.filter(function(p){ return String(p.id) === String(row.id) || (row.sku && String(p.sku || "") === String(row.sku)); })[0] || {};
              var o = over[row.id] || {};
              var variants = (row.variants && !Array.isArray(row.variants) && typeof row.variants === "object") ? row.variants : {};
              var stock = row.stock_quantity != null ? row.stock_quantity : (row.stock != null ? row.stock : (o.stock != null ? o.stock : 25));
              return admProductRecord(local, {
                sku: row.sku || o.sku || local.sku || "",
                name_bn: row.name_bn || row.name || local.name_bn || "",
                name_en: row.name_en || row.name || local.name_en || "",
                desc_bn: row.description_bn != null ? row.description_bn : (row.desc_bn != null ? row.desc_bn : (o.desc_bn != null ? o.desc_bn : local.desc_bn || "")),
                desc_en: row.description_en != null ? row.description_en : (row.desc_en != null ? row.desc_en : (o.desc_en != null ? o.desc_en : local.desc_en || "")),
                price: row.price,
                old_price: row.compare_at_price != null ? row.compare_at_price : (row.old_price != null ? row.old_price : (o.old_price !== undefined ? o.old_price : (local.old_price != null ? local.old_price : null))),
                stock: stock,
                active: row.is_active !== false && row.active !== false,
                cat: row.category || row.cat || local.cat || "home",
                brand: row.brand || o.brand || local.brand || "",
                img: row.image_url || row.img || o.img || local.img || "",
                badge: row.badge || variants.badge || o.badge || local.badge || "",
                featured: !!(row.is_featured || row.featured || variants.featured || o.featured || local.featured),
                trending: !!(row.is_trending || row.trending || variants.trending || o.trending || local.trending),
                sizes: parseSizes(row.sizes || variants.sizes || o.sizes || local.sizes || []),
                colours: (o.colours && o.colours.length) ? o.colours.slice() : parseColours(row.colours || row.colors || variants.colours || variants.colors || local.colours || null).map(function(c){ return c.hex; }).filter(Boolean),
                created_at: row.created_at || null, updated_at: row.updated_at || null,
                deleted_at: row.deleted_at || null
              });
            }).map(function(p, i){ p.id = r.data[i].id; return p; });
            /* Soft-deleted products leave the normal list; they live
               in the Deleted view until restored. */
            if (typeof vbDel !== "undefined"){
              vbDel.localProducts = admProducts.filter(function(p){ return !!p.deleted_at; });
              if (typeof vbPersistLocalDeleted === "function") vbPersistLocalDeleted();
            }
            admProducts = admProducts.filter(function(p){ return !p.deleted_at; });
          }
          if (adminIsOpen()) renderAdmView();
        }).catch(function(){});
      }
      function saveProdOver(){
        var over = {}, extra = [], deleted = [];
        var baseIds = PRODUCTS.map(function(p){ return String(p.id); });
        admProducts.forEach(function(p){
          if (baseIds.indexOf(String(p.id)) > -1){
            over[p.id] = { sku: p.sku || "", name_bn: p.name_bn, name_en: p.name_en, desc_bn: p.desc_bn || "", desc_en: p.desc_en || "",
              price: p.price, old_price: p.old_price, stock: p.stock, active: p.active, cat: p.cat, brand: p.brand || "",
              img: p.img || "", badge: p.badge || "", featured: !!p.featured, trending: !!p.trending,
              sizes: p.sizes || [], colours: p.colours || [] };
          } else extra.push(p);
        });
        PRODUCTS.forEach(function(p){ if (!admProducts.some(function(x){ return String(x.id) === String(p.id); })) deleted.push(p.id); });
        lsSet("vb_prod_over", over); lsSet("vb_prod_extra", extra); lsSet("vb_prod_deleted", deleted);
      }
      /* Saving in the admin editor immediately creates/updates the
         homepage card and the #product/<sku> sub-page data. There is
         no separate manual card step. */
      function syncStorefrontProduct(p){
        if (!p) return;
        var idx = -1;
        PRODUCTS.forEach(function(x, i){
          if (idx < 0 && (String(x.id) === String(p.id) || (p.sku && String(x.sku || "") === String(p.sku)))) idx = i;
        });
        if (p.active === false){
          if (idx > -1) PRODUCTS.splice(idx, 1);
        } else {
          var old = idx > -1 ? PRODUCTS[idx] : {};
          var rec = Object.assign({}, old, {
            id: p.id, sku: p.sku || "", cat: p.cat || "home", img: p.img || old.img || "",
            price: Number(p.price) || 0,
            old_price: p.old_price != null && Number(p.old_price) > Number(p.price) ? Number(p.old_price) : null,
            in_stock: Number(p.stock) > 0, stock: Math.max(0, parseInt(p.stock, 10) || 0),
            sizes: parseSizes(p.sizes), colours: parseColours(p.colours),
            badge: p.badge || "", featured: !!p.featured, trending: !!p.trending, brand: p.brand || "",
            name_bn: p.name_bn || p.name_en || "", name_en: p.name_en || p.name_bn || "",
            desc_bn: p.desc_bn || p.desc_en || "", desc_en: p.desc_en || p.desc_bn || "",
            pop: old.pop || 99, rating: old.rating || 0, reviews: old.reviews || 0
          });
          /* Auto-optimized upload: detail page must use the full
             file, not a stale local img_full inherited from `old`. */
          if (vbIsUploadedProductImage(rec.img)) rec.img_full = vbProductFullUrl(rec.img);
          if (idx > -1) PRODUCTS[idx] = rec; else PRODUCTS.unshift(rec);
        }
        var feat = PRODUCTS.filter(function(x){ return x.featured; });
        var rest = PRODUCTS.filter(function(x){ return !x.featured; });
        FEATURED_IDS = feat.concat(rest).slice(0, 4).map(function(x){ return x.id; });
        if (typeof renderFilters === "function") renderFilters();
        if (typeof renderProducts === "function") renderProducts();
        if (typeof renderFeatured === "function") renderFeatured();
        var page = document.getElementById("productPage");
        if (page && !page.hidden && String(pdId) === String(p.id) && p.active !== false) renderProductPage(true);
      }
      function syncCustomizerProduct(p){
        if (!p || typeof czProducts === "undefined" || !Array.isArray(czProducts)) return;
        var rec = {
          id: p.id, sku: p.sku || "", name_bn: p.name_bn, name_en: p.name_en,
          desc_bn: p.desc_bn || "", desc_en: p.desc_en || "", price: p.price,
          old_price: p.old_price, stock: p.stock, cat: p.cat, brand: p.brand || "",
          img: p.img || "", badge: p.badge || "", sizes: p.sizes || [], colours: p.colours || [],
          rating: 0, featured: !!p.featured, trending: !!p.trending, active: p.active !== false
        };
        var idx = -1;
        czProducts.forEach(function(x, i){
          if (idx < 0 && (String(x.id) === String(p.id) || (p.sku && String(x.sku || "") === String(p.sku)))) idx = i;
        });
        if (idx > -1) czProducts[idx] = Object.assign({}, czProducts[idx], rec);
        else czProducts.unshift(rec);
      }
      function admLiveToast(live, bnDone, enDone){
        showToast(live
          ? L(bnDone + " — Supabase-এ লাইভ ✓", enDone + " — live in Supabase ✓")
          : L(bnDone + " — শুধু এই ডিভাইসে সেভ হয়েছে, লাইভ নয়", enDone + " — saved on this device only, not live"));
      }
      function admLocalNoteHTML(name){
        var t = name ? collTable(name) : null;
        if (name && !t) return '<div class="adm-local-note"><strong>' + L("শুধু এই ডিভাইসে সেভ হয়।", "Saved on this device only.") + '</strong> ' +
          L("এই অংশের জন্য Supabase টেবিল এখনো নেই, তাই এখানকার পরিবর্তন লাইভ ওয়েবসাইটে যাবে না।", "There is no Supabase table for this section yet, so changes here do not reach the live website.") + '</div>';
        return '<div class="adm-local-note">' + L("সেভ করলে Supabase-এ পাঠানোর চেষ্টা হবে; সফল হলে “লাইভ” আর না হলে “শুধু এই ডিভাইসে” — বার্তায় স্পষ্ট দেখা যাবে।",
          "Saving tries Supabase first; the message clearly says “live” on success or “this device only” if it could not reach the server.") + '</div>';
      }
      function prodRemoteRow(p, level){
        var variants = { colours: p.colours || [], sizes: p.sizes || [], featured: !!p.featured, trending: !!p.trending, badge: p.badge || "" };
        if (level === 0) return {
          sku: p.sku || null, name: p.name_en, name_bn: p.name_bn, name_en: p.name_en,
          description_bn: p.desc_bn || null, description_en: p.desc_en || null,
          category: p.cat, price: Number(p.price) || 0,
          compare_at_price: p.old_price != null ? Number(p.old_price) : null,
          old_price: p.old_price != null ? Number(p.old_price) : null,
          stock_quantity: Math.max(0, parseInt(p.stock, 10) || 0),
          image_url: p.img || null, is_active: p.active !== false,
          brand: p.brand || null, badge: p.badge || null,
          is_featured: !!p.featured, is_trending: !!p.trending, variants: variants,
          deleted_at: p.deleted_at || null
        };
        if (level === 1) return {
          sku: p.sku || null, name_bn: p.name_bn, name_en: p.name_en,
          description_bn: p.desc_bn || null, description_en: p.desc_en || null,
          category: p.cat, price: Number(p.price) || 0,
          compare_at_price: p.old_price != null ? Number(p.old_price) : null,
          stock_quantity: Math.max(0, parseInt(p.stock, 10) || 0),
          image_url: p.img || null, is_active: p.active !== false, variants: variants
        };
        return {
          sku: p.sku || null, name_bn: p.name_bn, name_en: p.name_en,
          category: p.cat, price: Number(p.price) || 0,
          stock_quantity: Math.max(0, parseInt(p.stock, 10) || 0),
          image_url: p.img || null, is_active: p.active !== false
        };
      }
      function prodRemoteError(r){
        var d = r && r.data;
        return (d && (d.message || d.error_description || d.error || d.hint)) ||
          (r && r.raw ? String(r.raw).slice(0, 240) : "") ||
          ("HTTP " + ((r && r.status) || 0));
      }
      /* Returns {ok,row,error,partial}. The editor shows the real
         Supabase error and stays open when ok is false. */
      function prodRemoteSaveDetailed(p, del){
        if (admPreview) return Promise.resolve({ ok: false, error: L("ডিজাইন প্রিভিউতে সেভ হয় না", "Nothing is saved in Design Preview") });
        if (!adminToken) return Promise.resolve({ ok: false, error: L("লগইন করা নেই", "Not logged in") });
        if (del){
          /* Soft delete: deleted_at + is_active=false. The row stays
             in Supabase and can be restored from the Deleted view. */
          var delBody = { deleted_at: new Date().toISOString(), is_active: false };
          return sbRest("PATCH", "products?id=eq." + encodeURIComponent(p.id), delBody, { "Prefer": "return=representation" })
            .then(function(r){
              if (r.ok) return { ok: true, row: Array.isArray(r.data) ? r.data[0] : null };
              return sbRest("PATCH", "products?id=eq." + encodeURIComponent(p.id), { is_active: false }, { "Prefer": "return=representation" })
                .then(function(r2){ return r2.ok ? { ok: true, row: Array.isArray(r2.data) ? r2.data[0] : null } : { ok: false, error: prodRemoteError(r2) }; });
            })
            .catch(function(err){ return { ok: false, error: String((err && err.message) || err || "network error") }; });
        }
        if (!p.sku) p.sku = "VB-" + String(p.id || Date.now().toString(36)).replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toUpperCase();
        var remoteId = (typeof p.id === "number" || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(p.id || ""))) ? p.id : null;
        function attempt(level){
          var row = prodRemoteRow(p, level);
          var req = remoteId
            ? sbRest("PATCH", "products?id=eq." + encodeURIComponent(remoteId), row, { "Prefer": "return=representation" })
            : sbRest("POST", "products?on_conflict=sku", row, { "Prefer": "resolution=merge-duplicates,return=representation" });
          return req.then(function(r){
            if (r.ok && remoteId && Array.isArray(r.data) && !r.data.length){
              return sbRest("POST", "products?on_conflict=sku", row, { "Prefer": "resolution=merge-duplicates,return=representation" })
                .then(function(r2){
                  if (r2.ok) return { ok: true, row: Array.isArray(r2.data) ? r2.data[0] : null, partial: level > 0 };
                  if (level < 2) return attempt(level + 1);
                  return { ok: false, error: prodRemoteError(r2) };
                });
            }
            if (r.ok) return { ok: true, row: Array.isArray(r.data) ? r.data[0] : null, partial: level > 0 };
            if (level < 2) return attempt(level + 1);
            return { ok: false, error: prodRemoteError(r) };
          }).catch(function(err){
            if (level < 2) return attempt(level + 1);
            return { ok: false, error: String((err && err.message) || err || "network error") };
          });
        }
        return attempt(0);
      }
      function prodRemoteSave(p, del){
        return prodRemoteSaveDetailed(p, del).then(function(r){ return !!r.ok; });
      }
      function collTable(name){ return { categories: "categories", brands: "brands", coupons: "coupons", banners: "banners", testimonials: "testimonials", pages: "pages" }[name] || null; }
      function collGet(name, seed){
        var v = lsGet("vb_coll_" + name, null);
        if (Array.isArray(v)) return v;
        lsSet("vb_coll_" + name, seed);
        var t = collTable(name);
        if (t && adminToken){
          sbRest("GET", t + "?select=*&limit=200").then(function(r){
            if (r.ok && Array.isArray(r.data) && r.data.length){ lsSet("vb_coll_" + name, r.data); if (adminIsOpen()) renderAdmView(); }
          }).catch(function(){});
        }
        return seed;
      }
      function collSet(name, arr){
        lsSet("vb_coll_" + name, arr);
        var t = collTable(name);
        if (!t || !adminToken) return Promise.resolve(false);
        return sbRest("POST", t, arr, { "Prefer": "resolution=merge-duplicates" })
          .then(function(r){ return !!r.ok; }).catch(function(){ return false; });
      }
      function collDeleteRemote(name, id){
        var t = collTable(name);
        if (!t || !adminToken) return Promise.resolve(false);
        if (["categories", "banners", "testimonials"].indexOf(name) > -1 && typeof vbSoftDeleteRemote === "function"){
          var extra = name === "banners" ? { active: false } : { is_active: false };
          return vbSoftDeleteRemote(t, id, extra).then(function(r){ return !!r.ok; });
        }
        return sbRest("DELETE", t + "?id=eq." + encodeURIComponent(id))
          .then(function(r){ return !!r.ok; }).catch(function(){ return false; });
      }
      function normalizeAdmDeliverySettings(){
        if (!admSettings) return { home: 60, other: 135 };
        var home = deliveryRate(admSettings.delivery_charge_home_district, 60);
        var other = deliveryRate(admSettings.delivery_charge_other_district, 135);
        admSettings.delivery_charge_home_district = home;
        admSettings.delivery_charge_other_district = other;
        delete admSettings.delivery_charge;
        delete admSettings.del_in;
        delete admSettings.del_out;
        return { home: home, other: other };
      }
      function loadAdmSettings(){
        var seed = { shop_name: "Viral Bazar", whatsapp: SETTINGS.whatsapp_display, facebook: SETTINGS.facebook, email: "", address: SETTINGS.shop_address_en, address_bn: SETTINGS.shop_address_bn, address_en: SETTINGS.shop_address_en, cod: true, bkash: SETTINGS.bkash_number || "", nagad: SETTINGS.nagad_number || "", fb_pixel_id: SETTINGS.fb_pixel_id || "", ga_measurement_id: SETTINGS.ga_measurement_id || "", delivery_charge_home_district: deliveryHomeCharge(), delivery_charge_other_district: deliveryOtherCharge(), currency: "BDT (৳)", site_title: "Viral Bazar", maintenance: false, tagline: (lang === "bn" ? SETTINGS.tagline_bn : SETTINGS.tagline_en) };
        admSettings = Object.assign({}, seed, lsGet("vb_shop_settings", null) || {});
        if (admSettings.address_bn === undefined) admSettings.address_bn = SETTINGS.shop_address_bn;
        if (admSettings.address_en === undefined) admSettings.address_en = SETTINGS.shop_address_en;
        normalizeAdmDeliverySettings();
        sbRest("GET", "shop_settings?select=*&limit=50").then(function(r){
          if (!r.ok || !Array.isArray(r.data) || !r.data.length) return;
          var objRow = r.data.filter(function(row){ return row && row.settings && typeof row.settings === "object"; })[0];
          if (objRow) admSettings = Object.assign({}, seed, admSettings, objRow.settings);
          /* Zone-rate key rows win over the settings object. */
          r.data.forEach(function(row){
            if (row && (row.key === "delivery_charge_home_district" || row.key === "delivery_charge_other_district"))
              admSettings[row.key] = row.value;
          });
          normalizeAdmDeliverySettings(); lsSet("vb_shop_settings", admSettings); if (adminIsOpen()) renderAdmView();
        }).catch(function(){});
      }
      function syncGrowthFromAdmSettings(){
        if (!admSettings) return;
        if (admSettings.fb_pixel_id !== undefined) SETTINGS.fb_pixel_id = String(admSettings.fb_pixel_id || "").trim();
        if (admSettings.ga_measurement_id !== undefined) SETTINGS.ga_measurement_id = String(admSettings.ga_measurement_id || "").trim();
        if (admSettings.bkash !== undefined) SETTINGS.bkash_number = String(admSettings.bkash || "").trim();
        if (admSettings.nagad !== undefined) SETTINGS.nagad_number = String(admSettings.nagad || "").trim();
        vbGrowthSettingsApply();
      }
      function saveAdmSettings(){
        syncGrowthFromAdmSettings();
        var rates = normalizeAdmDeliverySettings();
        dynApplyDelivery(rates.home, rates.other);
        paintDeliveryUI(); updateTotals();
        lsSet("vb_shop_settings", admSettings);
        SETTINGS.shop_address_bn = admSettings.address_bn || "";
        SETTINGS.shop_address_en = admSettings.address_en || "";
        dynAddrFromSettings = true;
        if (typeof czState !== "undefined" && czState && czState.shop)
          czState.shop.address = { bn: SETTINGS.shop_address_bn, en: SETTINGS.shop_address_en };
        if (typeof vbPaintShopAddress === "function") vbPaintShopAddress();
        if (!adminToken){ admLiveToast(false, "সেটিংস সেভ হয়েছে", "Settings saved"); return Promise.resolve(false); }
        var objectSave = sbRest("POST", "shop_settings", { id: 1, settings: admSettings }, { "Prefer": "resolution=merge-duplicates" })
          .then(function(r){ return !!r.ok; }).catch(function(){ return false; });
        var deliveryRows = [
          { key: "delivery_charge_home_district", value: rates.home, is_public: true },
          { key: "delivery_charge_other_district", value: rates.other, is_public: true },
          { key: "shop_address", value: { bn: admSettings.address_bn || "", en: admSettings.address_en || "" }, is_public: true }
        ];
        var deliverySave = sbRest("POST", "shop_settings?on_conflict=key", deliveryRows, { "Prefer": "resolution=merge-duplicates" })
          .then(function(r){ return !!r.ok; }).catch(function(){ return false; });
        return Promise.all([objectSave, deliverySave]).then(function(rs){
          var live = admView === "set-shipping" ? rs[1] : (rs[0] || rs[1]);
          admLiveToast(live, "সেটিংস সেভ হয়েছে", "Settings saved");
          return live;
        });
      }
      function loadAdmAdmins(){
        admRpcAdmins = false;
        sbRest("GET", "admin_users?select=*&order=created_at.asc").then(function(r){
          if (r.ok && Array.isArray(r.data)){ admAdmins = r.data; admRpcAdmins = true; }
          else admAdmins = [];
          return sbRest("GET", "pending_admin_invites?select=*&order=created_at.desc");
        }).then(function(r){
          if (r && r.ok && Array.isArray(r.data)) admInvites = r.data;
          else admInvites = lsGet("vb_admin_invites", []);
          if (adminIsOpen() && admView === "admins") renderAdmView();
          renderAdmChrome();
        }).catch(function(){ admInvites = lsGet("vb_admin_invites", []); });
      }

