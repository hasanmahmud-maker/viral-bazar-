/* ============================================================
   Viral Bazar — 22-editorial-ui.js
   Wiring for the same-to-same reference storefront: slide-down
   search with live results, BN/EN labels for the reference
   chrome, comfort / travel-care-play grids (real products in
   the reference card), category-strip search, newsletter via
   WhatsApp, store-location button. All shop logic (cart,
   checkout, account, admin, reviews) stays in files 01-20.
   Plain classic script, loaded last.
   ============================================================ */
(function () {
  function $(id) { return document.getElementById(id); }
  function bn() { return document.documentElement.lang === "bn"; }
  function T(b, e) { return bn() ? b : e; }

  /* ---------- reference chrome labels (EN default, BN toggle) ---------- */
  var REF = {
    nav_home: ["ঘরোয়া আইটেম", "Household"],
    nav_games: ["গেমস", "Games"],
    nav_decor: ["শোপিস", "Showpieces"],
    nav_trending: ["ট্রেন্ডিং", "Trending"],
    nav_track: ["অর্ডার ট্র্যাক", "Track Order"],
    nav_orders: ["আমার অর্ডার", "My Orders"],
    ann_cod: ["সারা বাংলাদেশে ক্যাশ অন ডেলিভারি", "Cash on delivery all over Bangladesh"],
    ann_wa: ["WhatsApp-এ অর্ডার: 01325-252615", "Order on WhatsApp: 01325-252615"],
    ann_addr: ["১ নম্বর সিএনবি পোল, চৌমাথা, বরিশাল", "1 No. CNB Pole, Choumatha, Barishal"],
    search: ["সার্চ", "Search"],
    popular: ["জনপ্রিয় সার্চ", "Popular searches"],
    hero1_k1: ["ভাইরাল বাজার কালেকশন", "Viral Bazar Collection"],
    hero1_k2: ["বরিশাল · বাংলাদেশ", "Barishal · Bangladesh"],
    hero1_t: ["HOME<br/><span class=\"font-serif italic font-normal lowercase text-espresso tracking-normal\">&amp; comfort</span>",
              "HOME<br/><span class=\"font-serif italic font-normal lowercase text-espresso tracking-normal\">&amp; comfort</span>"],
    hero1_d: ["ঘরোয়া আইটেম, গেমস ও শোপিসের যত্নে বাছাই করা কালেকশন — প্রতিটি পণ্য যাচাই করে পাঠানো হয়, পণ্য হাতে পেয়ে টাকা দিন।",
              "Household items, games and showpieces, checked by hand before they ship — pay only when your order reaches your door."],
    hero1_b1: ["এখনই কিনুন", "Shop Now"],
    hero1_b2: ["WhatsApp-এ অর্ডার", "Order on WhatsApp"],
    hero2_k1: ["প্রতিদিনের এসেনশিয়াল", "Everyday Essentials"],
    hero2_k2: ["ক্লিনিং · কিচেন · কেয়ার", "Cleaning · Kitchen · Care"],
    hero2_t: ["SMART<br/><span class=\"font-serif italic font-normal lowercase text-espresso tracking-normal\">living</span>",
              "SMART<br/><span class=\"font-serif italic font-normal lowercase text-espresso tracking-normal\">living</span>"],
    hero2_d: ["ক্লিনিং কিট, কিচেন টুলস আর পার্সোনাল কেয়ার — ঘরের প্রতিদিনের কাজ সহজ করার জন্য বাছাই করা পণ্য, সারাদেশে ক্যাশ অন ডেলিভারি।",
              "Cleaning kits, kitchen tools and personal care picks that make daily home life easier, with cash on delivery nationwide."],
    hero2_b1: ["পণ্য দেখুন", "Explore Products"],
    hero3_k1: ["যত্নে বাছাই করা", "Checked With Care"],
    hero3_k2: ["৬৪ জেলায় ডেলিভারি", "All 64 Districts"],
    hero3_t: ["EVERYDAY<br/><span class=\"font-serif italic font-normal lowercase text-espresso tracking-normal\">essentials</span>",
              "EVERYDAY<br/><span class=\"font-serif italic font-normal lowercase text-espresso tracking-normal\">essentials</span>"],
    hero3_d: ["বরিশাল থেকে সারাদেশে ডেলিভারি। অর্ডার করে ট্র্যাক করুন, অথবা Messenger-এ মেসেজ করে সরাসরি কথা বলুন।",
              "Delivered from Barishal to every district. Track your order online, or message us on Messenger to talk directly."],
    hero3_b1: ["অর্ডার ট্র্যাক করুন", "Track My Order"],
    hero3_b2: ["Messenger-এ মেসেজ", "Message on Messenger"],
    cat_kicker: ["কিউরেটেড ডিপার্টমেন্ট", "Curated Departments"],
    cat_title: ["ক্যাটাগরি অনুযায়ী <span class=\"italic\">কিনুন</span>", "Shop by <span class=\"italic\">category</span>"],
    view_all: ["সব দেখুন &gt;", "View All &gt;"],
    trend_kicker: ["সবার পছন্দ", "Most Loved Picks"],
    trend_title: ["ট্রেন্ডিং <span class=\"italic\">এসেনশিয়াল</span>", "Trending <span class=\"italic\">essentials</span>"],
    trend_side: ["ক্যাশ অন ডেলিভারি · ৬৪ জেলা", "Cash on Delivery · 64 Districts"],
    every_kicker: ["স্মার্ট লিভিং", "Smart Living"],
    every_title: ["প্রতিদিনের <span class=\"italic\">এসেনশিয়াল</span>", "Everyday <span class=\"italic\">essentials</span>"],
    comfort_kicker: ["ইউটিলিটি ও কমফোর্ট", "Utility &amp; Comfort"],
    comfort_title: ["হোম কমফোর্ট <span class=\"italic\">&amp; টুলস</span>", "Home comfort <span class=\"italic\">&amp; tools</span>"],
    shop_all: ["সব কিনুন &gt;", "Shop All &gt;"],
    kids_kicker: ["ট্রাভেল ও কেয়ার", "Travel &amp; Care"],
    kids_title: ["ট্রাভেল, কেয়ার <span class=\"italic\">&amp; প্লে</span>", "Travel, care <span class=\"italic\">&amp; play</span>"],
    foot_cats: ["ক্যাটাগরি", "Shop Categories"],
    foot_care: ["কাস্টমার কেয়ার", "Customer Care"],
    foot_news: ["নিউজলেটার", "Newsletter"],
    foot_news_d: ["নতুন পণ্য ও অফার সবার আগে জানুন।", "Subscribe for new product drops &amp; offers."],
    join: ["যোগ দিন", "Join"],
    admin_panel: ["অ্যাডমিন প্যানেল", "Admin Panel"],
    dots_account: ["আমার অ্যাকাউন্ট", "My Account"],
    dots_orders: ["আমার অর্ডার", "My Orders"],
    dots_wishlist: ["উইশলিস্ট", "Wishlist"],
    dots_cart: ["কার্ট", "Cart"],
    dots_language: ["ভাষা", "Language"],
    dots_theme: ["লাইট / ডার্ক", "Light / Dark"],
    rights: ["সর্বস্বত্ব সংরক্ষিত", "All Rights Reserved"]
  };
  window.VB_REF_BASE = REF;
  window.vbPaintRefLabels = paintRefLabels;
  function paintRefLabels() {
    document.querySelectorAll("[data-ref]").forEach(function (el) {
      var key = el.getAttribute("data-ref");
      var pair = (window.VB_REF_OVR && window.VB_REF_OVR[key]) || REF[key];
      if (!pair) return;
      var html = bn() ? pair[0] : pair[1];
      if (el.innerHTML !== html) el.innerHTML = html;
    });
    document.querySelectorAll("[data-cap-bn]").forEach(function (el) {
      var cap = el.getAttribute(bn() ? "data-cap-bn" : "data-cap-en");
      if (el.innerHTML !== cap) el.innerHTML = cap;
    });
    var em = $("edNewsletterEmail");
    if (em) em.placeholder = T("আপনার ইমেইল ঠিকানা", "Your email address");
    var si = $("searchHero");
    if (si) si.placeholder = T("পণ্য খুঁজুন — যেমন নেবুলাইজার, ক্লিনিং কিট", "Search gadgets, tools, household essentials");
  }

  /* ---------- slide-down search (reference overlay) ---------- */
  function openSearchOverlay() {
    var o = $("searchOverlay"), b = $("searchBackdrop");
    if (o) o.classList.add("open");
    if (b) b.classList.remove("opacity-0", "pointer-events-none");
    var inp = $("searchHero");
    if (inp) setTimeout(function () { inp.focus(); }, 200);
  }
  function closeSearchOverlay() {
    var o = $("searchOverlay"), b = $("searchBackdrop");
    if (o) o.classList.remove("open");
    if (b) b.classList.add("opacity-0", "pointer-events-none");
  }
  window.openSearchOverlay = openSearchOverlay;
  window.closeSearchOverlay = closeSearchOverlay;
  document.querySelectorAll(".ref-search-open").forEach(function (btn) {
    btn.addEventListener("click", openSearchOverlay);
  });
  var closeBtn = $("edSearchClose");
  if (closeBtn) closeBtn.addEventListener("click", closeSearchOverlay);
  var backdrop = $("searchBackdrop");
  if (backdrop) backdrop.addEventListener("click", closeSearchOverlay);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSearchOverlay();
  });

  function paintSearchResults() {
    var inp = $("searchHero"), wrap = $("searchResultsWrap"),
        list = $("searchResults"), count = $("searchCount");
    if (!inp || !wrap || !list) return;
    var q = inp.value.trim();
    if (!q) { wrap.classList.add("hidden"); list.innerHTML = ""; return; }
    var pool = (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).filter(function (p) {
      var hay = ((p.name_en || "") + " " + (p.name_bn || "") + " " + (p.sku || "") + " " +
        (typeof catLabel === "function" ? catLabel(p.cat) : p.cat)).toLowerCase();
      return q.toLowerCase().split(/\s+/).every(function (tok) { return hay.indexOf(tok) > -1; });
    }).slice(0, 9);
    wrap.classList.remove("hidden");
    if (count) count.textContent = pool.length
      ? T(pool.length + "টি ফলাফল", "Showing " + pool.length + " result(s)")
      : T("“" + q + "” এর জন্য কোনো ফলাফল নেই", "No results for \"" + q + "\"");
    list.innerHTML = pool.map(function (p) {
      var img = typeof productCardImage === "function" ? productCardImage(p) : p.img;
      return '<button type="button" data-search-pick="' + esc(p.id) + '" class="flex items-center gap-3 p-2 bg-paper hover:bg-surface cursor-pointer transition-colors text-left">' +
        (img ? '<img src="' + esc(vbSafeUrl(img)) + '" alt="" class="w-12 h-12 object-cover shrink-0" />' : "") +
        '<span class="min-w-0"><span class="block text-xs font-medium truncate">' + esc(pname(p)) + "</span>" +
        '<span class="block text-xs font-semibold text-taupe">' + taka(p.price) + "</span></span></button>";
    }).join("");
  }
  var searchInput = $("searchHero");
  if (searchInput) {
    searchInput.addEventListener("input", paintSearchResults);
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        closeSearchOverlay();
        var sec = $("products");
        if (sec) sec.scrollIntoView({ behavior: "smooth" });
      }
    });
  }
  document.querySelectorAll("[data-ed-search]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      if (!searchInput) return;
      searchInput.value = chip.getAttribute("data-ed-search") || "";
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      searchInput.focus();
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var pick = e.target.closest("[data-search-pick]");
    if (pick) {
      closeSearchOverlay();
      if (typeof openQV === "function") openQV(pick.getAttribute("data-search-pick"));
      return;
    }
    var catSearch = e.target.closest("[data-ref-cat-search]");
    if (catSearch) {
      e.preventDefault();
      if (typeof setCat === "function") setCat("all");
      if (typeof setSearch === "function") setSearch(catSearch.getAttribute("data-ref-cat-search") || "");
      var sec = $("products");
      if (sec) sec.scrollIntoView({ behavior: "smooth" });
      return;
    }
    var navCat = e.target.closest("[data-ref-nav-cat]");
    if (navCat) {
      e.preventDefault();
      if (typeof setSearch === "function") setSearch("");
      if (typeof setCat === "function") setCat(navCat.getAttribute("data-ref-nav-cat"));
      var mm = $("mobileMenu"); if (mm) mm.classList.add("hidden");
      var sec2 = $("products");
      if (sec2) sec2.scrollIntoView({ behavior: "smooth" });
    }
  });

  /* ---------- comfort / travel-care-play grids (real products) ---------- */
  var COMFORT_SKUS = ["VB-HOTBAG-001", "VB-PLATE-001", "VB-APRON-001", "VB-HOLDER-001",
    "VB-HOLDER-002", "VB-WIPER-001", "VB-NOZZLE-001", "VB-SPRAY-001"];
  var KIDS_SKUS = ["VB-PEN-001", "VB-PILLOW-001", "VB-SOAP-001", "VB-NEB-001",
    "VB-MOUTH-001", "VB-OIL-001", "VB-NAIL-001", "VB-BATH-001"];
  function pickBySku(skus, fallbackStart) {
    var out = skus.map(function (sku) {
      return (typeof prodById === "function") ? prodById(sku) : null;
    }).filter(Boolean);
    if (out.length < 4 && typeof PRODUCTS !== "undefined") {
      out = PRODUCTS.slice(fallbackStart, fallbackStart + 8);
    }
    return out.slice(0, 8);
  }
  var extraSig = "";
  function paintExtraGrids() {
    if (typeof cardHTML !== "function" || typeof PRODUCTS === "undefined") return;
    var comfort = pickBySku(COMFORT_SKUS, 8);
    var kids = pickBySku(KIDS_SKUS, 15);
    var sig = document.documentElement.lang + "|" +
      comfort.concat(kids).map(function (p) {
        return p.id + ":" + p.price + ":" + (wishlist[p.id] ? 1 : 0);
      }).join(",");
    if (sig === extraSig) return;
    extraSig = sig;
    var cg = $("comfortToolsGrid"), kg = $("kidsTravelGrid");
    if (cg) cg.innerHTML = comfort.map(function (p) { return cardHTML(p, false, false); }).join("");
    if (kg) kg.innerHTML = kids.map(function (p) { return cardHTML(p, false, false); }).join("");
  }
  ["comfortToolsGrid", "kidsTravelGrid"].forEach(function (id) {
    var grid = $(id);
    if (!grid) return;
    grid.addEventListener("click", function (e) {
      if (!e.target.closest) return;
      var swb = e.target.closest("button[data-swatch]");
      if (swb) {
        swatchSel[swb.getAttribute("data-swatch")] = parseInt(swb.getAttribute("data-swatch-idx"), 10);
        extraSig = ""; paintExtraGrids();
        if (typeof renderProducts === "function") renderProducts();
        return;
      }
      var bnBtn = e.target.closest("button[data-buynow]");
      if (bnBtn && !bnBtn.disabled) { buyNow(bnBtn.getAttribute("data-buynow"), 1); return; }
      var w = e.target.closest("button[data-wish]");
      var a = e.target.closest("button[data-add]");
      var q = e.target.closest("[data-qv]");
      if (w) { toggleWish(w.getAttribute("data-wish")); extraSig = ""; paintExtraGrids(); }
      else if (a && !a.disabled) addToCart(a.getAttribute("data-add"));
      else if (q) openQV(q.getAttribute("data-qv"));
    });
  });

  document.querySelectorAll("[data-mm-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (typeof setLang === "function") setLang(btn.getAttribute("data-mm-lang"));
    });
  });

  /* ---------- store location ---------- */
  var locBtn = $("edLocBtn");
  if (locBtn) locBtn.addEventListener("click", function () {
    var addr = bn()
      ? ((typeof SETTINGS !== "undefined" && SETTINGS.shop_address_bn) || "১ নম্বর সিএনবি পোল, চৌমাথা, বরিশাল")
      : ((typeof SETTINGS !== "undefined" && SETTINGS.shop_address_en) || "1 No. CNB Pole, Choumatha, Barishal");
    if (typeof showToast === "function") showToast(addr);
  });

  /* ---------- newsletter via WhatsApp (no mailing-list backend) ---------- */
  var form = $("edNewsletter");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var em = $("edNewsletterEmail");
    var email = em ? em.value.trim() : "";
    if (!email) return;
    var num = (typeof SETTINGS !== "undefined" && SETTINGS.whatsapp) || "+8801325252615";
    var msg = bn()
      ? "আসসালামু আলাইকুম! আমি Viral Bazar-এর নিউজলেটারে যোগ দিতে চাই। আমার ইমেইল: " + email
      : "Hello! I want to join the Viral Bazar newsletter. My email: " + email;
    var url = (typeof waLink === "function")
      ? waLink(num, msg)
      : "https://wa.me/" + String(num).replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent(msg);
    window.open(vbSafeUrl(url), "_blank", "noopener,noreferrer");
    if (typeof showToast === "function") {
      showToast(T("WhatsApp-এ পাঠিয়ে সাবস্ক্রিপশন নিশ্চিত করুন",
                  "Send the WhatsApp message to confirm your subscription"));
    }
    form.reset();
  });

  /* ---------- admin entry: direct click, never hash-dependent ----------
     The Admin Panel / Admin Preview links used to rely on the
     hashchange router alone; in some phone webviews the hash
     navigation is swallowed (or a stale cached script mix leaves
     the router unregistered), so the tap did nothing. Open the
     panel straight from the click here — this file loads last and
     runs even if an earlier init step fails — and keep the hash
     route only as a deep-link fallback. */
  function callGlobal(name) {
    if (typeof window[name] === "function") { window[name](); return true; }
    return false;
  }
  function openAdminEntry(kind) {
    var mm = $("mobileMenu"); if (mm) mm.classList.add("hidden");
    var bg = $("vbBurger"); if (bg) bg.setAttribute("aria-expanded", "false");
    closeDotsMenu();
    if (kind === "preview") { if (callGlobal("openAdminPreview")) return; }
    else if (callGlobal("openAdmin")) return;
    /* Last resort if the admin scripts failed to load: at least
       reveal the panel shell instead of a dead tap. */
    var drawer = $("adminDrawer");
    if (drawer) {
      drawer.classList.add("show");
      drawer.removeAttribute("inert");
      drawer.setAttribute("aria-hidden", "false");
      callGlobal("renderAdmin");
    }
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var link = e.target.closest("[data-admin-open], a[href=\"#admin\"], a[href=\"#admin-preview\"]");
    if (!link) return;
    e.preventDefault();
    var kind = link.getAttribute("data-admin-open") ||
      (link.getAttribute("href") === "#admin-preview" ? "preview" : "panel");
    openAdminEntry(kind);
  });
  function adminHashFallback() {
    /* Hidden admin entry: only a manually typed #admin (or the old
       #admin-preview) hash opens the admin LOGIN screen. There are
       no visible admin links in the storefront. */
    var h = window.location.hash || "";
    if (h === "#admin" || h === "#admin-preview") openAdminEntry("panel");
  }
  window.addEventListener("hashchange", adminHashFallback);
  adminHashFallback();

  /* ---------- three-dot (⋮) overflow menu ---------- */
  var dotsBtn = $("vbDotsBtn"), dotsMenu = $("vbDotsMenu");
  function closeDotsMenu() {
    if (!dotsMenu || dotsMenu.hidden) return;
    dotsMenu.hidden = true;
    if (dotsBtn) dotsBtn.setAttribute("aria-expanded", "false");
  }
  function paintDotsLang() {
    if (!dotsMenu) return;
    dotsMenu.querySelectorAll("[data-dots-lang]").forEach(function (b) {
      b.classList.toggle("on", (b.getAttribute("data-dots-lang") === "bn") === bn());
    });
  }
  if (dotsBtn && dotsMenu) {
    dotsBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = dotsMenu.hidden;
      dotsMenu.hidden = !open;
      dotsBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) paintDotsLang();
    });
    dotsMenu.addEventListener("click", function (e) {
      if (!e.target.closest) return;
      var langBtn = e.target.closest("[data-dots-lang]");
      if (langBtn) {
        if (typeof setLang === "function") setLang(langBtn.getAttribute("data-dots-lang"));
        closeDotsMenu();
        return;
      }
      var item = e.target.closest("[data-dots]");
      if (!item) {
        /* Theme toggle is wired by its own document handler in
           13-visual-customizer.js; just close the menu. */
        if (e.target.closest("[data-theme-toggle]")) closeDotsMenu();
        return;
      }
      var key = item.getAttribute("data-dots");
      closeDotsMenu();
      if (key === "account") callGlobal("openAccount");
      else if (key === "orders") callGlobal("openOrders");
      else if (key === "track") callGlobal("openTrack");
      else if (key === "wishlist") callGlobal("openWish");
      else if (key === "cart") { if (callGlobal("openCart") && typeof showStep === "function") showStep(1); }
    });
    document.addEventListener("click", function (e) {
      if (!dotsMenu.hidden && !e.target.closest(".vb-dots-wrap")) closeDotsMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDotsMenu();
    });
  }

  /* ---------- keep reference chrome in sync ---------- */
  paintRefLabels();
  paintExtraGrids();
  if (window.MutationObserver) {
    new MutationObserver(function () {
      paintRefLabels();
      extraSig = "";
      paintExtraGrids();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    var mainGrid = $("grid");
    if (mainGrid) new MutationObserver(paintExtraGrids).observe(mainGrid, { childList: true });
  }
  setInterval(function () { paintRefLabels(); paintExtraGrids(); }, 4000);
})();
