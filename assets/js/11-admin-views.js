/* ============================================================
   Viral Bazar — 11-admin-views.js
   Admin chrome (sidebar/topbar), admin views, wholesale cost + profit reports.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- chrome (sidebar / topbar) ---------- */
      function pendingCount(){ return adminOrders.filter(function(o){ return normStatus(o) === "Pending"; }).length; }
      function renderAdmChrome(){
        if (!adminToken && !admPreview) return;
        var nav = document.getElementById("admNav");
        if (nav){
          var html = "";
          NAV_GROUPS.forEach(function(g){
            var items = g.items.filter(function(it){ return it.permAny ? it.permAny.some(function(k){ return hasPerm(k); }) : hasPerm(it.perm); });
            if (!items.length) return;
            if (g.grp) html += '<div class="grp">' + (lang === "bn" ? g.grp[0] : g.grp[1]) + '</div>';
            items.forEach(function(it){
              html += '<button type="button" data-act="nav" data-view="' + it.v + '" class="' + (admView === it.v ? "on" : "") + '">' + (NAV_ICONS[it.icon] || "") + '<span>' + (lang === "bn" ? it.bn : it.en) + '</span>' +
                (it.badge === "pending" && pendingCount() > 0 ? '<span class="cnt">' + bnDigits(pendingCount()) + '</span>' : '') + '</button>';
            });
          });
          nav.innerHTML = html;
        }
        var nm = document.getElementById("admProfName"); if (nm) nm.textContent = admPreview ? "MD Hasan Mahmud" : displayName();
        var rl = document.getElementById("admProfRole"); if (rl) rl.textContent = admPreview ? "Super Admin · Preview" : roleLabel();
        var av = document.getElementById("admAvatar");
        if (av){
          if (isSuper()){ av.innerHTML = '<img src="assets/img-1.png" alt="Viral Bazar logo" style="width:100%;height:100%;object-fit:cover;display:block" />'; av.style.background = "#D8DEE9"; }
          else { av.textContent = "A"; av.style.background = ""; }
        }
        var bd = document.getElementById("admBellBdg");
        if (bd){ var bc = admPreview ? 5 : pendingCount(); bd.textContent = bnDigits(bc); bd.style.display = bc > 0 ? "flex" : "none"; }
        var gs = document.getElementById("admGlobalSearch"); if (gs) gs.placeholder = L("যেকোনো কিছু খুঁজুন… (পণ্য, অর্ডার, কাস্টমার)", "Search anything… (product, order, customer)");
        var lo = document.getElementById("admLogoutTop"); if (lo) lo.textContent = admPreview ? L("লগইন করুন", "Login") : s("admin_logout");
        var hsl = document.getElementById("admHomeSideLbl"); if (hsl) hsl.textContent = L("হোমপেজে ফিরুন", "Back to Homepage");
        var hsb = document.getElementById("admHomeSide"); if (hsb) hsb.setAttribute("aria-label", L("হোমপেজে ফিরুন", "Back to Homepage"));
        var htl = document.getElementById("admHomeTopLbl"); if (htl) htl.textContent = L("ওয়েবসাইট দেখুন", "View Website");
        var hts = document.getElementById("admHomeTopShort"); if (hts) hts.textContent = L("হোম", "Home");
        var htb = document.getElementById("admHomeTop"); if (htb) htb.setAttribute("aria-label", L("ওয়েবসাইট দেখুন — হোমপেজে ফিরুন", "View Website — back to homepage"));
        var sn = document.getElementById("admSysNote"); if (sn) sn.textContent = admPreview ? L("প্রিভিউ মোড — ডেমো ডেটা দেখানো হচ্ছে", "Preview mode — demo data") : (admExtMissing ? L("Admin extension SQL এখনো চালানো হয়নি", "Admin extension SQL not run yet") : L("Supabase সংযুক্ত আছে", "Supabase connected"));
      }
      function admDeniedHTML(){
        return '<div class="adm-card"><div class="adm-empty">' + L("এই অংশটি দেখার অনুমতি আপনার নেই। অনুমতি শুধু Super Admin দিতে পারেন।", "You do not have permission for this section. Only the Super Admin can grant permissions.") + '</div></div>';
      }
      function admBannerHTML(){
        if (admPreview) return '<div class="adm-banner preview"><span><span class="pv-tag">PREVIEW</span> <strong>' + L("ডিজাইন প্রিভিউ — ডেমো ডেটা।", "Design preview — demo data.") + '</strong> ' + L("এখানে দেখানো সংখ্যা ও অর্ডারগুলো নমুনা, আসল বিক্রি নয়। পরিবর্তন করতে লগইন করুন।", "The numbers and orders shown here are samples, not real sales. Log in to make changes.") + '</span><span class="adm-banner-actions">' + admHomeBtnHTML("adm-btn ghost sm") + '<button type="button" class="adm-btn dark sm" data-act="preview-exit">' + L("লগইন করুন", "Login") + '</button></span></div>';
        var h = "";
        if (admExtMissing) h += '<div class="adm-banner"><strong>' + L("Admin extension SQL এখনো চালানো হয়নি।", "The admin-extension SQL has not been run yet.") + '</strong> ' + L("Supabase SQL Editor-এ admin-extension.sql চালালেই role/permission, admin invite আর shop table (categories, brands, coupons, banners, testimonials, pages, shop_settings) লাইভ হবে। ততদিন পর্যন্ত পরিবর্তনগুলো এই ডিভাইসে সেভ হচ্ছে, কিছুই হারাবে না।", "Run admin-extension.sql in the Supabase SQL Editor to make roles/permissions, admin invites and the shop tables live. Until then, changes are saved on this device so nothing is lost.") + '</div>';
        if (admRemoteNote) h += '<div class="adm-banner">' + esc(admRemoteNote) + '</div>';
        return h;
      }
      function orderCustName(o){ var c = o.customer || {}; return o.customer_name || c.name || "—"; }
      function orderCustPhone(o){ var c = o.customer || {}; return o.customer_phone || o.phone || c.phone || ""; }
      function orderCustEmail(o){ var c = o.customer || {}; return o.customer_email || o.email || c.email || ""; }
      function orderEmailStatus(o){
        if (!orderCustEmail(o)) return "none";
        if (o.email_status) return o.email_status;
        if (o.email_sent === true || o.confirmation_email_sent) return "sent";
        if (o.email_sent === false) return "failed";
        return "pending";
      }
      function admEmailCell(o){
        var email = orderCustEmail(o), id = o.order_code || o.id || "";
        if (!email) return '<span style="color:#8A97AC;font-size:.82rem">' + L("ইমেইল দেওয়া হয়নি", "No email given") + '</span>';
        var st = orderEmailStatus(o);
        var label = st === "sent" ? L("ইমেইল পাঠানো হয়েছে", "Email sent") :
          st === "failed" ? L("ইমেইল যায়নি", "Email failed") :
          st === "sending" ? L("পাঠানো হচ্ছে…", "Sending…") : L("ইমেইল বাকি", "Email pending");
        return '<span style="font-size:.82rem;word-break:break-all">' + esc(email) + '</span><br>' +
          '<span class="email-pill ' + st + '">' + label + '</span>' +
          (hasPerm("orders.manage") ? '<div style="margin-top:.4rem"><button type="button" class="adm-btn ghost sm" data-act="ord-email-resend" data-id="' + esc(id) + '">' +
            L("ইমেইল আবার পাঠান", "Resend email") + '</button></div>' : '');
      }
      function orderTotal(o){ return o.total != null ? o.total : (o.total_amount != null ? o.total_amount : 0); }
      function orderItemsText(o){
        var items = o.items || o.order_items || [];
        if (!items.length) return "—";
        return items.map(function(it){
          var nm = lang === "bn" ? (it.name_bn || it.name || "") : (it.name_en || it.name || "");
          if (!nm) return "";
          var qty = it.qty || it.quantity || 1;
          return nm + (it.size ? " (" + s("size_lbl") + ": " + it.size + ")" : "") + (qty > 1 ? " ×" + qty : "");
        }).filter(Boolean).join(", ") || "—";
      }
      function customersDerived(){
        var map = {};
        adminOrders.forEach(function(o){
          var ph = orderCustPhone(o); if (!ph) return;
          if (!map[ph]) map[ph] = { name: orderCustName(o), phone: ph, email: (o.customer && o.customer.email) || o.customer_email || "", count: 0, spent: 0, last: o.created_at || o.date || "" };
          map[ph].count++; if (normStatus(o) !== "Cancelled") map[ph].spent += orderTotal(o);
          var d = o.created_at || o.date || ""; if (d > map[ph].last) map[ph].last = d;
        });
        return Object.keys(map).map(function(k){ return map[k]; }).sort(function(a, b){ return b.spent - a.spent; });
      }
      function sparkSVG(vals, color){
        if (!vals.length) vals = [0, 0];
        var max = Math.max.apply(null, vals.concat([1]));
        var w = 84, h = 30;
        var pts = vals.map(function(v, i){ return (i / Math.max(1, vals.length - 1)) * (w - 4) + 2 + "," + (h - 3 - (v / max) * (h - 8)); }).join(" ");
        return '<svg width="' + w + '" height="' + h + '" style="margin-top:.35rem"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      }
      function dailySeries(days){
        var out = [], now = new Date();
        for (var i = days - 1; i >= 0; i--){
          var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
          var key = d.toDateString();
          var rev = 0, cnt = 0;
          adminOrders.forEach(function(o){
            var od = o.created_at || o.date; if (!od) return;
            if (new Date(od).toDateString() === key && normStatus(o) !== "Cancelled"){ rev += orderTotal(o); cnt++; }
          });
          out.push({ label: d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }), rev: rev, cnt: cnt });
        }
        return out;
      }
      function previewDailySeries(days){
        var out = [], now = new Date();
        for (var i = days - 1; i >= 0; i--){
          var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
          var idx = days - 1 - i;
          out.push({ label: d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }), rev: Math.round(43000 + Math.sin(idx / 3.1) * 15000 + Math.sin(idx / 7.3) * 6000 + (idx % 5) * 1600), cnt: Math.max(8, Math.round(34 + Math.sin(idx / 2.6) * 11 + (idx % 3) * 2)) });
        }
        return out;
      }
      function pctUp(v){ return '<span style="color:#1E9E6A;font-weight:700">↑ ' + bnDigits(v) + '%</span>'; }
      function previewKpiHTML(series7){
        return kpiCard("#2A2623", KPI_ICONS.cart, L("মোট অর্ডার", "Total Orders"), bnDigits(Number(2847).toLocaleString("en-IN")), pctUp("12.5"), sparkSVG(series7.map(function(p){ return p.cnt; }), "#2A2623")) +
          kpiCard("#1E9E6A", KPI_ICONS.money, L("মোট আয়", "Total Revenue"), taka(1285420), pctUp("18.7"), sparkSVG(series7.map(function(p){ return p.rev; }), "#1E9E6A")) +
          kpiCard("#8B7E74", KPI_ICONS.users, L("মোট কাস্টমার", "Total Customers"), bnDigits(Number(18732).toLocaleString("en-IN")), pctUp("10.3"), sparkSVG([6, 9, 8, 12, 11, 15, 18], "#8B7E74")) +
          kpiCard("#E8820C", KPI_ICONS.box, L("মোট পণ্য", "Total Products"), bnDigits(Number(5420).toLocaleString("en-IN")), pctUp("8.1"), sparkSVG([10, 12, 11, 14, 16, 15, 19], "#E8820C")) +
          kpiCard("#0E9594", KPI_ICONS.eye, L("মোট ভিজিটর", "Total Visitors"), bnDigits("1,24,693"), pctUp("22.4"), sparkSVG([12, 15, 14, 19, 22, 21, 26], "#0E9594"));
      }
      function chartLegendHTML(){
        return '<span class="chart-legend"><span><i style="background:#2A2623"></i>' + L("বিক্রি", "Sales") + '</span><span><i style="background:#1E9E6A"></i>' + L("অর্ডার", "Orders") + '</span></span>';
      }
      function lineChartSVG(series){
        var w = 640, h = 220, padL = 44, padB = 26, padT = 12;
        var max = Math.max.apply(null, series.map(function(p){ return p.rev; }).concat([100]));
        var maxC = Math.max.apply(null, series.map(function(p){ return p.cnt; }).concat([1]));
        function X(i){ return padL + (i / Math.max(1, series.length - 1)) * (w - padL - 12); }
        function Y(v){ return padT + (1 - v / max) * (h - padT - padB); }
        function Yc(v){ return padT + (1 - v / maxC) * (h - padT - padB); }
        function fmtY(v){ if (v >= 100000) return (Math.round(v / 10000) / 10) + "L"; if (v >= 1000) return Math.round(v / 1000) + "k"; return String(v); }
        var grid = "";
        for (var g = 0; g <= 4; g++){ var y = padT + g * (h - padT - padB) / 4; var val = Math.round(max * (1 - g / 4)); grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - 12) + '" y2="' + y + '" stroke="#E4E9F2"/><text x="' + (padL - 6) + '" y="' + (y + 4) + '" font-size="10" fill="#8A97AC" text-anchor="end">' + fmtY(val) + '</text>'; }
        var ptsR = series.map(function(p, i){ return X(i) + "," + Y(p.rev); }).join(" ");
        var ptsC = series.map(function(p, i){ return X(i) + "," + Yc(p.cnt); }).join(" ");
        var area = '<polygon points="' + padL + "," + (h - padB) + " " + ptsR + " " + (w - 12) + "," + (h - padB) + '" fill="#2A2623" opacity="0.07"/>';
        var dots = series.map(function(p, i){ return '<circle cx="' + X(i) + '" cy="' + Y(p.rev) + '" r="3" fill="#2A2623"><title>' + esc(p.label) + " — " + taka(p.rev) + '</title></circle>'; }).join("");
        var dotsC = series.map(function(p, i){ return '<circle cx="' + X(i) + '" cy="' + Yc(p.cnt) + '" r="2.6" fill="#1E9E6A"><title>' + esc(p.label) + " — " + bnDigits(p.cnt) + '</title></circle>'; }).join("");
        var mi = 0; series.forEach(function(p, i){ if (p.rev > series[mi].rev) mi = i; });
        var bubble = "";
        if (series.length > 3 && series[mi].rev > 0){
          var btxt = taka(series[mi].rev);
          var bw = Math.max(88, btxt.length * 7.6 + 20);
          var bx = Math.min(Math.max(X(mi) - bw / 2, padL), w - 12 - bw);
          var by = Math.max(2, Y(series[mi].rev) - 46);
          bubble = '<g><rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="37" rx="8" fill="#FFFFFF" stroke="#DCE4F0"/><text x="' + (bx + bw / 2) + '" y="' + (by + 17) + '" font-size="11.5" font-weight="800" fill="#0A1830" text-anchor="middle">' + esc(btxt) + '</text><text x="' + (bx + bw / 2) + '" y="' + (by + 30) + '" font-size="9" fill="#8A97AC" text-anchor="middle">' + esc(series[mi].label) + '</text></g>';
        }
        var labs = series.map(function(p, i){ if (series.length > 12 && i % Math.ceil(series.length / 8) !== 0) return ""; return '<text x="' + X(i) + '" y="' + (h - 8) + '" font-size="10" fill="#8A97AC" text-anchor="middle">' + esc(p.label) + '</text>'; }).join("");
        return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto" role="img">' + grid + area +
          '<polyline points="' + ptsR + '" fill="none" stroke="#2A2623" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<polyline points="' + ptsC + '" fill="none" stroke="#1E9E6A" stroke-width="2" stroke-linejoin="round"/>' + dots + dotsC + bubble + labs + '</svg>';
      }

      /* ---------- admin views ---------- */
      function renderAdmView(){
        var body = document.getElementById("adminBody");
        if (!body || (!adminToken && !admPreview)) return;
        if (!admPreview && adminProfile && adminProfile.is_admin === false && !isSuper()){
          /* Two very different cases: the server answered "not an
             admin", or the server check itself failed (admExtMissing)
             and nothing was granted. Say which, and offer a retry —
             a failed check must not look like a locked-out panel. */
          var deniedMsg = admExtMissing
            ? L("সার্ভার থেকে আপনার অ্যাডমিন অনুমতি যাচাই করা যায়নি, তাই প্যানেল খোলা হয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "Your admin permission could not be verified with the server, so the panel was not opened. Check the connection and try again.")
            : L("এই অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়। Super Admin (fardeeenmahamud@gmail.com) অনুমোদন দিলেই প্যানেল খুলবে।", "This account is not approved as an admin. The panel opens once the Super Admin approves it.");
          body.innerHTML = '<div class="adm-hello"><h2>' + L("স্বাগতম", "Welcome") + '</h2></div>' +
            '<div class="adm-card" style="margin-top:1rem"><div class="adm-empty">' + deniedMsg +
            '<br><br><span class="adm-banner-actions" style="justify-content:center">' +
            (admExtMissing ? '<button type="button" class="adm-btn" data-act="adm-retry-profile">' + L("আবার যাচাই করুন", "Retry verification") + '</button>' : '') +
            '<button type="button" class="adm-btn ghost" data-act="go-home">' + L("হোমপেজে ফিরুন", "Back to Homepage") + '</button>' +
            '<button type="button" class="adm-btn dark" data-act="logout">' + s("admin_logout") + '</button></span></div></div>';
          return;
        }
        if (admView === "theme") admView = "customizer"; /* merged into one customizer */
        var v = admView;
        var permMap = { products: "products.view", categories: "products.view", brands: "products.view", variants: "products.view", bulk: "products.manage", inventory: "inventory.manage", orders: "orders.view", refunds: "orders.view", customers: "customers.view", coupons: "marketing.manage", promotions: "marketing.manage", emailcamp: "marketing.manage", smscamp: "marketing.manage", pages: "content.manage", menus: "content.manage", banners: "content.manage", blog: "content.manage", testimonials: "content.manage", team: "content.manage", reports: "reports.view", profit: "reports.view", admins: "__super__" };
        if (v.indexOf("set-") === 0) permMap[v] = "settings.manage";
        if ((v === "theme" || v === "customizer" || v === "api") && !czCanUse()){ body.innerHTML = admBannerHTML() + admDeniedHTML(); return; }
        if (v === "backup" && !(hasPerm("settings.manage") || hasPerm("reports.view"))){ body.innerHTML = admBannerHTML() + admDeniedHTML(); return; }
        if (v === "history" && !(hasPerm("settings.manage") || hasPerm("content.manage") || hasPerm("reports.view"))){ body.innerHTML = admBannerHTML() + admDeniedHTML(); return; }
        if (v === "deleted" && !(hasPerm("products.view") || hasPerm("content.manage"))){ body.innerHTML = admBannerHTML() + admDeniedHTML(); return; }
        if (permMap[v] && !hasPerm(permMap[v])){ body.innerHTML = admBannerHTML() + admDeniedHTML(); return; }
        var fn = { dashboard: vDashboard, products: vProducts, categories: vCategories, brands: vBrands, variants: vVariants, inventory: vInventory, bulk: vBulk, orders: vOrders, customers: vCustomers, refunds: vRefunds, coupons: vCoupons, promotions: vPromotions, emailcamp: vEmailCamp, smscamp: vSmsCamp, pages: vPages, menus: vMenus, banners: vBanners, blog: vBlog, testimonials: vReviewScreenshots, team: vTeam, reports: vReports, profit: vProfit, admins: vAdmins, theme: vThemeCustomization, customizer: vCustomizer, api: vApiConnect, history: vHistory, deleted: vDeleted, backup: vBackup }[v];
        if (!fn && v.indexOf("set-") === 0) fn = vSettings;
        body.innerHTML = admBannerHTML() + (fn ? fn() : vDashboard());
        var gs = document.getElementById("admGlobalSearch");
        if (gs && gs.value && (v === "orders" || v === "products" || v === "customers")){ /* search applied inside views */ }
      }
      function kpiCard(iconBg, icon, label, value, sub, spark){
        return '<div class="kpi-card"><span class="ic" style="background:' + iconBg + ';box-shadow:0 10px 18px ' + iconBg + '45">' + icon + '</span><span class="kpi-mid"><span class="kl">' + label + '</span><span class="kv">' + value + '</span><span class="ks">' + sub + '</span></span>' + (spark ? '<span class="kpi-spark">' + spark + '</span>' : "") + '</div>';
      }
      var KPI_ICONS = {
        cart: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
        money: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>',
        users: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        box: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
        eye: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>'
      };
      function vDashboard(){
        function custAv(name){
          var parts = String(name || "?").trim().split(/\s+/);
          var ini = parts.map(function(w){ return w.charAt(0); }).slice(0, 2).join("").toUpperCase() || "?";
          var cols = ["#2A2623", "#1E9E6A", "#8B7E74", "#E8820C", "#0E9594", "#C8401F"];
          var hsh = 0; for (var ci = 0; ci < String(name || "").length; ci++) hsh += String(name).charCodeAt(ci);
          return '<span class="cust-av" style="background:' + cols[hsh % cols.length] + '">' + esc(ini) + '</span>';
        }
        var total = adminOrders.length;
        var revenue = adminOrders.filter(function(o){ return normStatus(o) === "Delivered"; }).reduce(function(sm, o){ return sm + orderTotal(o); }, 0);
        var custs = customersDerived();
        var series7 = dailySeries(7), seriesR = dailySeries(admRange);
        if (admPreview){ series7 = previewDailySeries(7); seriesR = previewDailySeries(admRange); }
        var topMap = {};
        adminOrders.forEach(function(o){ (o.items || []).forEach(function(it){ var nm = lang === "bn" ? (it.name_bn || it.name || "") : (it.name_en || it.name || ""); if (!nm) return; if (!topMap[nm]) topMap[nm] = { name: nm, qty: 0, price: it.price || 0, img: "" }; topMap[nm].qty += it.qty || 1; var pr = PRODUCTS.filter(function(p){ return p.name_en === it.name || p.name_bn === it.name; })[0]; if (pr){ topMap[nm].img = pr.img; topMap[nm].price = pr.price; } }); });
        var tops = Object.keys(topMap).map(function(k){ return topMap[k]; }).sort(function(a, b){ return b.qty - a.qty; }).slice(0, 5);
        if (admPreview) tops = [
          { name: "Wireless Earbuds Pro", qty: 2450, price: 1999, img: "" },
          { name: "Smart Watch Series 8", qty: 1820, price: 2999, img: "" },
          { name: "Travel Backpack", qty: 1520, price: 1499, img: "" },
          { name: "RGB LED Ring Light", qty: 1320, price: 1299, img: "" },
          { name: "Portable Bluetooth Speaker", qty: 1120, price: 1799, img: "" }
        ];
        var recent = adminOrders.slice().sort(function(a, b){ return String(b.created_at || b.date || "").localeCompare(String(a.created_at || a.date || "")); }).slice(0, 5);
        var newC = custs.filter(function(c){ return c.count <= 1; }).length;
        var retC = custs.length - newC;
        var newPct = custs.length ? Math.round(newC / custs.length * 100) : 0;
        if (admPreview) newPct = 78;
        var circ = 2 * Math.PI * 52;
        var acts = recent.map(function(o){
          var st = normStatus(o);
          var col = st === "Delivered" ? "#1E9E6A" : (st === "Cancelled" || st === "Returned" ? "#C8401F" : "#2A2623");
          return '<div class="act-item"><span class="dot" style="background:' + col + '"></span><div>' + L("অর্ডার", "Order") + ' <strong>' + esc(o.order_code || o.id || "") + '</strong> — ' + statusLabel(st) + '<span>' + fmtDate(o.created_at || o.date) + ' · ' + esc(orderCustName(o)) + '</span></div></div>';
        }).join("");
        if (admPreview) acts =
          '<div class="act-item"><span class="dot" style="background:#8B7E74"></span><div>' + L("নতুন অর্ডার", "New order") + ' <strong>#VB100245</strong> ' + L("এসেছে", "placed") + '<span>' + L("২ মিনিট আগে · ডেমো", "2 minutes ago · Demo") + '</span></div></div>' +
          '<div class="act-item"><span class="dot" style="background:#1E9E6A"></span><div>' + L("পণ্য", "A product") + ' <strong>"Smart Watch"</strong> ' + L("আপডেট হয়েছে", "was updated") + '<span>' + L("৫ মিনিট আগে · ডেমো", "5 minutes ago · Demo") + '</span></div></div>' +
          '<div class="act-item"><span class="dot" style="background:#2A2623"></span><div>' + L("নতুন কাস্টমার নিবন্ধিত হয়েছেন", "New customer registered") + '<span>' + L("৮ মিনিট আগে · ডেমো", "8 minutes ago · Demo") + '</span></div></div>' +
          '<div class="act-item"><span class="dot" style="background:#E8820C"></span><div>' + L("কুপন", "Coupon") + ' <strong>"VIRAL10"</strong> ' + L("ব্যবহৃত হয়েছে", "was used") + '<span>' + L("১০ মিনিট আগে · ডেমো", "10 minutes ago · Demo") + '</span></div></div>' +
          '<div class="act-item"><span class="dot" style="background:#C8401F"></span><div>' + L("রিফান্ড অনুরোধ", "Refund request") + ' <strong>#RF10012</strong> ' + L("এসেছে", "received") + '<span>' + L("১৫ মিনিট আগে · ডেমো", "15 minutes ago · Demo") + '</span></div></div>';
        var rocketSVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>';
        function qaTile(view, icon, bg, col, label){ return '<button type="button" data-act="nav" data-view="' + view + '"><span class="qa-ic" style="background:' + bg + ';color:' + col + '">' + icon + '</span>' + label + '</button>'; }
        var quickCardHTML = '<div class="adm-card qa-card"><div class="qa-head">' + rocketSVG + L("কুইক অ্যাকশন", "Quick Actions") + '</div><div class="qa-grid">' +
          qaTile("products", NAV_ICONS.box, "#EEF1F6", "#5B6B84", L("পণ্য যোগ করুন", "Add Product")) +
          qaTile("orders", NAV_ICONS.cart, "#FFF1E0", "#E8820C", L("অর্ডার ম্যানেজ", "Manage Orders")) +
          qaTile("coupons", NAV_ICONS.pct, "#FEF3C7", "#D97706", L("কুপন যোগ করুন", "Add Coupon")) +
          qaTile("emailcamp", NAV_ICONS.mail, "#E8F0FE", "#2A2623", L("নিউজলেটার পাঠান", "Send Newsletter")) +
          qaTile("reports", NAV_ICONS.chart, "#F3EFEA", "#8B7E74", L("রিপোর্ট দেখুন", "View Reports")) +
          qaTile("set-general", NAV_ICONS.gear, "#EEF1F6", "#64748B", L("ওয়েবসাইট সেটিংস", "Website Settings")) +
          '</div></div>';
        var promoHTML = '<div class="adm-card promo-card"><span class="pc-ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></span><div><div class="pc-t">' + L("আপনার ব্যবসা বাড়ান", "Grow Your Business") + '<br>' + L("সাথে", "with") + ' <em>Viral Bazar</em></div><button type="button" class="adm-btn dark sm" data-act="nav" data-view="promotions" style="margin-top:.55rem">' + L("প্রমোশন দেখুন", "See Promotions") + ' →</button></div></div>';
        var sideColHTML = '<div class="dash-side">' + quickCardHTML + promoHTML + '</div>';
        var h = '<div class="adm-hello-row"><div class="adm-hello"><h2>' + L("আবার স্বাগতম, ", "Welcome Back, ") + esc(displayName()) + '!</h2><p>' + L("আজ আপনার দোকানে যা যা হচ্ছে, এক নজরে।", "Here is what is happening in your store today.") + '</p></div>' +
          '<select id="admRangeSelect" class="adm-range-select" aria-label="Date range">' + [[7, "গত ৭ দিন", "Last 7 Days"], [30, "গত ৩০ দিন", "Last 30 Days"], [90, "গত ৩ মাস", "Last 3 Months"], [365, "গত ১ বছর", "Last 1 Year"]].map(function(r){ return '<option value="' + r[0] + '"' + (admRange === r[0] ? " selected" : "") + '>' + (lang === "bn" ? r[1] : r[2]) + '</option>'; }).join("") + '</select></div>';
        h += '<div class="kpi-grid">' + (admPreview ? previewKpiHTML(series7) : (
          kpiCard("#2A2623", KPI_ICONS.cart, L("মোট অর্ডার", "Total Orders"), bnDigits(total), L("সব সময়ের", "All time"), sparkSVG(series7.map(function(p){ return p.cnt; }), "#2A2623")) +
          kpiCard("#1E9E6A", KPI_ICONS.money, L("মোট আয় (ডেলিভারি হয়েছে)", "Total Revenue (delivered)"), taka(revenue), bnDigits(adminOrders.filter(function(o){ return normStatus(o) === "Delivered"; }).length) + " " + L("টি ডেলিভারি", "deliveries"), sparkSVG(series7.map(function(p){ return p.rev; }), "#1E9E6A")) +
          kpiCard("#8B7E74", KPI_ICONS.users, L("মোট কাস্টমার", "Total Customers"), bnDigits(custs.length), L("অর্ডার থেকে গণনা করা", "Counted from orders"), "") +
          kpiCard("#E8820C", KPI_ICONS.box, L("মোট পণ্য", "Total Products"), bnDigits(admProducts.length), bnDigits(admProducts.filter(function(p){ return p.active; }).length) + " " + L("টি সক্রিয়", "active"), "") +
          kpiCard("#0E9594", KPI_ICONS.eye, L("পেন্ডিং অর্ডার", "Pending Orders"), bnDigits(pendingCount()), L("যাচাই করা বাকি", "Awaiting action"), ""))) +
          '</div>';
        h += '<div class="dash-main">' +
          '<div class="adm-card"><div class="ch"><h3>' + L("বিক্রির সারসংক্ষেপ", "Sales Overview") + '</h3><span style="display:inline-flex;align-items:center;gap:1.1rem;flex-wrap:wrap">' + chartLegendHTML() + '<span class="range-tabs">' + [7, 30, 90, 365].map(function(r){ return '<button type="button" data-act="range" data-r="' + r + '" class="' + (admRange === r ? "on" : "") + '">' + (r === 7 ? "7D" : r === 30 ? "30D" : r === 90 ? "3M" : "1Y") + '</button>'; }).join("") + '</span></span></div>' +
          (total ? lineChartSVG(seriesR) : '<div class="adm-empty">' + L("এখনো কোনো অর্ডার নেই — প্রথম অর্ডার এলেই এখানে চার্ট দেখা যাবে।", "No orders yet — the chart appears with the first order.") + '</div>') + '</div>' +
          '<div class="adm-card"><div class="ch"><h3>' + L("সেরা বিক্রিত পণ্য", "Top Selling Products") + '</h3><a data-act="nav" data-view="products">' + L("সব দেখুন →", "View All →") + '</a></div>' +
          (tops.length ? tops.map(function(t, i){ return '<div class="top-row"><span class="rk">' + bnDigits(i + 1) + '</span>' + (t.img ? '<img src="' + esc(vbSafeUrl(t.img)) + '" alt="' + esc(t.name) + '" />' : '<span class="tph">' + NAV_ICONS.box + '</span>') + '<span class="tn"><strong>' + esc(t.name) + '</strong><span>' + bnDigits(t.qty) + " " + L("টি বিক্রি", "sold") + '</span></span><span class="tp">' + taka(t.price) + '</span></div>'; }).join("") : '<div class="adm-empty">' + L("এখনো বিক্রির তথ্য নেই।", "No sales data yet.") + '</div>') + '</div>' + sideColHTML + '</div>';
        h += '<div class="dash-bottom">' +
          '<div class="adm-card"><div class="ch"><h3>' + L("সাম্প্রতিক অর্ডার", "Recent Orders") + '</h3><a data-act="nav" data-view="orders">' + L("সব দেখুন →", "View All →") + '</a></div>' +
          (recent.length ? '<div class="adm-table-wrap"><table class="adm-table dash-recent"><thead><tr><th>#</th><th>' + L("কাস্টমার", "Customer") + '</th><th>' + L("পণ্য", "Product(s)") + '</th><th>' + L("পরিমাণ", "Amount") + '</th><th>' + L("অবস্থা", "Status") + '</th><th>' + L("তারিখ", "Date") + '</th><th>' + L("অ্যাকশন", "Action") + '</th></tr></thead><tbody>' +
            recent.map(function(o){ var st = normStatus(o); return '<tr><td><strong>' + esc(o.order_code || o.id || "") + '</strong></td><td><span style="display:flex;align-items:center;gap:.55rem">' + custAv(orderCustName(o)) + esc(orderCustName(o)) + '</span></td><td>' + esc(orderItemsText(o)) + '</td><td>' + taka(orderTotal(o)) + '</td><td><span class="pill ' + st + '">' + statusLabel(st) + '</span></td><td>' + fmtDate(o.created_at || o.date) + '</td><td><button type="button" class="row-act" data-act="nav" data-view="orders" aria-label="' + L("অর্ডার খুলুন", "Open order") + '">•••</button></td></tr>'; }).join("") + '</tbody></table></div>' : '<div class="adm-empty">' + s("no_orders_admin") + '</div>') + '</div>' +
          '<div class="adm-card"><div class="ch"><h3>' + L("কাস্টমার গ্রোথ", "Customer Growth") + '</h3><a data-act="nav" data-view="customers">' + L("বিস্তারিত দেখুন →", "View Details →") + '</a></div>' +
          (custs.length ? '<div style="display:flex;align-items:center;gap:1.1rem;flex-wrap:wrap"><svg width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#E4E9F2" stroke-width="13"/><circle cx="60" cy="60" r="52" fill="none" stroke="#2A2623" stroke-width="13" stroke-dasharray="' + (circ * newPct / 100) + " " + circ + '" transform="rotate(-90 60 60)" stroke-linecap="round"/><text x="60" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="#0A1830">' + bnDigits(newPct) + '%</text><text x="60" y="76" text-anchor="middle" font-size="10" fill="#8A97AC">' + L("গ্রোথ", "Growth") + '</text></svg><div style="font-size:.88rem;line-height:1.9;color:#33415C"><span><i style="display:inline-block;width:.6rem;height:.6rem;border-radius:99px;background:#2A2623;margin-right:.4rem"></i>' + L("নতুন কাস্টমার", "New Customers") + ' (' + bnDigits(newPct) + '%)</span><br><span><i style="display:inline-block;width:.6rem;height:.6rem;border-radius:99px;background:#C9D4E6;margin-right:.4rem"></i>' + L("ফিরে আসা কাস্টমার", "Returning") + ' (' + bnDigits(100 - newPct) + '%)</span></div></div>' : '<div class="adm-empty">' + L("এখনো কাস্টমারের তথ্য নেই।", "No customer data yet.") + '</div>') + (admPreview ? '<div style="margin-top:.95rem;font-size:.88rem;color:#66738C"><span style="color:#1E9E6A;font-weight:800">↑ ' + bnDigits("18.2") + '%</span> ' + L("গত মাসের তুলনায়", "compared to last month") + '</div>' : '') + '</div>' +
          '<div class="adm-card"><div class="ch"><h3><svg width="17" height="17" viewBox="0 0 24 24" fill="#F59E0B" stroke="#F59E0B" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>' + L("সাম্প্রতিক কার্যকলাপ", "Recent Activities") + '</h3><a data-act="nav" data-view="reports">' + L("সব দেখুন →", "View All →") + '</a></div><div class="act-feed">' + (acts || '<div class="adm-empty">' + L("এখনো কোনো কার্যকলাপ নেই।", "No activity yet.") + '</div>') + '</div></div></div></div>';
        return h;
      }
      function admPageHead(title, sub){
        return '<div class="adm-hello"><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>';
      }
      function admProdBlank(){
        return { id: "new", sku: "", name_bn: "", name_en: "", desc_bn: "", desc_en: "", price: "", old_price: null,
          stock: 25, active: true, cat: Object.keys(CATS)[0] || "home", brand: "", img: "", badge: "",
          featured: false, trending: false, sizes: [], colours: [] };
      }
      function admProdDraftFromEditor(){
        function v(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; }
        function checked(id){ var el = document.getElementById(id); return !!(el && el.checked); }
        var price = parseFloat(v("pfPrice"));
        var oldRaw = v("pfOld");
        return {
          name_bn: v("pfNameBn"), name_en: v("pfNameEn"),
          desc_bn: v("pfDescBn"), desc_en: v("pfDescEn"),
          price: isNaN(price) ? 0 : price,
          old_price: oldRaw === "" ? null : parseFloat(oldRaw),
          stock: Math.max(0, parseInt(v("pfStock"), 10) || 0),
          cat: v("pfCat") || "home", brand: v("pfBrand"), sku: v("pfSku"),
          img: v("pfImg"), badge: v("pfBadge"),
          sizes: parseSizes(v("pfSizes")),
          colours: v("pfColours").split(",").map(function(x){ return x.trim(); }).filter(function(x){ return /^#[0-9a-fA-F]{3,8}$/.test(x); }),
          active: checked("pfActive"), featured: checked("pfFeatured"), trending: checked("pfTrending")
        };
      }
      function admProdPreviewRecord(rec){
        var fallbackImg = (CATS[rec.cat] && CATS[rec.cat].img) || "assets/img-2.jpg";
        return Object.assign({}, rec, {
          id: rec.id || "preview",
          name_bn: rec.name_bn || rec.name_en || L("নতুন পণ্যের নাম", "New product name"),
          name_en: rec.name_en || rec.name_bn || "New product name",
          desc_bn: rec.desc_bn || rec.desc_en || L("পণ্যের বিবরণ এখানে দেখাবে।", "The product description will appear here."),
          desc_en: rec.desc_en || rec.desc_bn || "The product description will appear here.",
          img: rec.img || fallbackImg,
          in_stock: rec.active !== false && Number(rec.stock) > 0,
          colours: parseColours(rec.colours),
          rating: 0, reviews: 0, pop: 99
        });
      }
      function admProdSubpagePreviewHTML(rec){
        var p = admProdPreviewRecord(rec);
        var off = offPct(p);
        var st = stockInfo(p);
        var sizes = productSizes(p);
        var cols = productColours(p);
        return '<div class="prod-editor-grid">' +
          '<div class="prod-editor-media">' +
            (rec.img ? '<img src="' + esc(vbSafeUrl(rec.img)) + '" alt="' + esc(pname(p)) + '" />' : '<span>' + L("পণ্যের ছবি এখানে দেখাবে", "Product photo will appear here") + '</span>') +
            (off > 0 ? '<span class="off-badge">−' + bnDigits(off) + '%</span>' : '') +
            (!p.in_stock ? '<span class="oos">' + s("out_of_stock") + '</span>' : '') +
          '</div>' +
          '<div class="prod-editor-detail">' +
            '<p class="pd-cat">' + esc(catLabel(p.cat)) + (p.brand ? ' · ' + esc(p.brand) : '') + '</p>' +
            '<h1 class="pd-name">' + esc(pname(p)) + '</h1>' +
            '<div class="pd-price"><span class="now">' + taka(p.price) + '</span>' +
              (off > 0 ? '<span class="old">' + taka(p.old_price) + '</span><span class="off">−' + bnDigits(off) + '%</span>' : '') + '</div>' +
            '<p><span class="pd-stock ' + st.cls + '"><span class="dot"></span>' + esc(st.label) + '</span></p>' +
            (sizes.length ? '<div class="pd-opt"><span class="lab">' + s("pd_size") + '</span><div class="pd-sizes">' +
              sizes.map(function(sz, i){ return '<button type="button" class="' + (i === 0 ? "on" : "") + '" tabindex="-1">' + esc(sz) + '</button>'; }).join("") + '</div></div>' : '') +
            (cols.length ? '<div class="pd-opt"><span class="lab">' + s("select_colour") + '</span><div class="pd-colours">' +
              cols.map(function(c, i){ return '<button type="button" class="sw' + (i === 0 ? " on" : "") + '" style="background:' + vbSafeHex(c.hex, "#999999") + '" tabindex="-1" aria-label="' + esc(colourLabelOf(c)) + '"></button>'; }).join("") + '</div></div>' : '') +
            '<p class="pd-desc">' + esc(lang === "bn" ? p.desc_bn : p.desc_en) + '</p>' +
            '<div class="prod-editor-delivery"><strong>' + s("pd_delivery_t") + '</strong>' + deliveryAreaText() + ' — ' + deliveryPickText() + '<br>' + s("cod_desc") + '</div>' +
            (p.sku ? '<p class="profit-note">SKU: ' + esc(p.sku) + ' · #product/' + esc(p.sku) + '</p>' : '') +
          '</div></div>';
      }
      function admProdCardPreviewHTML(rec){
        return '<div class="prod-card-preview">' + cardHTML(admProdPreviewRecord(rec)) + '</div>';
      }
      function paintAdmProdPreview(){
        var preview = document.getElementById("admProdPreview");
        var card = document.getElementById("admProdCardPreview");
        if (!preview && !card) return;
        var rec = admProdDraftFromEditor();
        if (admProdEdit && admProdEdit !== "new") rec.id = admProdEdit;
        if (preview) preview.innerHTML = admProdSubpagePreviewHTML(rec);
        if (card) card.innerHTML = admProdCardPreviewHTML(rec);
        var hint = document.getElementById("pfProfitHint");
        if (hint){
          var costEl = document.getElementById("pfCost");
          var cost = costEl && costEl.value.trim() !== "" ? parseFloat(costEl.value) : null;
          hint.textContent = (cost != null && isFinite(cost) && rec.price > 0)
            ? L("প্রতি পিসে আনুমানিক লাভ: ", "Estimated profit per unit: ") + taka(Math.round(rec.price - cost)) +
              " (" + bnDigits(((rec.price - cost) / rec.price * 100).toFixed(1)) + "%)"
            : "";
        }
      }
      function admProdEditorHTML(ep, isNew){
        var p = ep || admProdBlank();
        var costVal = ep && admCosts[admSkuOf(ep)] != null ? admCosts[admSkuOf(ep)] : "";
        var catKeys = Object.keys(CATS);
        if (p.cat && catKeys.indexOf(p.cat) < 0) catKeys.push(p.cat);
        function field(id, label, value, type, placeholder, full){
          return '<div class="adm-field' + (full ? ' full' : '') + '"><label for="' + id + '">' + label + '</label>' +
            '<input id="' + id + '" type="' + (type || "text") + '" value="' + esc(value == null ? "" : value) + '"' +
            (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '') + (type === "number" ? ' min="0" step="any"' : '') + ' /></div>';
        }
        function area(id, label, value){
          return '<div class="adm-field full"><label for="' + id + '">' + label + '</label>' +
            '<textarea id="' + id + '" rows="4">' + esc(value || "") + '</textarea></div>';
        }
        var h = '<div class="prod-editor">' +
          '<div class="prod-editor-top"><div>' +
            '<button type="button" class="pd-back" data-act="prod-cancel">← ' + L("পণ্যের তালিকায় ফিরুন", "Back to products") + '</button>' +
            '<h2 style="margin-top:14px">' + (isNew ? L("নতুন পণ্য যোগ করুন", "Add a new product") : L("পণ্য এডিট করুন", "Edit product")) + '</h2>' +
            '<p>' + L("এটি পণ্যের বড় sub-page editor। নিচে তথ্য বদলালেই উপরের sub-page preview আর homepage card preview নিজে নিজে বদলে যাবে। Save করলে কার্ড ও sub-page স্বয়ংক্রিয়ভাবে তৈরি/আপডেট হবে।",
              "This is the full product sub-page editor. As you type below, the sub-page preview and homepage card preview update automatically. Saving creates or updates the card and sub-page for you.") + '</p>' +
          '</div><div class="prod-editor-actions">' +
            '<button type="button" class="adm-btn ghost" data-act="prod-cancel">' + L("বাতিল", "Cancel") + '</button>' +
            '<button type="button" class="adm-btn" data-act="prod-save" ' + (admProdSaving ? "disabled" : "") + '>' +
              (admProdSaving ? L("সেভ হচ্ছে…", "Saving…") : (isNew ? L("পণ্য যোগ করুন", "Add product") : L("আপডেট করুন", "Update product"))) + '</button>' +
          '</div></div>' +
          (admPreview ? '<p class="prod-editor-demo"><strong>' + L("ডিজাইন প্রিভিউ — ডেমো editor।", "Design Preview — demo editor.") + '</strong> ' +
            L("এখানে সব field ও preview দেখতে পারবেন, কিন্তু কিছুই সেভ হবে না। আসল পণ্য যোগ/এডিট করতে লগইন করুন।",
              "You can try every field and preview here, but nothing will be saved. Log in to add or edit real products.") + '</p>' : '') +
          (admProdError ? '<p class="prod-editor-error" role="alert"><strong>' + L("সেভ হয়নি: ", "Not saved: ") + '</strong>' + esc(admProdError) + '</p>' : '') +
          vbRestoreBannerHTML("product") +
          '<p style="margin:.8rem 0 0;display:flex;gap:.6rem;flex-wrap:wrap;align-items:center">' + vbAutoStatusHTML("product") +
          (ep && (ep.created_at || ep.updated_at) ? '<span class="vb-meta">' +
            (ep.created_at ? L("তৈরি: ", "Created: ") + esc(vbDateTime(ep.created_at)) : '') +
            (ep.updated_at ? " · " + L("সর্বশেষ আপডেট: ", "Last updated: ") + esc(vbDateTime(ep.updated_at)) : '') + '</span>' : '') +
          '<span class="vb-meta">' + L("Draft auto-save হয়; পাইকারি মূল্য auto-save হয় না।", "Drafts auto-save; wholesale cost never auto-saves.") + '</span></p>' +
          '<section class="prod-editor-preview" aria-label="' + L("পণ্যের sub-page preview", "Product sub-page preview") + '">' +
            '<p class="pd-crumb" style="margin:0 0 14px">' + s("pd_home") + ' · ' + s("pd_products") + ' · <strong>' + L("Live preview", "Live preview") + '</strong></p>' +
            '<div id="admProdPreview">' + admProdSubpagePreviewHTML(p) + '</div>' +
          '</section>' +
          '<div class="prod-editor-fields"><section class="prod-editor-card">' +
            '<h3>' + L("পণ্যের তথ্য", "Product details") + '</h3>' +
            '<p class="sub">' + L("ছবি, নাম, বিবরণ, দাম, স্টক ও variant — সব এখান থেকে বসান।", "Photo, name, description, prices, stock and variants — set everything here.") + '</p>' +
            '<div class="prod-editor-form">' +
              field("pfImg", L("ছবির URL / পথ", "Photo URL / path"), p.img, "text", "https://… / assets/…", true) +
              '<div class="adm-field full"><label for="pfImgFile">' + L("অথবা ছবি আপলোড করুন", "Or upload a photo") + '</label>' +
                '<input id="pfImgFile" type="file" accept="image/*" />' +
                '<p class="profit-note pf-img-status" id="pfImgStatus" aria-live="polite">' +
                L("ছবি বেছে নিলেই auto-optimize হয়ে upload হবে — বড় version সর্বোচ্চ 1200px, card version 600px, WebP format-এ। URL ঘরে নিজে ঠিকানাও বসাতে পারবেন।",
                  "Choosing a photo auto-optimizes and uploads it — full version max 1200px, card version 600px, in WebP format. You can also type a URL above instead.") +
                '</p></div>' +
              field("pfNameBn", L("নাম (বাংলা)", "Name (Bangla)"), p.name_bn) +
              field("pfNameEn", L("নাম (English)", "Name (English)"), p.name_en) +
              area("pfDescBn", L("বিবরণ (বাংলা)", "Description (Bangla)"), p.desc_bn) +
              area("pfDescEn", L("বিবরণ (English)", "Description (English)"), p.desc_en) +
              '<div class="adm-field"><label for="pfCat">' + L("ক্যাটাগরি", "Category") + '</label><select id="pfCat">' +
                catKeys.map(function(k){ return '<option value="' + esc(k) + '"' + (p.cat === k ? " selected" : "") + '>' + esc(catLabel(k)) + '</option>'; }).join("") + '</select></div>' +
              field("pfBrand", L("ব্র্যান্ড", "Brand"), p.brand) +
              field("pfPrice", L("বিক্রয় মূল্য — Selling price (customer দেখবে) (৳)", "Selling price (customer দেখবে) (৳)"), p.price, "number") +
              field("pfOld", L("আগের দাম / Compare price (৳, ঐচ্ছিক)", "Compare price (৳, optional)"), p.old_price || "", "number") +
              '<div class="adm-field"><label for="pfCost">' + L("পাইকারি মূল্য / Wholesale cost (শুধু admin দেখবে) (৳)", "Wholesale cost / পাইকারি মূল্য (শুধু admin দেখবে) (৳)") +
                (admPreview ? ' <span class="cost-badge">DEMO</span>' : '') + '</label>' +
                '<input id="pfCost" type="number" min="0" step="any" value="' + esc(costVal) + '" placeholder="' + L("যেমন 180", "e.g. 180") + '" />' +
                '<p class="profit-note" id="pfProfitHint" style="margin:.35rem 0 0">' +
                (costVal !== "" && Number(p.price) > 0 ? L("প্রতি পিসে আনুমানিক লাভ: ", "Estimated profit per unit: ") + taka(Math.round(Number(p.price) - Number(costVal))) + " (" + bnDigits(((Number(p.price) - Number(costVal)) / Number(p.price) * 100).toFixed(1)) + "%)" : "") + '</p></div>' +
              field("pfStock", L("স্টক quantity", "Stock quantity"), p.stock, "number") +
              field("pfSku", "SKU", p.sku, "text", "VB-UNO-001") +
              field("pfBadge", L("ব্যাজ (যেমন Hot, New)", "Badge (e.g. Hot, New)"), p.badge) +
              field("pfSizes", L("সাইজ (কমা দিয়ে, যেমন S, M, L, XL)", "Sizes (comma separated, e.g. S, M, L, XL)"), p.sizes ? p.sizes.join(", ") : "", "text", "S, M, L, XL", true) +
              field("pfColours", L("রঙ (hex, কমা দিয়ে)", "Colours (hex, comma separated)"), p.colours ? p.colours.join(", ") : "", "text", "#333333, #C23B2E", true) +
            '</div>' +
            '<div class="prod-editor-checks">' +
              '<label><input type="checkbox" id="pfActive" ' + (p.active !== false ? "checked" : "") + ' /> ' + L("সক্রিয় (দোকানে দেখাবে)", "Active (shown in shop)") + '</label>' +
              '<label><input type="checkbox" id="pfFeatured" ' + (p.featured ? "checked" : "") + ' /> ' + L("ফিচার্ড", "Featured") + '</label>' +
              '<label><input type="checkbox" id="pfTrending" ' + (p.trending ? "checked" : "") + ' /> ' + L("ট্রেন্ডিং", "Trending") + '</label>' +
            '</div>' +
            '<p class="profit-note">' + L("পাইকারি মূল্য শুধু আপনার লাভের হিসাবের জন্য। এটি Supabase-এর admin-only product_costs টেবিলে সেভ হয় — দোকানে, কার্টে, WhatsApp মেসেজে বা ইনভয়েসে ক্রেতা কখনো দেখতে পায় না। খালি রাখলে আগের cost-ই থাকবে।",
              "Wholesale cost is only for your profit accounting. It is saved to the admin-only product_costs table in Supabase — customers never see it in the shop, cart, WhatsApp message or invoice. Leave it blank to keep the previous cost.") +
              (admCostsErr ? " " + L("cost পড়া যায়নি: ", "Could not read costs: ") + esc(admCostsErr) : "") + '</p>' +
            '<div class="prod-editor-savebar">' +
              '<button type="button" class="adm-btn" data-act="prod-save" ' + (admProdSaving ? "disabled" : "") + '>' +
                (admProdSaving ? L("সেভ হচ্ছে…", "Saving…") : (isNew ? L("পণ্য যোগ করুন", "Add product") : L("আপডেট করুন", "Update product"))) + '</button>' +
              '<button type="button" class="adm-btn ghost" data-act="prod-cancel">' + L("বাতিল করে তালিকায় ফিরুন", "Cancel and return to list") + '</button>' +
              '<span class="note">' + (admPreview
                ? L("Design Preview: Save চাপলেও কিছু সেভ হবে না।", "Design Preview: pressing Save will not save anything.")
                : L("Save সফল হলেই homepage card ও #product/<sku> sub-page আপডেট হবে।", "On a successful save, the homepage card and #product/<sku> sub-page update automatically.")) + '</span>' +
            '</div>' +
          '</section>' +
          '<aside class="prod-editor-card prod-editor-sticky">' +
            '<h3>' + L("Homepage card preview", "Homepage card preview") + '</h3>' +
            '<p class="sub">' + L("মেইন পেজে ছোট কার্ডটা ঠিক এমন দেখাবে — আলাদা করে কার্ড বানাতে হবে না।",
              "This is exactly how the small card will look on the homepage — no separate card to create.") + '</p>' +
            '<div id="admProdCardPreview">' + admProdCardPreviewHTML(p) + '</div>' +
          '</aside></div></div>';
        return h;
      }
      function vProducts(){
        var canManage = hasPerm("products.manage");
        if (!admCostsLoaded && !admCostsErr) loadAdmCosts();
        var showCost = canSeeCost();
        function costCells(p){
          if (!showCost) return "";
          var cv = admCosts[admSkuOf(p)];
          if (cv == null) return '<td><span class="cost-badge">' + L("cost বসানো নেই", "no cost entered") + '</span></td><td>—</td>';
          var unit = (Number(p.price) || 0) - cv;
          var mg = p.price > 0 ? unit / p.price * 100 : 0;
          return '<td>' + taka(Math.round(cv)) + '</td><td><strong>' + taka(Math.round(unit)) + '</strong> <span style="color:#8A97AC;font-size:.8rem">(' + bnDigits(mg.toFixed(1)) + '%)</span></td>';
        }
        if (canManage && admProdEdit != null){
          var isNew = admProdEdit === "new";
          var ep = isNew ? null : admProducts.filter(function(p){ return String(p.id) === String(admProdEdit); })[0];
          if (isNew || ep) return admProdEditorHTML(ep, isNew);
          admProdEdit = null;
        }
        var q = (document.getElementById("admGlobalSearch") ? document.getElementById("admGlobalSearch").value : "").toLowerCase();
        var list = admProducts.filter(function(p){ return !q || (p.name_en + " " + p.name_bn).toLowerCase().indexOf(q) > -1; });
        var h = admPageHead(L("পণ্য", "Products"), bnDigits(admProducts.length) + " " + L("টি পণ্য", "products"));
        if (canManage){
          h += '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;margin-top:1rem">' +
            '<p class="profit-note" style="margin:0">' + L("নতুন পণ্য যোগ বা এডিট করলে বড় sub-page editor খুলবে; কার্ড নিজে নিজে তৈরি হবে।",
              "Adding or editing a product opens the full sub-page editor; the card is created automatically.") + '</p>' +
            '<span style="display:inline-flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="adm-btn ghost" data-act="nav" data-view="deleted">' + L("মুছে ফেলা পণ্য", "Deleted products") + '</button>' +
            '<button type="button" class="adm-btn" data-act="prod-add">+ ' + L("নতুন পণ্য যোগ করুন", "Add product") + '</button></span></div>';
        }
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>' + L("পণ্য", "Product") + '</th><th>' + L("ক্যাটাগরি", "Category") + '</th><th>' + L("বিক্রয় মূল্য", "Selling price") + '</th>' + (showCost ? '<th>' + L("পাইকারি (শুধু admin)", "Wholesale (admin only)") + (admPreview ? ' <span class="cost-badge">DEMO</span>' : '') + '</th><th>' + L("লাভ/পিস", "Profit/unit") + '</th>' : '') + '<th>' + L("স্টক", "Stock") + '</th><th>' + L("সক্রিয়", "Active") + '</th>' + (canManage ? '<th>' + L("অ্যাকশন", "Action") + '</th>' : '') + '</tr></thead><tbody>' +
          (list.length ? list.map(function(p){
            return '<tr' + (p.stock <= 5 ? ' class="low-stock"' : '') + '><td><strong>' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</strong>' +
              (p.sku ? '<br><span style="color:#8A97AC;font-size:.78rem">SKU: ' + esc(p.sku) + '</span>' : '') +
              ((p.created_at || p.updated_at) ? '<br><span class="vb-meta">' +
                (p.created_at ? L("তৈরি ", "Created ") + esc(fmtDate(p.created_at)) : '') +
                (p.updated_at ? " · " + L("আপডেট ", "Updated ") + esc(fmtDate(p.updated_at)) : '') + '</span>' : '') + '</td><td>' + esc(catLabel(p.cat)) + '</td><td>' + taka(p.price) + (p.old_price ? ' <span style="text-decoration:line-through;color:#8A97AC">' + taka(p.old_price) + '</span>' : '') + '</td>' + costCells(p) + '<td>' + bnDigits(p.stock) + '</td><td>' + (p.active ? '<span class="pill Delivered">' + L("হ্যাঁ", "Yes") + '</span>' : '<span class="pill Cancelled">' + L("না", "No") + '</span>') + '</td>' +
              (canManage ? '<td style="white-space:nowrap"><button type="button" class="adm-btn ghost sm" data-act="prod-edit" data-id="' + esc(p.id) + '">' + L("এডিট", "Edit") + '</button> <button type="button" class="adm-btn ghost sm" data-act="prod-toggle" data-id="' + esc(p.id) + '">' + (p.active ? L("বন্ধ", "Disable") : L("চালু", "Enable")) + '</button> <button type="button" class="adm-btn red sm" data-act="prod-del" data-id="' + esc(p.id) + '">' + L("ডিলিট", "Delete") + '</button></td>' : '') + '</tr>';
          }).join("") : '<tr><td colspan="' + (showCost ? 8 : 6) + '"><div class="adm-empty">' + L("কোনো পণ্য পাওয়া যায়নি।", "No products found.") + '</div></td></tr>') + '</tbody></table></div></div>';
        return h;
      }
      function vInventory(){
        var h = admPageHead(L("ইনভেন্টরি", "Inventory"), L("স্টক ৫ বা তার কম হলে লাল চিহ্ন দেখাবে।", "Stock of 5 or less is highlighted."));
        h += '<div class="adm-card" style="margin-top:1rem"><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>' + L("পণ্য", "Product") + '</th><th>' + L("বর্তমান স্টক", "Current stock") + '</th><th>' + L("স্টক বদলান", "Adjust stock") + '</th></tr></thead><tbody>' +
          admProducts.map(function(p){
            return '<tr' + (p.stock <= 5 ? ' class="low-stock"' : '') + '><td><strong>' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</strong></td><td class="' + (p.stock <= 5 ? "stock-low" : "") + '">' + bnDigits(p.stock) + (p.stock <= 5 ? " — " + L("স্টক কম!", "Low stock!") : "") + '</td><td><span style="display:inline-flex;gap:.4rem;align-items:center"><input type="number" id="inv-' + p.id + '" value="' + p.stock + '" style="width:6rem;border:1px solid #CBD4E2;border-radius:7px;padding:.45rem .6rem;font-family:inherit" /><button type="button" class="adm-btn sm" data-act="inv-set" data-id="' + p.id + '">' + L("সেট", "Set") + '</button></span></td></tr>';
          }).join("") + '</tbody></table></div></div>';
        return h;
      }
      function vVariants(){
        var h = admPageHead(L("ভ্যারিয়েন্ট ও অ্যাট্রিবিউট", "Variants & Attributes"), L("প্রতিটি পণ্যের আসল রঙের অপশন — রঙ সেট না থাকলে দোকানে কোনো রঙের অপশন দেখায় না।", "Real colour options per product — with none set, the storefront shows no colour options.")) + admLocalNoteHTML(null);
        h += admProducts.map(function(p){
          var cols = p.colours && p.colours.length ? p.colours : [];
          return '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3 style="font-size:.95rem">' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</h3></div><div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">' +
            (cols.length ? cols.map(function(c){ return '<span title="' + esc(colourName(c)) + '" style="display:inline-flex;align-items:center;gap:.35rem;border:1px solid #E4E9F2;border-radius:999px;padding:.3rem .6rem;font-size:.8rem"><i style="width:1rem;height:1rem;border-radius:99px;background:' + c + ';display:inline-block;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)"></i>' + esc(colourName(c)) + '</span>'; }).join("") : '<span style="color:#8A97AC;font-size:.85rem">' + L("কোনো রঙ সেট করা নেই", "No colours set") + '</span>') +
            '<span style="display:inline-flex;gap:.4rem;align-items:center;margin-left:.4rem"><input type="color" id="vc-' + p.id + '" value="#333333" style="width:2.4rem;height:2.2rem;border:1px solid #CBD4E2;border-radius:7px;padding:.15rem;background:#fff" /><button type="button" class="adm-btn sm" data-act="var-add" data-id="' + p.id + '">' + L("রঙ যোগ", "Add colour") + '</button></span></div></div>';
        }).join("");
        return h;
      }
      function vBulk(){
        var h = admPageHead(L("বাল্ক আপলোড (CSV)", "Bulk Upload (CSV)"), L("CSV ফরম্যাট: name_en, name_bn, price, old_price, stock, category(home/games/decor) — প্রথম লাইনে হেডার থাকতে হবে।", "CSV format: name_en, name_bn, price, old_price, stock, category (home/games/decor) — first row must be the header."));
        h += admLocalNoteHTML(null) + '<div class="adm-card" style="margin-top:1rem"><div class="adm-field"><label>' + L("CSV ফাইল বেছে নিন", "Choose a CSV file") + '</label><input type="file" id="bulkFile" accept=".csv,text/csv" /></div>' +
          '<button type="button" class="adm-btn" data-act="bulk-import" style="margin-top:1rem">' + L("ইমপোর্ট করুন", "Import products") + '</button><p id="bulkResult" style="font-size:.9rem;line-height:1.7;color:#33415C"></p></div>';
        return h;
      }
      function orderRowHTML(o, withActions){
        var id = o.order_code || o.id || "";
        var st = normStatus(o);
        var opts = STATUS_STEPS.concat(["Cancelled", "Returned"]).map(function(x){ return '<option value="' + x + '"' + (x === st ? " selected" : "") + '>' + statusLabel(x) + '</option>'; }).join("");
        var stockNote = (st === "Cancelled" || st === "Returned")
          ? '<br><span style="color:#8A97AC;font-size:.76rem">' + L("স্টক ফেরত (auto)", "Stock released (auto)") + '</span>'
          : '<br><span style="color:#8A97AC;font-size:.76rem">' + L("স্টক রিজার্ভ (auto)", "Stock reserved (auto)") + '</span>';
        return '<tr><td><strong>' + esc(id) + '</strong></td><td>' + esc(orderCustName(o)) + '<br><span style="color:#8A97AC;font-size:.8rem">' + esc(orderCustPhone(o)) + '</span></td><td>' + esc(orderItemsText(o)) + '</td><td>' + taka(orderTotal(o)) + '</td><td><span class="pill ' + st + '">' + statusLabel(st) + '</span>' + stockNote + '</td><td>' + fmtDate(o.created_at || o.date) + '</td><td style="min-width:10rem">' + admEmailCell(o) + '</td>' +
          (withActions ? '<td style="min-width:11rem"><select data-adm-status="' + esc(id) + '" ' + (hasPerm("orders.manage") ? "" : "disabled") + ' style="border:1px solid #CBD4E2;border-radius:7px;padding:.4rem;font-family:inherit;font-size:.83rem">' + opts + '</select><div style="display:flex;gap:.35rem;margin-top:.4rem;flex-wrap:wrap"><button type="button" class="adm-btn ghost sm" data-act="ord-invoice" data-id="' + esc(id) + '">' + L("ইনভয়েস", "Invoice") + '</button><button type="button" class="adm-btn ghost sm" data-act="ord-invoice-pdf" data-id="' + esc(id) + '">' + L("ইনভয়েস PDF", "Invoice PDF") + '</button><button type="button" class="adm-btn ghost sm" data-act="ord-label" data-id="' + esc(id) + '">' + L("লেবেল", "Label") + '</button>' + (st === "Confirmed" && hasPerm("orders.manage") ? '<button type="button" class="adm-btn sm" data-act="ord-courier" data-id="' + esc(id) + '">' + s("send_courier") + '</button>' : '') + '</div></td>' : '') + '</tr>';
      }
      function vOrders(){
        var q = (document.getElementById("admGlobalSearch") ? document.getElementById("admGlobalSearch").value : adminQuery).toLowerCase();
        var list = adminOrders.filter(function(o){
          if (adminFilter !== "All" && normStatus(o) !== adminFilter) return false;
          if (q){ var hay = ((o.order_code || o.id || "") + " " + orderCustPhone(o) + " " + orderCustName(o)).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
          return true;
        });
        var statusOpts = ["All"].concat(STATUS_STEPS, ["Cancelled", "Returned"]).map(function(st){ return '<option value="' + st + '"' + (adminFilter === st ? " selected" : "") + '>' + (st === "All" ? s("all") : statusLabel(st)) + '</option>'; }).join("");
        var h = admPageHead(L("অর্ডার", "Orders"), bnDigits(adminOrders.length) + " " + L("টি অর্ডার", "orders"));
        h += '<div class="adm-auto-note" style="margin-top:1rem"><strong>' + L("স্বয়ংক্রিয় অর্ডার ম্যানেজমেন্ট", "Automated order management") + '</strong> — ' +
          L("অর্ডার এলেই সার্ভারে সেভ হয়, স্টক রিজার্ভ হয়, আর কাস্টমার ইমেইল দিলে কনফার্মেশন ইমেইল নিজে নিজে যায় (Resend, সার্ভার থেকে)। Cancel/Return হলে স্টক ফেরত আসে। স্ট্যাটাস বদলালেও কাস্টমারকে ইমেইল যায়; কোনো ইমেইল না গেলে পাশের বাটনে আবার পাঠানো যায়।",
            "Every order is saved on the server, stock is reserved, and a confirmation email is sent automatically when the customer gives an email (Resend, server-side). Cancel/Return releases the stock. Status changes email the customer too; if an email fails, resend it with the button beside the order.") +
          '<div class="adm-flow"><span>' + statusLabel("Pending") + '</span><i>→</i><span>' + statusLabel("Confirmed") + '</span><i>→</i><span>' + statusLabel("Packed") + '</span><i>→</i><span>' + statusLabel("Shipped") + '</span><i>→</i><span>' + statusLabel("Delivered") + '</span><i>·</i><span>' + statusLabel("Cancelled") + '</span></div></div>';
        h += '<div class="adm-card" style="margin-top:1rem"><div style="display:flex;gap:.7rem;flex-wrap:wrap;margin-bottom:.8rem"><select id="admOrdFilter" style="border:1px solid #CBD4E2;border-radius:8px;padding:.55rem .7rem;font-family:inherit">' + statusOpts + '</select></div>' +
          '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>#</th><th>' + L("কাস্টমার", "Customer") + '</th><th>' + L("পণ্য", "Product(s)") + '</th><th>' + L("পরিমাণ", "Amount") + '</th><th>' + L("অবস্থা", "Status") + '</th><th>' + L("তারিখ", "Date") + '</th><th>' + L("ইমেইল", "Email") + '</th><th>' + L("অ্যাকশন", "Action") + '</th></tr></thead><tbody>' +
          (list.length ? list.map(function(o){ return orderRowHTML(o, true); }).join("") : '<tr><td colspan="8"><div class="adm-empty">' + s("no_orders_admin") + '</div></td></tr>') + '</tbody></table></div></div>';
        return h;
      }
      function vRefunds(){
        var list = adminOrders.filter(function(o){ var st = normStatus(o); return st === "Returned" || st === "Cancelled"; });
        var h = admPageHead(L("রিফান্ড ও রিটার্ন", "Refunds & Returns"), bnDigits(list.length) + " " + L("টি ফেরত/বাতিল অর্ডার", "returned / cancelled orders"));
        h += '<div class="adm-card" style="margin-top:1rem"><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>#</th><th>' + L("কাস্টমার", "Customer") + '</th><th>' + L("পণ্য", "Product(s)") + '</th><th>' + L("পরিমাণ", "Amount") + '</th><th>' + L("অবস্থা", "Status") + '</th><th>' + L("তারিখ", "Date") + '</th><th>' + L("ইমেইল", "Email") + '</th><th>' + L("অ্যাকশন", "Action") + '</th></tr></thead><tbody>' +
          (list.length ? list.map(function(o){ return orderRowHTML(o, true); }).join("") : '<tr><td colspan="8"><div class="adm-empty">' + L("কোনো ফেরত বা বাতিল অর্ডার নেই।", "No returned or cancelled orders.") + '</div></td></tr>') + '</tbody></table></div></div>';
        return h;
      }
      function vCustomers(){
        var q = (document.getElementById("admGlobalSearch") ? document.getElementById("admGlobalSearch").value : "").toLowerCase();
        var custs = customersDerived().filter(function(c){ return !q || (c.name + " " + c.phone).toLowerCase().indexOf(q) > -1; });
        var h = admPageHead(L("কাস্টমার", "Customers"), L("অর্ডার থেকে স্বয়ংক্রিয়ভাবে তৈরি তালিকা।", "Derived automatically from orders.") + " " + bnDigits(custs.length) + " " + L("জন", "customers"));
        h += '<div class="adm-card" style="margin-top:1rem"><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>' + L("নাম", "Name") + '</th><th>' + L("মোবাইল", "Phone") + '</th><th>' + L("অর্ডার", "Orders") + '</th><th>' + L("মোট খরচ", "Total spent") + '</th><th>' + L("শেষ অর্ডার", "Last order") + '</th><th></th></tr></thead><tbody>' +
          (custs.length ? custs.map(function(c){ return '<tr><td><strong>' + esc(c.name) + '</strong></td><td>' + esc(c.phone) + '</td><td>' + bnDigits(c.count) + '</td><td>' + taka(c.spent) + '</td><td>' + fmtDate(c.last) + '</td><td><a class="adm-btn ghost sm" target="_blank" rel="noreferrer" href="' + waLink(c.phone) + '">WhatsApp</a></td></tr>'; }).join("") : '<tr><td colspan="6"><div class="adm-empty">' + L("এখনো কোনো কাস্টমার নেই।", "No customers yet.") + '</div></td></tr>') + '</tbody></table></div></div>';
        return h;
      }
      function vReports(){
        var del = adminOrders.filter(function(o){ return normStatus(o) === "Delivered"; });
        var ret = adminOrders.filter(function(o){ return normStatus(o) === "Returned"; });
        var can = adminOrders.filter(function(o){ return normStatus(o) === "Cancelled"; });
        var rev = del.reduce(function(sm, o){ return sm + orderTotal(o); }, 0);
        var todayStr = new Date().toDateString();
        var todays = adminOrders.filter(function(o){ var d = o.created_at || o.date; return d && new Date(d).toDateString() === todayStr; }).length;
        var h = admPageHead(L("রিপোর্ট", "Reports"), L("অর্ডারের আসল তথ্য থেকে তৈরি।", "Built from real order data."));
        h += '<div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(10rem,1fr))">' +
          kpiCard("#2A2623", KPI_ICONS.cart, s("kpi_today"), bnDigits(todays), "", "") +
          kpiCard("#C8401F", KPI_ICONS.undo || KPI_ICONS.cart, L("পেন্ডিং", "Pending"), bnDigits(pendingCount()), "", "") +
          kpiCard("#1E9E6A", KPI_ICONS.money, s("kpi_revenue"), taka(rev), "", "") +
          kpiCard("#0E9594", KPI_ICONS.box, s("kpi_delivered"), bnDigits(del.length), "", "") +
          kpiCard("#9D2464", KPI_ICONS.cart, L("ফেরত এসেছে", "Returned"), bnDigits(ret.length), "", "") +
          kpiCard("#66738C", KPI_ICONS.cart, L("বাতিল", "Cancelled"), bnDigits(can.length), "", "") + '</div>';
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3>' + L("গত ৩০ দিনের বিক্রি", "Sales — last 30 days") + '</h3>' + chartLegendHTML() + '</div>' + (adminOrders.length ? lineChartSVG(dailySeries(30)) : '<div class="adm-empty">' + L("এখনো তথ্য নেই।", "No data yet.") + '</div>') + '</div>';
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3>' + L("ডেলিভারি বনাম ফেরত", "Delivered vs Returned") + '</h3></div><p style="font-size:.95rem;line-height:1.8;color:#33415C">' + L("ডেলিভারি হয়েছে", "Delivered") + ': <strong>' + bnDigits(del.length) + '</strong> · ' + L("ফেরত এসেছে", "Returned") + ': <strong>' + bnDigits(ret.length) + '</strong> · ' + L("ফেরতের হার", "Return rate") + ': <strong>' + bnDigits(adminOrders.length ? Math.round(ret.length / Math.max(1, adminOrders.length) * 100) : 0) + '%</strong></p></div>';
        return h;
      }

      /* ---------- wholesale cost (admin only) + profit accounting ----------
         Cost lives ONLY in Supabase product_costs (admin-only RLS) and in
         this in-memory map while an admin is signed in. It is never put
         into public product data, cart, checkout, WhatsApp messages,
         invoices, SEO/JSON-LD, share text, or customer localStorage.
         This is purely for the shop's own accounting convenience. */
      var admCosts = {}, admCostsLoaded = false, admCostsLoading = false, admCostsErr = "";
      function canSeeCost(){ return hasPerm("products.view") || hasPerm("reports.view"); }
      function admSkuOf(p){
        if (!p) return "";
        if (p.sku) return String(p.sku);
        var live = PRODUCTS.filter(function(x){ return String(x.id) === String(p.id); })[0];
        return live && live.sku ? String(live.sku) : String(p.id);
      }
      function sbErrText(r){
        var d = r && r.data;
        return (d && (d.message || d.error_description || d.error || d.hint)) || ("HTTP " + ((r && r.status) || 0));
      }
      function loadAdmCosts(){
        if (admPreview){
          admCosts = {};
          admProducts.forEach(function(p){ admCosts[admSkuOf(p)] = Math.round((Number(p.price) || 0) * 0.6); });
          admCostsLoaded = true; admCostsErr = "";
          return;
        }
        if (!adminToken || !canSeeCost() || admCostsLoading) return;
        admCostsLoading = true;
        sbRest("GET", "product_costs?select=sku,product_id,cost_price&limit=500").then(function(r){
          admCostsLoading = false;
          if (r.ok && Array.isArray(r.data)){
            admCosts = {};
            r.data.forEach(function(row){ if (row.sku != null) admCosts[String(row.sku)] = Number(row.cost_price); });
            admCostsLoaded = true; admCostsErr = "";
          } else admCostsErr = sbErrText(r);
          if (adminIsOpen() && (admView === "products" || admView === "profit")) renderAdmView();
        }).catch(function(err){
          admCostsLoading = false;
          admCostsErr = String((err && err.message) || err || "network error");
          if (adminIsOpen() && (admView === "products" || admView === "profit")) renderAdmView();
        });
      }
      /* Upsert one product's wholesale cost into product_costs (by sku)
         with the admin JWT. Resolves {ok} or {ok:false, error} — the
         caller shows the real error, never a false success. */
      function saveAdmCost(sku, productId, cost){
        if (admPreview) return Promise.resolve({ ok: false, error: L("ডিজাইন প্রিভিউতে সেভ হয় না", "Nothing is saved in Design Preview") });
        if (!adminToken) return Promise.resolve({ ok: false, error: L("লগইন করা নেই", "Not logged in") });
        if (!hasPerm("products.manage")) return Promise.resolve({ ok: false, error: L("products.manage permission নেই", "No products.manage permission") });
        var body = { sku: String(sku), cost_price: cost, updated_at: new Date().toISOString() };
        if (productId && /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(productId))) body.product_id = String(productId);
        return sbRest("POST", "product_costs", body, { "Prefer": "resolution=merge-duplicates,return=representation" })
          .then(function(r){
            if (r.ok){ admCosts[String(sku)] = cost; admCostsLoaded = true; admCostsErr = ""; return { ok: true }; }
            return { ok: false, error: sbErrText(r) };
          })
          .catch(function(err){ return { ok: false, error: String((err && err.message) || err || "network error") }; });
      }

      /* ---------- Profit / লাভের হিসাব (reports.view) ---------- */
      var profitState = { range: "30", loading: false, loaded: false, err: "", costErr: "", orders: [], items: [], costs: {} };
      function profitDemoData(){
        var now = Date.now(), H = 3600000, D = 24 * H;
        function ord(id, status, ago, del){ return { id: id, status: status, created_at: new Date(now - ago).toISOString(), delivery_charge: del, subtotal: 0 }; }
        function it(orderId, sku, name, price, qty, cost){
          return { order_id: orderId, sku: sku, product_id: sku, name: name, unit_price: price, quantity: qty, cost_price: cost };
        }
        return {
          orders: [
            ord("demo-o1", "Delivered", 2 * H, 135),
            ord("demo-o2", "Confirmed", 1 * D, 135),
            ord("demo-o3", "Delivered", 5 * D, 135),
            ord("demo-o4", "Pending", 12 * D, 135),
            ord("demo-o5", "Cancelled", 3 * D, 135),
            ord("demo-o6", "Returned", 20 * D, 135)
          ],
          items: [
            it("demo-o1", "demo-uno", "UNO Card Game (demo)", 320, 3, 180),
            it("demo-o1", "demo-mop", "Magic Spin Mop Set (demo)", 1450, 1, 900),
            it("demo-o2", "demo-uno", "UNO Card Game (demo)", 320, 2, null),
            it("demo-o3", "demo-moon", "Moon Lamp Showpiece (demo)", 950, 2, 520),
            it("demo-o3", "demo-nocost", "LED Motion Sensor Light (demo)", 650, 1, null),
            it("demo-o4", "demo-mop", "Magic Spin Mop Set (demo)", 1450, 1, 900),
            it("demo-o5", "demo-uno", "UNO Card Game (demo)", 320, 5, 180),
            it("demo-o6", "demo-moon", "Moon Lamp Showpiece (demo)", 950, 1, 520)
          ],
          costs: { "demo-uno": 180, "demo-mop": 900, "demo-moon": 520 }
        };
      }
      function loadProfitData(force){
        if (admPreview){
          var d = profitDemoData();
          profitState.orders = d.orders; profitState.items = d.items; profitState.costs = d.costs;
          profitState.loaded = true; profitState.loading = false; profitState.err = ""; profitState.costErr = "";
          return;
        }
        if (!adminToken){
          profitState.err = L("লগইন করা নেই — লাভের হিসাব দেখতে admin হিসেবে লগইন করুন।", "Not logged in — log in as admin to see profit.");
          profitState.loaded = true;
          return;
        }
        if (profitState.loading || (profitState.loaded && !force)) return;
        profitState.loading = true; profitState.err = ""; profitState.costErr = "";
        Promise.all([
          sbRest("GET", "orders?select=id,order_code,status,subtotal,delivery_charge,total,created_at&order=created_at.desc&limit=1000"),
          sbRest("GET", "order_items?select=*&order=created_at.desc&limit=2000"),
          sbRest("GET", "product_costs?select=sku,product_id,cost_price&limit=500")
        ]).then(function(rs){
          profitState.loading = false;
          var ro = rs[0], ri = rs[1], rc = rs[2];
          if (!ro.ok || !Array.isArray(ro.data)) profitState.err = L("অর্ডার পড়া যায়নি: ", "Could not read orders: ") + sbErrText(ro);
          else profitState.orders = ro.data;
          if (!ri.ok || !Array.isArray(ri.data))
            profitState.err = (profitState.err ? profitState.err + " · " : "") + L("অর্ডারের পণ্য পড়া যায়নি: ", "Could not read order items: ") + sbErrText(ri);
          else profitState.items = ri.data;
          if (rc.ok && Array.isArray(rc.data)){
            profitState.costs = {}; admCosts = {};
            rc.data.forEach(function(row){
              if (row.sku != null){ profitState.costs[String(row.sku)] = Number(row.cost_price); admCosts[String(row.sku)] = Number(row.cost_price); }
              if (row.product_id != null) profitState.costs["pid:" + String(row.product_id)] = Number(row.cost_price);
            });
            admCostsLoaded = true; admCostsErr = "";
          } else profitState.costErr = sbErrText(rc);
          profitState.loaded = true;
          if (adminIsOpen() && admView === "profit") renderAdmView();
        }).catch(function(err){
          profitState.loading = false; profitState.loaded = true;
          profitState.err = L("সার্ভারে পৌঁছানো যায়নি: ", "Could not reach the server: ") + String((err && err.message) || err || "");
          if (adminIsOpen() && admView === "profit") renderAdmView();
        });
      }
      /* Counted statuses: Pending/Confirmed/Packed/Shipped/Delivered.
         Cancelled and Returned never count. Revenue is the product
         subtotal (unit_price × qty); delivery is tracked separately.
         Items with no known cost are excluded from profit. */
      function profitCompute(fromMs, toMs){
        var now = new Date(), from = null, to = null;
        if (arguments.length >= 2){ from = fromMs; to = toMs; }
        else if (profitState.range === "today") from = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        else if (profitState.range === "7") from = now.getTime() - 7 * 86400000;
        else if (profitState.range === "30") from = now.getTime() - 30 * 86400000;
        var counted = { Pending: 1, Confirmed: 1, Packed: 1, Shipped: 1, Delivered: 1 };
        var itemsByOrder = {};
        profitState.items.forEach(function(it){
          var k = String(it.order_id);
          if (!itemsByOrder[k]) itemsByOrder[k] = [];
          itemsByOrder[k].push(it);
        });
        var out = { orders: 0, revenue: 0, revenueKnown: 0, cogs: 0, delivery: 0, rows: {}, missing: [] };
        profitState.orders.forEach(function(o){
          if (!counted[normStatus(o)]) return;
          var t = new Date(o.created_at || o.date || 0).getTime();
          if (from !== null && !(t >= from)) return;
          if (to !== null && !(t <= to)) return;
          out.orders++;
          out.delivery += Number(o.delivery_charge != null ? o.delivery_charge : (o.delivery || 0)) || 0;
          var items = itemsByOrder[String(o.id)] || o.items || o.order_items || [];
          if (!items.length){
            var sub = Number(o.subtotal != null ? o.subtotal : 0) || 0;
            out.revenue += sub;
            if (sub > 0) out.missing.push({ name: (o.order_code || o.id || "") + " — " + L("পণ্যের তথ্য নেই", "no item data"), qty: 0, revenue: sub });
            return;
          }
          items.forEach(function(it){
            var qty = Number(it.quantity != null ? it.quantity : (it.qty != null ? it.qty : 1)) || 0;
            var price = Number(it.unit_price != null ? it.unit_price : (it.price != null ? it.price : 0)) || 0;
            var rev = price * qty;
            var sku = it.sku != null && it.sku !== "" ? String(it.sku) : "";
            var pid = it.product_id != null ? String(it.product_id) : "";
            var name = (lang === "bn" ? (it.name_bn || it.name || it.name_en) : (it.name_en || it.name || it.name_bn)) || sku || pid || "—";
            var key = sku || pid || name;
            if (!out.rows[key]) out.rows[key] = { name: name, sku: sku, qty: 0, revenue: 0, revenueKnown: 0, cost: 0, missingQty: 0, missingRevenue: 0 };
            var row = out.rows[key];
            row.qty += qty; row.revenue += rev; out.revenue += rev;
            /* order-time snapshot first, then current product_costs */
            var unitCost = null;
            if (it.cost_price != null && it.cost_price !== "") unitCost = Number(it.cost_price);
            else if (sku && profitState.costs[sku] != null) unitCost = Number(profitState.costs[sku]);
            else if (pid && profitState.costs["pid:" + pid] != null) unitCost = Number(profitState.costs["pid:" + pid]);
            else if (pid && profitState.costs[pid] != null) unitCost = Number(profitState.costs[pid]);
            if (unitCost != null && !isNaN(unitCost)){
              row.cost += unitCost * qty; row.revenueKnown += rev;
              out.cogs += unitCost * qty; out.revenueKnown += rev;
            } else { row.missingQty += qty; row.missingRevenue += rev; }
          });
        });
        out.rows = Object.keys(out.rows).map(function(k){ return out.rows[k]; })
          .sort(function(a, b){ return (b.revenueKnown - b.cost) - (a.revenueKnown - a.cost) || b.revenue - a.revenue; });
        out.rows.forEach(function(r){ if (r.missingQty > 0) out.missing.push({ name: r.name, qty: r.missingQty, revenue: r.missingRevenue }); });
        out.profit = out.revenueKnown - out.cogs;
        out.margin = out.revenueKnown > 0 ? out.profit / out.revenueKnown * 100 : 0;
        out.excludedRevenue = out.revenue - out.revenueKnown;
        return out;
      }
      function profitPeriodLabel(){
        var now = new Date();
        function d(x){ return fmtDate(x.toISOString()); }
        if (profitState.range === "today") return L("আজ", "Today") + " · " + d(now);
        if (profitState.range === "7") return L("গত ৭ দিন", "Last 7 days") + " · " + d(new Date(now.getTime() - 7 * 86400000)) + " — " + d(now);
        if (profitState.range === "30") return L("গত ৩০ দিন", "Last 30 days") + " · " + d(new Date(now.getTime() - 30 * 86400000)) + " — " + d(now);
        return L("সব সময়", "All time") + " · " + L("তৈরি", "Generated") + " " + d(now);
      }
      function profitReportHTML(){
        var c = profitCompute();
        var rows = c.rows.length ? c.rows.map(function(r){
          var has = r.revenueKnown > 0 || r.cost > 0;
          var prof = r.revenueKnown - r.cost;
          var mg = r.revenueKnown > 0 ? prof / r.revenueKnown * 100 : null;
          return '<tr><td><strong>' + esc(r.name) + '</strong>' +
            (r.sku ? '<span class="inv-variant">SKU: ' + esc(r.sku) + '</span>' : '') +
            (r.missingQty > 0 ? '<span class="inv-variant">' + L("cost বসানো নেই", "no cost entered") + '</span>' : '') +
            '</td><td class="num">' + bnDigits(r.qty) + '</td><td class="num">' + taka(Math.round(r.revenue)) +
            '</td><td class="num">' + (has ? taka(Math.round(r.cost)) : "—") +
            '</td><td class="num">' + (has ? "<strong>" + taka(Math.round(prof)) + "</strong>" : "—") +
            '</td><td class="num">' + (mg != null ? bnDigits(mg.toFixed(1)) + "%" : "—") + '</td></tr>';
        }).join("") : '<tr><td colspan="6">' + L("এই সময়ে কোনো বিক্রি নেই।", "No sales in this period.") + '</td></tr>';
        var missing = c.missing.length
          ? '<div class="pdf-warn"><strong>' + L("⚠ cost বসানো নেই — লাভের হিসাব অসম্পূর্ণ।", "⚠ Missing wholesale costs — profit is incomplete.") + '</strong><br>' +
            L("বাদ পড়া বিক্রি: ", "Excluded revenue: ") + '<strong>' + taka(Math.round(c.excludedRevenue)) + '</strong><br>' +
            c.missing.map(function(m){ return "• " + esc(m.name) + (m.qty ? " × " + bnDigits(m.qty) : "") + " — " + taka(Math.round(m.revenue)); }).join("<br>") + '</div>'
          : "";
        return '<div class="pdf-head"><div class="inv-brand"><img src="assets/img-1.png" alt="Viral Bazar logo" /><div>' +
            '<h1>' + L("লাভের হিসাব", "Profit Report") + '</h1><p>Viral Bazar · ' + esc(profitPeriodLabel()) +
            (admPreview ? '<br><strong>DEMO — ' + L("ডিজাইন প্রিভিউর নমুনা সংখ্যা", "Design Preview sample numbers") + '</strong>' : '') +
            '</p></div></div><div class="inv-meta"><strong>' + taka(Math.round(c.profit)) + '</strong><p>' +
            L("মোট লাভ (Gross profit)", "Gross profit") + '<br>' + L("তৈরি", "Generated") + ': ' + fmtDate(new Date().toISOString()) + '</p></div></div>' +
          '<div class="pdf-summary">' +
            '<div><span>' + L("বিক্রি (পণ্যের দাম)", "Revenue (products)") + '</span><strong>' + taka(Math.round(c.revenue)) + '</strong></div>' +
            '<div><span>' + L("পাইকারি খরচ (COGS)", "Cost of goods (COGS)") + '</span><strong>' + taka(Math.round(c.cogs)) + '</strong></div>' +
            '<div><span>' + L("মোট লাভ", "Gross profit") + '</span><strong>' + taka(Math.round(c.profit)) + '</strong></div>' +
            '<div><span>' + L("লাভের হার (Margin)", "Margin") + '</span><strong>' + bnDigits(c.margin.toFixed(1)) + '%</strong></div>' +
            '<div><span>' + L("অর্ডার সংখ্যা", "Orders") + '</span><strong>' + bnDigits(c.orders) + '</strong></div>' +
            '<div><span>' + L("ডেলিভারি চার্জ সংগ্রহ (আলাদা)", "Delivery collected (separate)") + '</span><strong>' + taka(Math.round(c.delivery)) + '</strong></div>' +
          '</div>' + missing +
          '<table><thead><tr><th>' + L("পণ্য", "Product") + '</th><th class="num">' + L("বিক্রি (পিস)", "Qty sold") +
          '</th><th class="num">' + L("বিক্রি (৳)", "Revenue") + '</th><th class="num">' + L("পাইকারি খরচ", "Cost") +
          '</th><th class="num">' + L("লাভ", "Profit") + '</th><th class="num">Margin</th></tr></thead><tbody>' + rows + '</tbody></table>' +
          '<p class="pdf-note">' + L("গণনায় ধরা হয়েছে Pending, Confirmed, Packed, Shipped ও Delivered অর্ডার। Cancelled ও Returned বাদ। ডেলিভারি চার্জ আলাদা দেখানো হয়েছে এবং পণ্যের লাভে ধরা হয়নি। খরচের হিসাব: অর্ডারের সময়ের cost snapshot থাকলে সেটাই, না থাকলে বর্তমান পাইকারি মূল্য।",
            "Counted: Pending, Confirmed, Packed, Shipped and Delivered orders. Cancelled and Returned are excluded. Delivery is shown separately and is not counted as product profit. Cost basis: order-time snapshot when present, otherwise current wholesale cost.") + '</p>';
      }
      function downloadProfitPDF(btn){
        if (!admPreview && !hasPerm("reports.view")){
          showToast(L("লাভের রিপোর্ট দেখার অনুমতি নেই", "No permission to view the profit report"));
          return Promise.resolve(false);
        }
        if (profitState.loading && !profitState.loaded){
          showToast(L("হিসাব লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন", "Accounting is still loading — try again shortly"));
          return Promise.resolve(false);
        }
        var d = new Date();
        var stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        return downloadHTMLAsPDF(profitReportHTML(), "viral-bazar-profit-" + stamp + ".pdf", btn);
      }
      function vProfit(){
        if (!profitState.loaded && !profitState.loading) loadProfitData(false);
        var ranges = [["today", "আজ", "Today"], ["7", "গত ৭ দিন", "Last 7 days"], ["30", "গত ৩০ দিন", "Last 30 days"], ["all", "সব সময়", "All time"]];
        var h = admPageHead(L("লাভের হিসাব", "Profit"),
          L("পাইকারি মূল্য শুধু admin-এর হিসাবের জন্য — ক্রেতারা কখনো দেখতে পায় না।", "Wholesale cost is for admin accounting only — customers never see it."));
        if (admPreview) h += '<div class="profit-warn"><strong>' + L("ডিজাইন প্রিভিউ — ডেমো সংখ্যা।", "Design preview — demo numbers.") + '</strong> ' +
          L("নিচের হিসাব নমুনা ডেটা দিয়ে তৈরি, আসল বিক্রি নয়। আসল হিসাব দেখতে লগইন করুন।", "The figures below use sample data, not real sales. Log in to see the real accounting.") + '</div>';
        h += '<div class="profit-range" role="group" aria-label="' + L("সময় বেছে নিন", "Choose period") + '">' +
          ranges.map(function(r){
            return '<button type="button" data-act="profit-range" data-r="' + r[0] + '" class="' + (profitState.range === r[0] ? "on" : "") + '" aria-pressed="' + (profitState.range === r[0]) + '">' + (lang === "bn" ? r[1] : r[2]) + '</button>';
          }).join("") +
          (admPreview ? "" : '<button type="button" data-act="profit-refresh">' + L("↻ রিফ্রেশ", "↻ Refresh") + '</button>') +
          '<button type="button" data-act="profit-pdf">' + L("লাভের হিসাব PDF ডাউনলোড", "Download profit PDF") + '</button></div>';
        h += '<p class="profit-note">' + L("গণনায় ধরা হয়েছে: Pending, Confirmed, Packed, Shipped ও Delivered অর্ডার। Cancelled ও Returned অর্ডার বাদ। ডেলিভারি চার্জ আলাদা দেখানো হয়েছে — পণ্যের লাভে ধরা হয়নি।",
          "Counted: Pending, Confirmed, Packed, Shipped and Delivered orders. Cancelled and Returned are excluded. Delivery charge is shown separately and is not counted as product profit.") + '</p>';
        if (profitState.loading && !profitState.loaded)
          return h + '<div class="adm-card" style="margin-top:1rem"><div class="adm-empty">' + L("হিসাব লোড হচ্ছে…", "Loading accounting…") + '</div></div>';
        if (profitState.err) h += '<div class="profit-warn"><strong>' + L("ডেটা পড়া যায়নি।", "Could not read the data.") + '</strong> ' + esc(profitState.err) + '</div>';
        if (profitState.costErr) h += '<div class="profit-warn"><strong>' + L("পাইকারি মূল্য পড়া যায়নি।", "Could not read wholesale costs.") + '</strong> ' + esc(profitState.costErr) +
          ' — ' + L("তাই লাভের হিসাব অসম্পূর্ণ হতে পারে।", "so the profit figures may be incomplete.") + '</div>';
        var c = profitCompute();
        h += '<div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));margin-top:1rem">' +
          kpiCard("#2A2623", KPI_ICONS.money, L("বিক্রি (পণ্যের দাম)", "Revenue (products)"), taka(Math.round(c.revenue)), bnDigits(c.orders) + " " + L("টি অর্ডার", "orders"), "") +
          kpiCard("#E8820C", KPI_ICONS.box, L("পাইকারি খরচ (COGS)", "Cost of goods"), taka(Math.round(c.cogs)), L("যেসব পণ্যের cost বসানো আছে", "items with a cost entered"), "") +
          kpiCard("#1E9E6A", KPI_ICONS.money, L("মোট লাভ (Gross profit)", "Gross profit"), taka(Math.round(c.profit)), L("বিক্রি − পাইকারি খরচ", "revenue − cost of goods"), "") +
          kpiCard("#8B7E74", KPI_ICONS.eye, L("লাভের হার (Margin)", "Margin"), bnDigits(c.margin.toFixed(1)) + "%", L("লাভ ÷ বিক্রি", "profit ÷ revenue"), "") +
          kpiCard("#0E9594", KPI_ICONS.cart, L("অর্ডার সংখ্যা", "Orders"), bnDigits(c.orders), L("Cancelled/Returned বাদে", "excluding Cancelled/Returned"), "") +
          kpiCard("#66738C", KPI_ICONS.box, L("ডেলিভারি চার্জ (আলাদা)", "Delivery collected (separate)"), taka(Math.round(c.delivery)), L("লাভে ধরা হয়নি", "not counted as profit"), "") +
          '</div>';
        if (c.missing.length){
          h += '<div class="profit-warn"><strong>' + L("⚠ cost বসানো নেই — ", "⚠ No cost entered — ") + '</strong>' +
            L("এই পণ্যগুলোর পাইকারি মূল্য বসানো হয়নি, তাই এগুলো লাভের হিসাব থেকে বাদ দেওয়া হয়েছে। সব পণ্যের cost বসানো না হওয়া পর্যন্ত লাভের হিসাব আনুমানিক। বাদ পড়া বিক্রি: ",
              "these products have no wholesale cost entered, so they are excluded from profit. Until every cost is entered, profit is an estimate. Excluded revenue: ") +
            '<strong>' + taka(Math.round(c.excludedRevenue)) + '</strong><br>' +
            c.missing.map(function(m){ return "• " + esc(m.name) + (m.qty ? " × " + bnDigits(m.qty) : "") + " — " + taka(Math.round(m.revenue)); }).join("<br>") +
            '<br>' + L("পণ্য এডিট করে “পাইকারি মূল্য” ঘরে cost বসালেই হিসাব সম্পূর্ণ হবে।", "Edit the product and enter its wholesale cost to complete the accounting.") + '</div>';
        }
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3>' + L("পণ্য অনুযায়ী লাভ", "Profit by product") +
          (admPreview ? ' <span class="cost-badge">DEMO</span>' : "") + '</h3></div>' +
          '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>' + L("পণ্য", "Product") + '</th><th>' + L("বিক্রি (পিস)", "Qty sold") +
          '</th><th>' + L("বিক্রি (৳)", "Revenue") + '</th><th>' + L("পাইকারি খরচ", "Cost") + '</th><th>' + L("লাভ", "Profit") +
          '</th><th>Margin</th></tr></thead><tbody>' +
          (c.rows.length ? c.rows.map(function(r){
            var has = r.revenueKnown > 0 || r.cost > 0;
            var prof = r.revenueKnown - r.cost;
            var mg = r.revenueKnown > 0 ? prof / r.revenueKnown * 100 : null;
            return '<tr><td><strong>' + esc(r.name) + '</strong>' +
              (r.sku ? '<br><span style="color:#8A97AC;font-size:.78rem">SKU: ' + esc(r.sku) + '</span>' : "") +
              (r.missingQty > 0 ? '<br><span class="cost-badge">' + L("cost বসানো নেই", "no cost entered") + '</span>' : "") + '</td>' +
              '<td>' + bnDigits(r.qty) + '</td><td>' + taka(Math.round(r.revenue)) + '</td>' +
              '<td>' + (has ? taka(Math.round(r.cost)) : "—") + '</td>' +
              '<td>' + (has ? "<strong>" + taka(Math.round(prof)) + "</strong>" : "—") + '</td>' +
              '<td>' + (mg != null ? bnDigits(mg.toFixed(1)) + "%" : "—") + '</td></tr>';
          }).join("") : '<tr><td colspan="6"><div class="adm-empty">' + L("এই সময়ে কোনো বিক্রি নেই।", "No sales in this period.") + '</div></td></tr>') +
          '</tbody></table></div>' +
          '<p class="profit-note">' + L("খরচের হিসাব: অর্ডারের সময়ের cost snapshot থাকলে সেটাই, না থাকলে পণ্যের বর্তমান পাইকারি মূল্য।",
            "Cost basis: the order-time cost snapshot when present, otherwise the product's current wholesale cost.") + '</p></div>';
        return h;
      }

