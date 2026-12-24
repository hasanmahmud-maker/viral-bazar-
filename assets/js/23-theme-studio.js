/* ============================================================
   Viral Bazar — 23-theme-studio.js
   One Theme Customizer that matches the current storefront:
   hero slides (up to 10), colours & logo, homepage texts,
   sections, products and shop options. Overrides the older
   customizer screens from 13/14; draft, publish and auto-save
   keep using the same czState / vb_design object.
   ============================================================ */
(function () {
  function key(src) { /* short stable id for a photo, used for its captions */
    var h = 5381, s = String(src), step = Math.max(1, Math.floor(s.length / 2000));
    for (var i = 0; i < s.length; i += step) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return "p" + (h >>> 0).toString(36) + s.length.toString(36);
  }
  window.vbHeroCaptionKey = key;

  /* ---------- storefront: apply saved texts and captions ---------- */
  var baseApply = window.vbApplyDesignToStorefront, baseReset = window.vbResetDesignVars;
  function plain(html) {
    var t = document.createElement("textarea");
    t.innerHTML = String(html || "").replace(/<br\s*\/?>/g, " ").replace(/<span[^>]*>/g, "| ").replace(/<\/span>/g, "");
    return t.value.replace(/\s+/g, " ").trim();
  }
  function rich(value, tpl) { /* "first | italic part" -> same markup as the built-in heading */
    var open = (String(tpl).match(/<span[^>]*>/) || [""])[0], parts = String(value).split("|");
    if (!open || parts.length < 2) return esc(value);
    return esc(parts[0].trim()) + (/<br/.test(tpl) ? "<br/>" : " ") + open + esc(parts.slice(1).join("|").trim()) + "</span>";
  }
  function refBase(k) { return (window.VB_REF_BASE || {})[k]; }
  function applyRefs(cfg) {
    var saved = (cfg.texts && cfg.texts.ref) || {}, out = {};
    Object.keys(saved).forEach(function (k) {
      var base = refBase(k), v = saved[k] || {};
      if (!base || (!v.bn && !v.en)) return;
      out[k] = [v.bn ? rich(v.bn, base[0]) : base[0], v.en ? rich(v.en, base[1]) : base[1]];
    });
    window.VB_REF_OVR = out;
  }
  window.vbApplyDesignToStorefront = function (cfg) {
    applyRefs(cfg);
    SETTINGS.hero_captions = (cfg.design && cfg.design.hero_captions) || {};
    baseApply(cfg);
    if (window.vbHeroBuild) window.vbHeroBuild();
    if (window.vbPaintRefLabels) window.vbPaintRefLabels();
  };
  window.vbResetDesignVars = function () {
    window.VB_REF_OVR = {}; SETTINGS.hero_captions = {};
    baseReset();
    if (window.vbHeroBuild) window.vbHeroBuild();
    if (window.vbPaintRefLabels) window.vbPaintRefLabels();
  };

  /* ---------- admin: the customizer screens ---------- */
  var GROUPS = [
    ["উপরের মেনু", "Top menu", ["nav_home", "nav_games", "nav_decor", "nav_trending", "nav_track", "nav_orders"]],
    ["ক্যাটাগরি", "Categories", ["cat_kicker", "cat_title", "view_all"]],
    ["ট্রেন্ডিং", "Trending", ["trend_kicker", "trend_title", "trend_side"]],
    ["প্রতিদিনের পণ্য", "Everyday", ["every_kicker", "every_title"]],
    ["হোম কমফোর্ট", "Home comfort", ["comfort_kicker", "comfort_title", "shop_all"]],
    ["ট্রাভেল ও কেয়ার", "Travel & care", ["kids_kicker", "kids_title"]],
    ["ফুটার", "Footer", ["foot_cats", "foot_care", "foot_news", "foot_news_d", "join", "rights"]]
  ];
  function fold(title, sub, body, open) {
    return '<details class="ts-fold" data-fold="' + esc(title) + '"' + (open ? " open" : "") + '><summary><strong>' + esc(title) + '</strong>' +
      (sub ? '<span>' + esc(sub) + '</span>' : "") + '</summary><div class="ts-fold-body">' + body + '</div></details>';
  }
  function input(path, label, ph, area) {
    var v = czGet(path), id = "cz-" + path.replace(/\./g, "-");
    var attrs = ' id="' + id + '" data-cz="' + path + '" placeholder="' + esc(ph || "") + '"';
    return '<div class="adm-field"><label for="' + id + '">' + label + '</label>' + (area
      ? '<textarea rows="2"' + attrs + '>' + esc(v || "") + '</textarea>'
      : '<input type="text"' + attrs + ' value="' + esc(v || "") + '" />') + '</div>';
  }
  function heroTab() {
    var list = czEnsureHeroPhotos();
    var h = '<div class="adm-card cz-card"><h3>' + L("হিরো স্লাইড", "Hero slides") + ' <span class="ts-count">' + bnDigits(list.length) + '/' + bnDigits(10) + '</span></h3>' +
      '<p class="cz-sub">' + L("হোমপেজের বড় ছবি। সর্বোচ্চ ১০টা। চওড়া ছবি (১৮০০×১২০০) সবচেয়ে ভালো দেখায়। কোনো ছবি না দিলে আগের ৩টা ছবি থাকবে।",
        "The large homepage photos, up to 10. Wide photos (1800×1200) look best. With none added, the three built-in photos stay.") + '</p>';
    if (list.length < 10)
      h += '<label class="ts-drop"><input type="file" accept="image/*" multiple data-cz-hero-file="1" /><strong>+ ' + L("ছবি যোগ করুন", "Add photos") + '</strong>' +
        '<span>' + L("একসাথে কয়েকটা বেছে নিতে পারবেন", "You can pick several at once") + '</span></label>' +
        '<div class="cz-hero-urlrow"><input id="czHeroUrl" type="text" placeholder="' + L("অথবা ছবির লিংক https://…", "or an image link https://…") + '" />' +
        '<button type="button" class="adm-btn sm" data-act="cz-hero-add-url">' + L("যোগ করুন", "Add") + '</button></div>';
    h += '</div>';
    list.forEach(function (src, i) {
      var p = "design.hero_captions." + key(src) + ".";
      function arrow(act, dis, sym, label) {
        return '<button type="button" class="cz-icon-btn" data-act="' + act + '" data-i="' + i + '"' + (dis ? " disabled" : "") + ' aria-label="' + esc(label) + '">' + sym + '</button>';
      }
      h += '<div class="adm-card ts-slide"><div class="ts-slide-head"><img src="' + esc(vbSafeUrl(src)) + '" alt="" />' +
        '<strong>' + L("স্লাইড ", "Slide ") + bnDigits(i + 1) + '</strong><div class="ts-slide-acts">' +
        arrow("cz-hero-up", i === 0, "↑", L("আগে নিন", "Move earlier")) +
        arrow("cz-hero-down", i === list.length - 1, "↓", L("পরে নিন", "Move later")) +
        arrow("cz-hero-del", false, "×", L("ছবি সরান", "Remove photo")) + '</div></div>' +
        fold(L("এই স্লাইডের লেখা", "Text on this slide"), L("খালি রাখলে আগের লেখা থাকবে", "blank keeps the built-in text"),
          '<div class="adm-form-grid">' +
          input(p + "t_bn", L("শিরোনাম (বাংলা)", "Headline (Bangla)"), "ঘর | সাজান") +
          input(p + "t_en", L("শিরোনাম (English)", "Headline (English)"), "HOME | comfort") +
          input(p + "d_bn", L("বিবরণ (বাংলা)", "Description (Bangla)"), "", true) +
          input(p + "d_en", L("বিবরণ (English)", "Description (English)"), "", true) +
          input(p + "b_bn", L("বাটন (বাংলা)", "Button (Bangla)")) +
          input(p + "b_en", L("বাটন (English)", "Button (English)")) +
          '</div>') + '</div>';
    });
    return h;
  }
  function lookTab() {
    var d = czState.design;
    var h = '<div class="adm-card cz-card"><h3>' + L("রঙের থিম", "Colour theme") + '</h3><div class="cz-presets">' +
      VB_PRESETS.map(function (p, i) {
        var on = p.primary === d.primary && p.bg === d.bg && p.accent === d.accent;
        return '<button type="button" class="cz-preset' + (on ? " on" : "") + '" data-act="cz-preset" data-i="' + i + '"><span class="cz-swatches"><i style="background:' + p.primary + '"></i><i style="background:' + p.accent + '"></i><i style="background:' + p.bg + '"></i></span><span>' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</span></button>';
      }).join("") + '</div><div class="cz-color-row">' +
      czColorField("design.primary", L("বাটন ও হাইলাইট রঙ", "Button and highlight colour")) +
      czColorField("design.bg", L("ব্যাকগ্রাউন্ড রঙ", "Background colour")) +
      czColorField("design.text", L("লেখার রঙ", "Text colour")) + '</div></div>';
    var fonts = function (l) { return l.map(function (f) { return [f, f]; }); };
    h += '<div class="adm-card cz-card"><h3>' + L("ফন্ট", "Fonts") + '</h3><div class="adm-form-grid">' +
      czField("design.font_en", L("English শিরোনামের ফন্ট", "English heading font"), { type: "select", options: fonts(VB_FONT_EN) }) +
      czField("design.font_display_bn", L("বাংলা শিরোনামের ফন্ট", "Bangla heading font"), { type: "select", options: fonts(VB_FONT_BN_DISPLAY) }) +
      czField("design.font_ui_bn", L("বাংলা সাধারণ লেখার ফন্ট", "Bangla body font"), { type: "select", options: fonts(VB_FONT_BN_UI) }) + '</div></div>';
    h += '<div class="adm-card cz-card"><h3>' + L("লোগো ও ফ্যাভিকন", "Logo and favicon") + '</h3>' +
      '<img class="cz-img-prev ts-logo" id="czLogoPrev" src="' + esc(vbSafeUrl(d.logo || "assets/img-1.png")) + '" alt="Logo" />' +
      '<div class="adm-field"><label for="czLogoFile">' + L("লোগো আপলোড", "Upload logo") + '</label><input type="file" id="czLogoFile" accept="image/*" data-cz-file="design.logo" /></div>' +
      '<div class="adm-form-grid">' + czField("design.logo", L("অথবা লোগোর লিংক", "or logo link"), { ph: "https://…" }) +
      czField("design.favicon", L("ফ্যাভিকন (ইমোজি / লিংক)", "Favicon (emoji / link)"), {}) + '</div></div>';
    return h;
  }
  function textsTab() {
    var h = '<div class="adm-card cz-card"><h3>' + L("অ্যানাউন্সমেন্ট বার", "Announcement bar") + '</h3>' +
      czField("texts.show_announcement", L("সাইটের উপরে দেখান", "Show at the top of the site"), { type: "check" }) +
      '<div class="adm-form-grid">' + czPairFields("texts.announcement", L("লেখা (বাংলা)", "Text (Bangla)"), L("লেখা (English)", "Text (English)")) + '</div></div>';
    h += '<p class="cz-sub">' + L("যে অংশের লেখা বদলাবেন সেটা খুলুন। ঘর খালি রাখলে আগের লেখা থাকবে। শিরোনামে | চিহ্নের পরের অংশ বাঁকা (italic) হবে।",
      "Open the part you want to change. A blank box keeps the built-in text. In headings, the part after | is italic.") + '</p>';
    GROUPS.forEach(function (g) {
      var body = '<div class="adm-form-grid">' + g[2].filter(refBase).map(function (k) {
        var b = refBase(k);
        return input("texts.ref." + k + ".bn", esc(plain(b[1])) + " · বাংলা", plain(b[0])) + input("texts.ref." + k + ".en", esc(plain(b[1])) + " · English", plain(b[1]));
      }).join("") + '</div>';
      h += fold(L(g[0], g[1]), "", body);
    });
    h += fold(L("কেন Viral Bazar ও টিম", "Why us and team"), "", '<div class="adm-form-grid">' +
      czPairFields("texts.why", L("Why শিরোনাম (বাংলা)", "Why heading (Bangla)"), L("Why শিরোনাম (English)", "Why heading (English)")) +
      czPairFields("texts.team_kicker", L("টিম ছোট লেখা (বাংলা)", "Team kicker (Bangla)"), L("টিম ছোট লেখা (English)", "Team kicker (English)")) +
      czPairFields("texts.team_title", L("টিম শিরোনাম (বাংলা)", "Team title (Bangla)"), L("টিম শিরোনাম (English)", "Team title (English)")) + '</div>');
    return h;
  }
  var SEC_NAMES = { hero: 1, categories: 1, featured: 1, trust: 1, trending: 1, testimonials: 1 };
  function sectionsTab() {
    var rows = czState.sections.map(function (s, i) {
      if (!SEC_NAMES[s.id]) return "";
      var def = VB_SEC_DEFS.filter(function (x) { return x.id === s.id; })[0];
      return '<div class="cz-sec-row"><span class="cz-sec-name"><strong>' + esc(lang === "bn" ? def.bn : def.en) + '</strong></span>' +
        '<button type="button" class="cz-icon-btn cz-eye ts-eye' + (s.visible === false ? " off" : "") + '" data-act="cz-sec-eye" data-i="' + i + '">' + (s.visible === false ? L("লুকানো", "Hidden") : L("দেখাচ্ছে", "Shown")) + '</button></div>';
    }).join("");
    return '<div class="adm-card cz-card"><h3>' + L("হোমপেজের অংশ", "Homepage sections") + '</h3><p class="cz-sub">' + L("কোন অংশ দেখাবেন বা লুকাবেন।", "Choose which parts are shown.") + '</p>' + rows + '</div>';
  }

  window.czTabHTML = function () {
    if (czTab === "look") return lookTab();
    if (czTab === "texts") return textsTab();
    if (czTab === "sections") return sectionsTab();
    if (czTab === "products") return czProductsHTML();
    if (czTab === "shop") return czShopHTML();
    return heroTab();
  };
  window.czPreviewHTML = function () {
    if (!czState) return "";
    var d = czState.design, t = czState.texts, bn = lang === "bn";
    var pal = vbThemePalette(vbHexOk(d.primary) ? d.primary : "#1a1a1a", vbHexOk(d.bg) ? d.bg : "#faf8f5", vbHexOk(d.text) ? d.text : "#1a1a1a");
    var photos = czEnsureHeroPhotos(), first = photos[0] || "assets/hero-slide-1.jpg";
    var cap = (d.hero_captions || {})[key(first)] || {}, ref = (t.ref) || {};
    function rf(k) { var v = ref[k] || {}, b = refBase(k) || ["", ""]; return esc(((bn ? v.bn : v.en) || plain(bn ? b[0] : b[1])).replace("|", "")); }
    var title = (bn ? cap.t_bn : cap.t_en) || plain((refBase("hero1_t") || ["", ""])[bn ? 0 : 1]);
    var ann = t.announcement ? (bn ? t.announcement.bn : t.announcement.en) : "";
    var shown = {}; czState.sections.forEach(function (s) { shown[s.id] = s.visible !== false; });
    var cards = (czProducts || []).filter(function (p) { return p.active !== false; }).slice(0, 4).map(function (p) {
      return '<div><img src="' + esc(vbSafeUrl(p.img || "assets/img-1.png")) + '" alt="" /><span>' + esc(bn ? p.name_bn : p.name_en) + '</span><b>' + taka(p.price) + '</b><em style="background:' + pal.primary + ';color:' + pal.canvas + '">' + L("অর্ডার করুন", "Order now") + '</em></div>';
    }).join("");
    return '<div class="cz-phone ts-phone" style="background:' + pal.canvas + ';color:' + pal.ink + '">' +
      (t.show_announcement && ann ? '<div class="ts-ann">' + esc(ann) + '</div>' : "") +
      '<div class="ts-head"><span>☰</span><img src="' + esc(vbSafeUrl(d.logo || "assets/img-1.png")) + '" alt="" /><span>♡ 🛍</span></div>' +
      (shown.hero ? '<div class="ts-hero"><img src="' + esc(vbSafeUrl(first)) + '" alt="" /><div style="background:linear-gradient(transparent,' + pal.canvas + ' 45%)"><h4 style="font-family:\'' + esc(vbSafeFont(d.font_en)) + '\',\'' + esc(vbSafeFont(d.font_display_bn)) + '\',serif">' + esc(title.replace("|", "")) + '</h4><em style="background:' + pal.primary + ';color:' + pal.canvas + '">' + esc((bn ? cap.b_bn : cap.b_en) || plain((refBase("hero1_b1") || ["", ""])[bn ? 0 : 1])) + '</em></div></div>' +
        (photos.length > 1 ? '<div class="ts-bars">' + photos.map(function (x, i) { return '<i style="background:' + pal.ink + ';opacity:' + (i ? .2 : 1) + '"></i>'; }).join("") + '</div>' : "") : "") +
      (shown.categories ? '<h5>' + rf("cat_title") + '</h5><div class="ts-pills">' + (czCats || []).map(function (c) { return '<span>' + esc(bn ? c.name_bn : c.name_en) + '</span>'; }).join("") + '</div>' : "") +
      (shown.featured ? '<h5>' + rf("trend_title") + '</h5><div class="ts-grid">' + cards + '</div>' : "") + '</div>';
  };
  window.vCustomizer = function () {
    czInit(false);
    var tabs = [["hero", L("হিরো ছবি", "Hero photos")], ["look", L("রঙ ও লোগো", "Colours & logo")], ["texts", L("লেখা", "Texts")],
      ["sections", L("সেকশন", "Sections")], ["products", L("পণ্য", "Products")], ["shop", L("শপ", "Shop")]];
    if (!tabs.some(function (t) { return t[0] === czTab; })) czTab = "hero";
    var h = admPageHead(L("থিম কাস্টমাইজার", "Theme Customizer"), L("বদল করুন, প্রিভিউ দেখুন, তারপর Publish চাপুন।", "Change, preview, then press Publish."));
    h += '<div class="cz-bar ts-bar"><div class="cz-bar-in"><div class="cz-status" id="czStatus"></div>' + vbAutoStatusHTML("design") +
      '<div class="ts-actions"><button type="button" class="adm-btn ghost sm ts-preview-toggle" data-studio="preview">' + L("প্রিভিউ", "Preview") + '</button>' +
      '<button type="button" class="adm-btn ghost sm" data-act="cz-reset">' + L("রিসেট", "Reset") + '</button>' +
      '<button type="button" class="adm-btn sm" data-act="cz-draft">' + L("ড্রাফ্ট সেভ", "Save draft") + '</button>' +
      '<button type="button" class="adm-btn red sm" data-act="cz-publish">' + L("Publish", "Publish") + '</button></div></div></div>' + vbRestoreBannerHTML("design");
    h += '<div class="cz-tabs ts-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" role="tab" data-act="cz-tab" data-tab="' + t[0] + '" class="' + (czTab === t[0] ? "on" : "") + '">' + t[1] + '</button>';
    }).join("") + '</div>';
    h += '<div class="cz-wrap ts-wrap"><div class="cz-main">' + czTabHTML() + '</div><div class="cz-preview">' +
      '<button type="button" class="adm-btn sm ts-close" data-studio="preview">' + L("প্রিভিউ বন্ধ করুন", "Close preview") + '</button>' +
      '<div id="czPreview">' + czPreviewHTML() + '</div></div></div>';
    setTimeout(czPaintStatus, 0);
    return h;
  };
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest('[data-studio="preview"]')) return;
    var w = document.querySelector(".ts-wrap");
    if (w) w.classList.toggle("show-preview");
  });

  /* Phone tables stack into cards: give every cell its column name. */
  var drawer = document.getElementById("adminDrawer");
  function labelCells() {
    drawer.querySelectorAll(".adm-table").forEach(function (table) {
      var heads = Array.prototype.map.call(table.querySelectorAll("thead th"), function (th) { return th.textContent.trim(); });
      table.querySelectorAll("tbody tr").forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) {
          if (i && heads[i] && td.colSpan === 1 && !td.hasAttribute("data-label")) td.setAttribute("data-label", heads[i]);
        });
      });
    });
  }
  if (drawer) new MutationObserver(labelCells).observe(drawer, { childList: true, subtree: true });
})();
