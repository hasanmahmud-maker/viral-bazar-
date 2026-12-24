/* ============================================================
   Viral Bazar — 14-theme-customization.js
   Theme Customization: homepage-like visual editor, API & AI connection.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ============================================================
         THEME CUSTOMIZATION — homepage-like visual editor
         ------------------------------------------------------------
         Same czState / vb_design object as the Visual Customizer:
         whichever page Hasan edits, the other shows the same draft.
         Save Draft / Publish reuse czSaveDraft() / czPublish(), so
         publishing writes site_content.vb_design (+ products,
         categories, shop_settings) exactly as before. Design
         Preview edits only this preview; nothing is saved.
         ============================================================ */
      var tcEdit = "";           /* editor key currently open */
      var tcLang = "";           /* preview language: "" = admin language */
      function tcPreviewLang(){ return tcLang === "bn" || tcLang === "en" ? tcLang : lang; }
      function tcTx(v){
        if (!v || typeof v !== "object") return esc(v == null ? "" : v);
        var bn = tcPreviewLang() === "bn";
        return esc(bn ? (v.bn || v.en || "") : (v.en || v.bn || ""));
      }
      function tcName(o){ return esc(tcPreviewLang() === "bn" ? (o.name_bn || o.name_en || "") : (o.name_en || o.name_bn || "")); }
      function tcPencil(key, label, inline){
        return '<button type="button" class="tc-pencil' + (inline ? " inline" : "") + '" data-act="tc-edit" data-key="' + esc(key) + '" aria-label="' + esc(L("এডিট করুন: ", "Edit: ") + label) + '" title="' + esc(L("এডিট করুন: ", "Edit: ") + label) + '">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>';
      }
      function tcMoney(n){
        var sym = (czState && czState.shop && czState.shop.currency) || "৳";
        var v = Number(n) || 0;
        return esc(sym) + (tcPreviewLang() === "bn" ? bnDigits(v.toLocaleString("en-IN")) : v.toLocaleString("en-IN"));
      }
      function tcProductCard(p){
        return '<article class="tc-card tc-ed">' + tcPencil("product:" + p.id, L("পণ্য", "Product") + " — " + (tcPreviewLang() === "bn" ? (p.name_bn || p.name_en) : (p.name_en || p.name_bn))) +
          (p.img ? '<img src="' + esc(vbSafeUrl(p.img)) + '" alt="' + tcName(p) + '" loading="lazy" />' : '<img alt="" />') +
          '<div class="tc-card-body"><span class="tc-cat-lab">' + esc(tcCatName(p.cat)) + '</span>' +
          '<strong>' + tcName(p) + '</strong>' +
          '<div class="tc-price">' + tcMoney(p.price) + (p.old_price && p.old_price > p.price ? '<s>' + tcMoney(p.old_price) + '</s>' : "") + '</div></div></article>';
      }
      function tcCatName(slug){
        var c = (czCats || []).filter(function(x){ return x.slug === slug; })[0];
        if (!c) return slug || "";
        return tcPreviewLang() === "bn" ? (c.name_bn || c.name_en || slug) : (c.name_en || c.name_bn || slug);
      }
      function tcSecHead(kickerPair, titlePair, editKey, label, viewAll){
        var t = czState.texts;
        return '<div class="tc-sec-head tc-ed">' + tcPencil(editKey, label) + '<div>' +
          (kickerPair ? '<p class="tc-kicker">' + tcTx(kickerPair) + '</p>' : "") +
          '<h3>' + tcTx(titlePair) + '</h3></div>' +
          (viewAll ? '<span class="tc-viewall">' + tcTx(t.view_all) + '</span>' : "") + '</div>';
      }
      function tcHomeHTML(){
        if (!czState) return "";
        var d = czState.design, t = czState.texts, sh = czState.shop;
        var bn = tcPreviewLang() === "bn";
        var pal = vbThemePalette(vbHexOk(d.primary) ? d.primary : "#1a1a1a",
          vbHexOk(d.bg) ? d.bg : "#faf8f5", vbHexOk(d.text) ? d.text : "#1a1a1a");
        var radius = Math.max(0, Math.min(28, Number(d.radius) || 0));
        var fontDisp = '"' + vbSafeFont(d.font_display_bn) + '","' + vbSafeFont(d.font_en) + '",sans-serif';
        var fontBody = bn ? '"' + vbSafeFont(d.font_ui_bn) + '","' + vbSafeFont(d.font_en) + '",sans-serif'
                          : '"' + vbSafeFont(d.font_en) + '","' + vbSafeFont(d.font_ui_bn) + '",sans-serif';
        var style = '--tc-bg:' + pal.canvas + ';--tc-surface:' + pal.surface + ';--tc-soft:' + pal.soft +
          ';--tc-ink:' + pal.ink + ';--tc-muted:' + pal.muted + ';--tc-line:' + pal.line +
          ';--tc-primary:' + pal.primary + ';--tc-primary-soft:' + pal.primarySoft +
          ';--tc-radius:' + radius + 'px;--tc-font:' + fontBody + ';--tc-font-display:' + fontDisp;
        var active = (czProducts || []).filter(function(p){ return p.active !== false; });
        var feat = active.filter(function(p){ return p.featured; });
        if (!feat.length) feat = active.slice(0, 4);
        var trend = active.filter(function(p){ return p.trending; });
        if (!trend.length) trend = active.filter(function(p){ return feat.indexOf(p) < 0; }).slice(0, 4);
        var logoSrc = d.logo || "assets/img-1.png";
        var siteName = tcTx(sh.site_name) || "Viral Bazar";
        var creditParts = vbCreditParts(sh.credits, tcPreviewLang());
        var deliveryNote = scrubDeliveryNoteText(bn ? ((sh.delivery_note && (sh.delivery_note.bn || sh.delivery_note.en)) || "")
                                     : ((sh.delivery_note && (sh.delivery_note.en || sh.delivery_note.bn)) || ""), bn);

        var heroHTML = '<section class="tc-sec tc-hero">' +
          '<div class="tc-ed"><div class="tc-search"><span>' + tcTx(t.search_ph) + '</span><b>' + tcTx(t.search_btn) + '</b></div>' +
          '<div class="tc-chips"><span class="on">' + tcTx(t.chip_all) + '</span><span>' + tcTx(t.chip_home) + '</span><span>' + tcTx(t.chip_games) + '</span><span>' + tcTx(t.chip_decor) + '</span><span>' + tcTx(t.chip_deals) + '</span></div>' +
          tcPencil("search_chips", L("সার্চ ও ক্যাটাগরি চিপ", "Search & category chips")) + '</div>' +
          '<figure class="tc-hero-photo tc-ed" style="margin-left:0;margin-right:0"><img src="' + esc(vbSafeUrl(vbHeroPhotoList(d)[0] || "assets/img-2.jpg")) + '" alt="' + esc(L("হিরো ফটো", "Hero photo")) + '" />' +
          tcPencil("hero_photo", L("হিরো ফটো", "Hero photo")) + '</figure>' +
          '<div class="tc-ed" style="display:inline-block"><img class="tc-mascot" src="' + esc(vbSafeUrl(logoSrc)) + '" alt="' + esc(L("লোগো", "Logo")) + '" />' +
          tcPencil("logo", L("লোগো", "Logo")) + '</div>' +
          '<p class="tc-tagline tc-ed">' + tcTx(t.tagline) + tcPencil("tagline", L("ট্যাগলাইন / সাবটাইটেল", "Tagline / subtitle"), true) + '</p>' +
          '<h2 class="tc-ed">' + tcTx(t.hero_title) + tcPencil("hero_title", L("হিরো শিরোনাম", "Hero headline")) + '</h2>' +
          '<p class="tc-hero-sub tc-ed">' + tcTx(t.hero_subtitle) + tcPencil("hero_subtitle", L("হিরো উপ-শিরোনাম", "Hero subtitle")) + '</p>' +
          (t.hero_offer && (t.hero_offer.bn || t.hero_offer.en)
            ? '<span class="tc-offer tc-ed">' + tcTx(t.hero_offer) + tcPencil("hero_offer", L("অফার লাইন", "Offer line"), true) + '</span>' : "") +
          '<div class="tc-cta tc-ed"><span class="tc-btn">' + tcTx(t.hero_cta) + '</span><span class="tc-btn ghost">' + tcTx(t.wa_order) + '</span>' +
          tcPencil("hero_cta", L("হিরো বাটন", "Hero buttons")) + '</div>' +
          '<div class="tc-meta tc-ed"><div><b>' + (bn ? bnDigits(64) : "64") + '</b><span>' + tcTx(t.meta_districts) + '</span></div>' +
          '<div><b>' + (bn ? bnDigits(active.length) : active.length) + '+</b><span>' + tcTx(t.meta_products) + '</span></div>' +
          '<div><b>COD</b><span>' + tcTx(t.meta_cod) + '</span></div>' +
          tcPencil("hero_meta", L("হিরো তথ্য (জেলা/পণ্য/COD)", "Hero stats")) + '</div>' +
          '<p class="tc-hero-sub tc-ed" style="font-size:.9rem">' + tcTx(t.hero_note) + tcPencil("hero_note", L("হিরো নোট", "Hero note"), true) + '</p>' +
          '</section>';

        var promoHTML = '<section class="tc-sec" style="padding-top:0"><div class="tc-promos">' +
          '<div class="tc-promo tc-ed"><strong>' + tcTx(t.discount_label && (t.discount_label.bn || t.discount_label.en) ? t.discount_label : t.promo1_t) + '</strong><span>' + tcTx(t.promo1_d) + '</span>' +
          tcPencil("promo_cards", L("অফার কার্ড ১", "Promo card 1")) + '</div>' +
          '<div class="tc-promo p2 tc-ed"><strong>' + tcTx(t.promo2_t) + '</strong><span>' + tcTx(t.promo2_d) + '</span>' +
          tcPencil("promo_cards", L("অফার কার্ড ২", "Promo card 2")) + '</div></div></section>';

        var deptHTML = (czCats || []).filter(function(c){ return c.active !== false; }).map(function(c){
          var items = active.filter(function(p){ return p.cat === c.slug; }).slice(0, 4);
          if (!items.length) return "";
          return '<section class="tc-sec" style="padding-top:.4rem;padding-bottom:.4rem">' +
            '<div class="tc-sec-head tc-ed"><h3>' + esc(tcCatName(c.slug)) + '</h3>' +
            tcPencil("category:" + c.slug, L("ক্যাটাগরি", "Category") + " — " + tcCatName(c.slug)) + '</div>' +
            '<div class="tc-grid">' + items.map(tcProductCard).join("") + '</div></section>';
        }).join("") +
          (function(){
            var deals = active.filter(function(p){ return p.old_price && p.old_price > p.price; }).slice(0, 4);
            if (!deals.length) return "";
            return '<section class="tc-sec" style="padding-top:.4rem;padding-bottom:.4rem">' +
              '<div class="tc-sec-head tc-ed"><h3>' + tcTx(t.dept_deals) + '</h3>' +
              tcPencil("dept_deals", L("অফার সারির শিরোনাম", "Offers row title")) + '</div>' +
              '<div class="tc-grid">' + deals.map(tcProductCard).join("") + '</div></section>';
          })();

        var catsHTML = '<section class="tc-sec">' + tcSecHead(t.cat_kicker, t.cat_title, "categories_head", L("ক্যাটাগরি শিরোনাম", "Categories heading"), true) +
          '<div class="tc-grid cats">' + (czCats || []).filter(function(c){ return c.active !== false; }).map(function(c){
            var count = active.filter(function(p){ return p.cat === c.slug; }).length;
            return '<div class="tc-card tc-cat-card tc-ed">' + tcPencil("category:" + c.slug, L("ক্যাটাগরি", "Category") + " — " + tcCatName(c.slug)) +
              (c.img ? '<img src="' + esc(vbSafeUrl(c.img)) + '" alt="' + esc(tcCatName(c.slug)) + '" loading="lazy" />' : '<img alt="" />') +
              '<div><strong>' + esc(tcCatName(c.slug)) + '</strong><span class="tc-cat-lab">' +
              (bn ? bnDigits(count) : count) + ' ' + tcTx(t.items_count) + '</span><br /><span style="color:var(--tc-primary);font-weight:700;font-size:.88rem">' + tcTx(t.shop_cat) + '</span></div></div>';
          }).join("") + '</div></section>';

        var featHTML = '<section class="tc-sec">' + tcSecHead(t.feat_kicker, t.feat_title, "featured_head", L("ফিচার্ড শিরোনাম", "Featured heading"), true) +
          '<div class="tc-grid">' + feat.slice(0, 4).map(tcProductCard).join("") + '</div></section>';

        var trustHTML = '<div class="tc-trust tc-ed">' + tcPencil("trust", L("ট্রাস্ট স্ট্রিপ", "Trust strip")) +
          [1, 2, 3, 4].map(function(i){
            return '<div><strong>' + tcTx(t["svc" + i + "_t"]) + '</strong><span>' + tcTx(t["svc" + i + "_d"]) + '</span></div>';
          }).join("") + '</div>';

        var trendHTML = '<section class="tc-sec">' + tcSecHead(null, t.trending_title, "trending_head", L("ট্রেন্ডিং শিরোনাম", "Trending heading"), true) +
          '<div class="tc-grid">' + trend.slice(0, 4).map(tcProductCard).join("") + '</div></section>';

        var bannerHTML = '<div class="tc-banner tc-ed">' + tcPencil("promo_banner", L("প্রোমো ব্যানার", "Promo banner")) +
          '<p class="tc-kicker" style="color:inherit;opacity:.75">' + tcTx(t.promo_kicker) + '</p>' +
          '<h3>' + tcTx(t.promo_title) + '</h3><p>' + tcTx(t.promo_text) + '</p>' +
          '<span class="tc-btn">' + tcTx(t.promo_btn) + '</span></div>';

        var productsHTML = '<section class="tc-sec">' + tcSecHead(t.collection, t.viral_products, "products_head", L("পণ্য সেকশনের শিরোনাম", "Products heading"), false) +
          '<div class="tc-grid">' + active.slice(0, 8).map(tcProductCard).join("") + '</div></section>';

        var testiHTML = '<section class="tc-sec">' + tcSecHead(t.testi_kicker, t.testi_title, "testimonials_head", L("রিভিউ শিরোনাম", "Testimonials heading"), false) +
          (typeof TESTIS_LIVE !== "undefined" && TESTIS_LIVE && TESTIS.length
            ? '<p class="tc-quote">' + esc(bn ? (TESTIS[0].q_bn || TESTIS[0].q_en) : (TESTIS[0].q_en || TESTIS[0].q_bn)) + '</p>'
            : '<p class="tc-quote" style="color:var(--tc-muted)">' + esc(L("আসল কাস্টমার রিভিউ লাইভ হলে এখানে দেখাবে।", "Real customer reviews will show here once live.")) + '</p>') + '</section>';

        var tipsHTML = '<section class="tc-sec">' + tcSecHead(t.tips_kicker, t.tips_title, "tips_head", L("টিপস শিরোনাম", "Tips heading"), false) +
          '<div class="tc-tips">' + (czTips || []).map(function(tp, i){
            var title = bn ? (tp.t_bn || tp.t_en) : (tp.t_en || tp.t_bn);
            var desc = bn ? (tp.d_bn || tp.d_en) : (tp.d_en || tp.d_bn);
            return '<article class="tc-card tc-ed">' + tcPencil("tip:" + i, L("টিপস কার্ড", "Tip card") + " " + (i + 1)) +
              (tp.img ? '<img src="' + esc(vbSafeUrl(tp.img)) + '" alt="' + esc(title) + '" loading="lazy" />' : '<img alt="" />') +
              '<div class="tc-card-body"><span class="tc-cat-lab">' + esc(tcCatName(tp.cat)) + '</span><strong>' + esc(title) + '</strong>' +
              '<p style="color:var(--tc-muted);font-size:.88rem;line-height:1.65;margin:.4rem 0 0">' + esc(desc) + '</p>' +
              '<span style="color:var(--tc-primary);font-weight:700;font-size:.88rem">' + tcTx(t.read_more) + '</span></div></article>';
          }).join("") + '</div></section>';

        var aboutHTML = '<section class="tc-sec"><div class="tc-about">' +
          '<h3 class="tc-ed">' + tcTx(t.why) + ' ' + siteName + '?' + tcPencil("about", L("About অংশ", "About section")) + '</h3>' +
          '<div><p class="tc-ed">' + tcTx(sh.about && (sh.about.bn || sh.about.en) ? sh.about : sh.footer) +
          tcPencil("about", L("About লেখা", "About text"), true) + '</p>' +
          '<div class="tc-about-points tc-ed"><div><b>' + (bn ? bnDigits(64) : "64") + '</b><span>' + tcTx(t.meta_districts) + '</span></div>' +
          '<div><b>' + (bn ? bnDigits(100) : "100") + '%</b><span>' + tcTx(t.about_point2) + '</span></div>' +
          '<div><b>' + tcTx(t.about_point3t) + '</b><span>' + tcTx(t.about_point3) + '</span></div>' +
          tcPencil("about_points", L("About তথ্য", "About points")) + '</div>' +
          '<div class="tc-cta"><span class="tc-btn tc-ed">WhatsApp: ' + esc(sh.whatsapp || "") + tcPencil("contact", L("যোগাযোগ", "Contact"), true) + '</span></div>' +
          '</div></div></section>';

        var teamSrc = (admTeam && admTeam.length)
          ? admTeam.filter(function(m){ return !m.deleted_at; })
          : (TEAM && TEAM.length ? TEAM : [null, null, null]);
        var teamHTML = '<section class="tc-sec">' +
          tcSecHead(t.team_kicker || { bn: "টিম মেম্বার", en: "Team members" },
                    t.team_title || { bn: "আমাদের টিম", en: "Our Team" },
                    "team_head", L("টিম সেকশনের শিরোনাম", "Team section heading"), false) +
          '<div class="tc-team-grid">' + teamSrc.map(function(m){
            var n = m ? teamNorm(m) : null;
            var nm = n ? (bn ? (n.name_bn || n.name) : (n.name || n.name_bn)) : "";
            var key = (n && n.id) ? "team:" + n.id : "team:new";
            var label = nm || L("খালি টিম কার্ড", "Blank team card");
            if (!n || !nm){
              return '<article class="tc-team-card blank tc-ed">' + tcPencil(key, label) +
                '<span class="team-silhouette">' + TEAM_ICONS.person + '</span>' +
                '<span class="team-blank-line" aria-hidden="true"></span>' +
                '<span class="team-blank-line w40" aria-hidden="true"></span>' +
                '<span class="team-blank-line w70" aria-hidden="true"></span>' +
                '<span class="team-blank-chip">' + esc(L("তথ্য শীঘ্রই আসছে", "Details coming soon")) + '</span></article>';
            }
            var role = bn ? (n.role_bn || n.role) : (n.role || n.role_bn);
            var desig = bn ? (n.designation_bn || n.designation) : (n.designation || n.designation_bn);
            var bio = bn ? (n.bio_bn || n.bio) : (n.bio || n.bio_bn);
            var social = "";
            if (n.facebook_url) social += '<span aria-label="Facebook">' + TEAM_ICONS.fb + '</span>';
            if (teamWaDigits(n.whatsapp).length >= 10) social += '<span aria-label="WhatsApp">' + TEAM_ICONS.wa + '</span>';
            if (n.email) social += '<span aria-label="Email">' + TEAM_ICONS.mail + '</span>';
            return '<article class="tc-team-card tc-ed">' + tcPencil(key, label) +
              (n.photo_url
                ? '<img class="team-photo" src="' + esc(vbSafeUrl(n.photo_url)) + '" alt="' + esc(nm) + '" loading="lazy" />'
                : '<span class="team-silhouette">' + TEAM_ICONS.person + '</span>') +
              '<h4>' + esc(nm) + '</h4>' +
              (role ? '<span class="team-role">' + esc(role) + '</span>' : "") +
              (desig ? '<span class="team-desig">' + esc(desig) + '</span>' : "") +
              (bio ? '<p class="team-bio">' + esc(bio) + '</p>' : "") +
              (social ? '<div class="team-social">' + social + '</div>' : "") +
              '</article>';
          }).join("") + '</div></section>';

        var addrPair = (sh.address && typeof sh.address === "object")
          ? sh.address
          : { bn: SETTINGS.shop_address_bn || "", en: SETTINGS.shop_address_en || "" };
        var addrText = (addrPair.bn || addrPair.en)
          ? tcTx(addrPair)
          : esc(L("শপের ঠিকানা খালি — পেন্সিলে চাপ দিয়ে বসান", "Shop address is empty — tap the pencil to add it"));

        var footerHTML = '<footer class="tc-footer"><div class="tc-foot-grid">' +
          '<div><div class="tc-brand tc-ed"><img src="' + esc(vbSafeUrl(logoSrc)) + '" alt="' + esc(L("লোগো", "Logo")) + '" /><strong>' + siteName + '</strong>' +
          tcPencil("logo", L("লোগো ও নাম", "Logo & name"), true) + '</div>' +
          '<p class="tc-ed">' + tcTx(sh.footer) + tcPencil("footer_text", L("ফুটার লেখা", "Footer text"), true) + '</p></div>' +
          '<div class="tc-ed">' + tcPencil("footer_links", L("ফুটার লিংক", "Footer links")) + '<h4>' + tcTx(t.quick_links) + '</h4><ul>' +
          '<li>' + tcTx(t.nav_home) + '</li><li>' + tcTx(t.nav_products) + '</li><li>' + tcTx(t.nav_categories) + '</li>' +
          '<li>' + tcTx(t.nav_tips) + '</li><li>' + tcTx(t.nav_about) + '</li><li>' + tcTx(t.my_orders) + '</li><li>' + tcTx(t.nav_track) + '</li></ul></div>' +
          '<div class="tc-ed">' + tcPencil("footer_links", L("ফুটার ক্যাটাগরি", "Footer categories")) + '<h4>' + tcTx(t.foot_cats) + '</h4><ul>' +
          (czCats || []).filter(function(c){ return c.active !== false; }).map(function(c){ return '<li>' + esc(tcCatName(c.slug)) + '</li>'; }).join("") + '</ul></div>' +
          '<div class="tc-ed">' + tcPencil("contact", L("যোগাযোগ", "Contact")) + '<h4>' + tcTx(t.contact_head) + '</h4>' +
          '<p>WhatsApp: ' + esc(sh.whatsapp || "") + '<br />Facebook — ' + siteName + '<br />' + tcTx(sh.contact) + '<br />' + tcTx(sh.hours) + '</p>' +
          '<p class="tc-ed"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg> ' + addrText +
          tcPencil("contact", L("শপের ঠিকানা", "Shop address"), true) + '</p>' +
          '<p class="tc-ed">' + esc(deliveryNote) + tcPencil("delivery", L("ডেলিভারি চার্জ", "Delivery charge"), true) + '</p></div>' +
          '</div>' +
          '<div class="tc-foot-bottom tc-ed">' + tcPencil("credits", L("ফুটার ক্রেডিট", "Footer credits")) +
          '<span>© ' + (bn ? bnDigits(new Date().getFullYear()) : new Date().getFullYear()) + ' ' + siteName + '. ' + tcTx(t.rights) + '</span>' +
          (creditParts.length
            ? '<span class="tc-credits">' + creditParts.map(function(x){ return '<span>' + esc(x.label) + ': <strong>' + esc(x.name) + '</strong></span>'; }).join("") + '</span>'
            : '<span class="tc-credits empty">' + esc(L("ফুটার ক্রেডিট — নাম বসাতে পেন্সিলে চাপ দিন (খালি থাকলে কাস্টমার দেখবে না)", "Footer credits — tap the pencil to add names (customers see nothing while empty)")) + '</span>') +
          '<span>' + tcTx(t.foot_made) + '</span></div></footer>';

        var secMap = { hero: heroHTML, promo: promoHTML, categories: catsHTML, featured: featHTML,
                       trust: trustHTML, trending: trendHTML, testimonials: testiHTML, tips: tipsHTML };
        var body = "";
        var insertedDept = false, insertedShop = false;
        (czState.sections || []).forEach(function(sec){
          if (sec.visible === false){
            var def = VB_SEC_DEFS.filter(function(x){ return x.id === sec.id; })[0];
            body += '<div class="tc-hidden-sec tc-ed">' + tcPencil("sections", L("সেকশন দেখান/লুকান", "Show/hide sections")) +
              esc(L("লুকানো সেকশন: ", "Hidden section: ")) + '<strong>' + esc(def ? (bn ? def.bn : def.en) : sec.id) + '</strong> — ' +
              esc(L("কাস্টমাররা এটি দেখছেন না। দেখাতে পেন্সিলে চাপ দিন।", "customers do not see this. Tap the pencil to show it.")) + '</div>';
          } else {
            body += secMap[sec.id] || "";
          }
          if (sec.id === "hero" && !insertedDept){ body += deptHTML; insertedDept = true; }
          if (sec.id === "trending" && !insertedShop){ body += bannerHTML + productsHTML; insertedShop = true; }
        });
        if (!insertedDept) body = deptHTML + body;
        if (!insertedShop) body += bannerHTML + productsHTML;
        body += aboutHTML + teamHTML + footerHTML;

        var annOn = !!(t.show_announcement && t.announcement && (t.announcement.bn || t.announcement.en));
        return '<div class="tc-shell" style="' + style + '">' +
          '<div class="tc-topbar tc-ed">' + tcPencil("topbar", L("উপরের বার", "Top bar")) +
          '<span>☎ ' + esc(sh.whatsapp || "") + '</span><span>' + tcTx(sh.hours) + '</span>' +
          '<span class="tc-spacer"></span><span>' + tcTx(t.tb_cod) + '</span><span>Facebook</span></div>' +
          '<div class="tc-ann tc-ed' + (annOn ? "" : " off") + '">' + tcPencil("announcement", L("অ্যানাউন্সমেন্ট বার", "Announcement bar")) +
          (annOn ? tcTx(t.announcement) : esc(L("অ্যানাউন্সমেন্ট বার বন্ধ আছে — চালু করতে পেন্সিলে চাপ দিন", "Announcement bar is off — tap the pencil to turn it on"))) + '</div>' +
          '<div class="tc-header"><div class="tc-brand tc-ed"><img src="' + esc(vbSafeUrl(logoSrc)) + '" alt="' + esc(L("লোগো", "Logo")) + '" />' +
          tcPencil("logo", L("লোগো", "Logo"), true) +
          '<strong class="tc-ed">' + siteName + tcPencil("site_name", L("ওয়েবসাইটের নাম", "Website name"), true) + '</strong></div>' +
          '<nav class="tc-nav tc-ed">' + tcPencil("nav", L("মেনু লেখা", "Menu labels")) +
          '<span>' + tcTx(t.nav_home) + '</span><span>' + tcTx(t.nav_products) + '</span><span>' + tcTx(t.nav_categories) + '</span>' +
          '<span>' + tcTx(t.nav_tips) + '</span><span>' + tcTx(t.nav_about) + '</span><span>' + tcTx(t.my_orders) + '</span><span>' + tcTx(t.nav_track) + '</span></nav>' +
          '<div class="tc-header-icons tc-ed">' + tcPencil("colours", L("রঙ ও থিম", "Colours & theme"), true) +
          '<span aria-hidden="true">◐</span><span aria-hidden="true">♥</span><span aria-hidden="true">🛒</span></div></div>' +
          body + '</div>';
      }
      function tcPaintPreview(){
        var el = document.getElementById("tcPreview");
        if (el) el.innerHTML = tcHomeHTML();
      }
      function tcPair(path, labelBn, labelEn, area){
        return czPairFields(path, labelBn, labelEn, area);
      }
      function tcEditorHTML(){
        if (!tcEdit){
          return '<div class="tc-editor-empty"><strong>' + L("কীভাবে এডিট করবেন", "How to edit") + '</strong><br />' +
            L("হোমপেজের যেকোনো লেখা, ছবি, লোগো বা সেকশনের পাশের লাল পেন্সিল আইকনে চাপ দিন — এখানে সেই অংশের বাংলা ও English ঘর খুলবে। লিখলেই বাম পাশের হোমপেজ প্রিভিউতে সাথে সাথে দেখা যাবে। শেষে Draft সেভ করুন অথবা Publish করে লাইভ করুন।",
              "Tap the red pencil beside any text, image, logo or section on the homepage — its Bangla and English fields open here. Typing updates the homepage preview instantly. Then Save Draft or Publish to go live.") +
            (admPreview ? '<br /><br /><strong>' + L("ডিজাইন প্রিভিউ — এখানে কিছুই সেভ হবে না। আসল পরিবর্তনের জন্য লগইন করুন।", "Design Preview — nothing is saved here. Log in to make real changes.") + '</strong>' : "") + '</div>';
        }
        var key = tcEdit, title = "", sub = "", fields = "";
        function pairEditor(path, bnLabel, enLabel, area){
          fields = '<div class="adm-form-grid">' + tcPair(path, bnLabel, enLabel, area) + '</div>';
        }
        if (key.indexOf("category:") === 0){
          var slug = key.slice(9);
          var cat = (czCats || []).filter(function(c){ return c.slug === slug; })[0];
          title = L("ক্যাটাগরি এডিট", "Edit category") + (cat ? " — " + tcCatName(slug) : "");
          sub = L("নাম ও ছবি বদলালে হোমপেজের ক্যাটাগরি কার্ড, সারি ও ফুটারে সাথে সাথে বদলাবে। Publish করলে Supabase categories টেবিলে লাইভ হবে।",
                  "Name and image changes show instantly on the homepage cards, rows and footer. Publish writes them to the Supabase categories table.");
          if (cat){
            fields = '<div class="adm-form-grid">' +
              '<div class="adm-field"><label>' + L("নাম (বাংলা)", "Name (Bangla)") + '</label><input type="text" data-tc-cat="' + esc(slug) + ':name_bn" value="' + esc(cat.name_bn || "") + '" /></div>' +
              '<div class="adm-field"><label>' + L("নাম (English)", "Name (English)") + '</label><input type="text" data-tc-cat="' + esc(slug) + ':name_en" value="' + esc(cat.name_en || "") + '" /></div>' +
              '<div class="adm-field full"><label>' + L("ছবি আপলোড", "Upload image") + '</label><input type="file" class="cz-file" accept="image/*" data-tc-file="cat:' + esc(slug) + '" /></div>' +
              '<div class="adm-field full"><label>' + L("অথবা ছবির URL / পথ", "Or image URL / path") + '</label><input type="text" data-tc-cat="' + esc(slug) + ':img" value="' + esc(cat.img || "") + '" placeholder="https://…" /></div>' +
              (cat.img ? '<img class="cz-img-prev" src="' + esc(vbSafeUrl(cat.img)) + '" alt="" />' : "") + '</div>';
          }
        } else if (key.indexOf("tip:") === 0){
          var ti = parseInt(key.slice(4), 10);
          var tip = (czTips || [])[ti];
          title = L("টিপস কার্ড এডিট", "Edit tip card") + " " + (ti + 1);
          sub = L("শিরোনাম, বিবরণ ও ছবি বদলালে হোমপেজের টিপস সেকশনে সাথে সাথে দেখা যাবে।",
                  "Title, text and image changes show instantly in the homepage tips section.");
          if (tip){
            fields = '<div class="adm-form-grid">' +
              '<div class="adm-field"><label>' + L("শিরোনাম (বাংলা)", "Title (Bangla)") + '</label><input type="text" data-tc-tip="' + ti + ':t_bn" value="' + esc(tip.t_bn || "") + '" /></div>' +
              '<div class="adm-field"><label>' + L("শিরোনাম (English)", "Title (English)") + '</label><input type="text" data-tc-tip="' + ti + ':t_en" value="' + esc(tip.t_en || "") + '" /></div>' +
              '<div class="adm-field full"><label>' + L("বিবরণ (বাংলা)", "Text (Bangla)") + '</label><textarea rows="3" data-tc-tip="' + ti + ':d_bn">' + esc(tip.d_bn || "") + '</textarea></div>' +
              '<div class="adm-field full"><label>' + L("বিবরণ (English)", "Text (English)") + '</label><textarea rows="3" data-tc-tip="' + ti + ':d_en">' + esc(tip.d_en || "") + '</textarea></div>' +
              '<div class="adm-field full"><label>' + L("ছবি আপলোড", "Upload image") + '</label><input type="file" class="cz-file" accept="image/*" data-tc-file="tip:' + ti + '" /></div>' +
              '<div class="adm-field full"><label>' + L("অথবা ছবির URL / পথ", "Or image URL / path") + '</label><input type="text" data-tc-tip="' + ti + ':img" value="' + esc(tip.img || "") + '" placeholder="https://…" /></div>' +
              (tip.img ? '<img class="cz-img-prev" src="' + esc(vbSafeUrl(tip.img)) + '" alt="" />' : "") + '</div>';
          }
        } else if (key === "team_head"){
          title = L("টিম সেকশনের শিরোনাম", "Team section heading");
          sub = L("ফুটারের ঠিক উপরের “আমাদের টিম” সেকশনের শিরোনাম। কার্ড যোগ/এডিট করতে কার্ডের পেন্সিলে চাপ দিন, অথবা টিম মেম্বার পেজে যান।",
                  "Heading of the “Our Team” section directly above the footer. Tap a card's pencil to edit it, or open the Team Members page.");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.team_kicker", L("ছোট লেখা / কিকার (বাংলা)", "Kicker (Bangla)"), L("ছোট লেখা / কিকার (English)", "Kicker (English)")) +
            tcPair("texts.team_title", L("শিরোনাম (বাংলা)", "Title (Bangla)"), L("শিরোনাম (English)", "Title (English)")) + '</div>' +
            '<button type="button" class="adm-btn" data-act="team-goto" style="margin-top:.9rem;width:100%">' +
            L("টিম মেম্বার কার্ড যোগ / এডিট করুন", "Add / edit team member cards") + '</button>';
        } else if (key.indexOf("team:") === 0){
          var teamId = key.slice(5);
          var member = teamFindForEdit(teamId);
          title = (teamId === "new"
            ? L("নতুন টিম মেম্বার কার্ড", "New team member card")
            : L("টিম মেম্বার কার্ড এডিট", "Edit team member card") +
              (teamDisplayName(member) ? " — " + teamDisplayName(member) : ""));
          sub = L("ছবি, নাম, রোল, পদবি, বিবরণ, Facebook ও WhatsApp লিংক বসান। Save করলেই কার্ডটি Supabase-এ লাইভ হবে (Publish লাগবে না)।",
                  "Add the photo, name, role, designation, bio, Facebook and WhatsApp links. Saving puts the card live in Supabase (no Publish needed).");
          fields = teamFormHTML(member);
        } else if (key === "logo"){
          title = L("লোগো ও ফ্যাভিকন", "Logo & favicon");
          sub = L("ছবি আপলোড করুন অথবা ছবির URL বসান। হেডার, হিরো ও ফুটারের লোগো একসাথে বদলাবে। খালি রাখলে ডিফল্ট লোগো দেখাবে।",
                  "Upload an image or paste an image URL. Header, hero and footer logos change together. Leave empty for the default logo.");
          fields = '<img class="cz-img-prev" id="tcLogoPrev" src="' + esc(vbSafeUrl(czState.design.logo || "assets/img-1.png")) + '" alt="Logo" />' +
            '<div class="adm-form-grid" style="margin-top:.7rem">' +
            '<div class="adm-field full"><label>' + L("লোগো আপলোড", "Upload logo") + '</label><input type="file" class="cz-file" accept="image/*" data-cz-file="design.logo" /></div>' +
            czField("design.logo", L("অথবা লোগোর URL", "Or logo URL"), { ph: "https://…" }) +
            czField("design.favicon", L("ফ্যাভিকন (ইমোজি / অক্ষর / URL)", "Favicon (emoji / letter / URL)"), { ph: "🛍️" }) + '</div>' +
            (czState.design.logo ? '<button type="button" class="adm-btn ghost sm" data-act="tc-logo-remove" style="margin-top:.7rem">' + L("লোগো সরান (ডিফল্ট লোগো)", "Remove logo (default)") + '</button>' : "");
        } else if (key === "hero_photo"){
          title = L("হিরো ফটো (অটো-স্লাইড)", "Hero photos (auto-slide)");
          sub = L("বড় ব্যানারের ব্যাকগ্রাউন্ড ফটো। একাধিক ফটো যোগ করলে প্রতি ৫–৬ সেকেন্ডে নিজে নিজে বদলাবে। চওড়া ছবি ভালো দেখায়, যেমন 1600×700। কোনো ফটো না থাকলে ডিফল্ট ছবি দেখাবে।",
                  "Background photos of the wide banner. Add several and they change automatically every 5–6 seconds. A wide image works best, e.g. 1600×700. With no photo, the default visual shows.");
          fields = czHeroPhotosHTML();
        } else if (key === "site_name"){
          title = L("ওয়েবসাইটের নাম ও শিরোনাম", "Website name & title");
          fields = '<div class="adm-form-grid">' +
            tcPair("shop.site_name", L("ওয়েবসাইটের নাম (বাংলা)", "Website name (Bangla)"), L("ওয়েবসাইটের নাম (English)", "Website name (English)")) +
            tcPair("shop.browser_title", L("ব্রাউজার শিরোনাম (বাংলা)", "Browser title (Bangla)"), L("ব্রাউজার শিরোনাম (English)", "Browser title (English)")) +
            tcPair("texts.tagline", L("সাবটাইটেল / ট্যাগলাইন (বাংলা)", "Subtitle / tagline (Bangla)"), L("সাবটাইটেল / ট্যাগলাইন (English)", "Subtitle / tagline (English)")) + '</div>';
        } else if (key === "announcement"){
          title = L("অ্যানাউন্সমেন্ট বার", "Announcement bar");
          fields = czField("texts.show_announcement", L("সাইটের উপরে অ্যানাউন্সমেন্ট বার দেখান", "Show the announcement bar at the top"), { type: "check" }) +
            '<div class="adm-form-grid">' + tcPair("texts.announcement", L("অ্যানাউন্সমেন্ট (বাংলা)", "Announcement (Bangla)"), L("অ্যানাউন্সমেন্ট (English)", "Announcement (English)")) + '</div>';
        } else if (key === "topbar"){
          title = L("উপরের বার", "Top bar");
          fields = '<div class="adm-form-grid">' +
            czField("shop.whatsapp", L("WhatsApp নম্বর", "WhatsApp number"), { ph: "01325-252615" }) +
            czField("shop.facebook", "Facebook URL", { ph: "https://www.facebook.com/…" }) +
            tcPair("shop.hours", L("দোকানের সময় / লেখা (বাংলা)", "Shop hours / text (Bangla)"), L("দোকানের সময় / লেখা (English)", "Shop hours / text (English)")) +
            tcPair("texts.tb_cod", L("ডান পাশের লেখা (বাংলা)", "Right-side text (Bangla)"), L("ডান পাশের লেখা (English)", "Right-side text (English)")) + '</div>';
        } else if (key === "nav"){
          title = L("মেনু লেখা", "Menu labels");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.nav_home", "হোম (বাংলা)", "Home (English)") +
            tcPair("texts.nav_products", "পণ্য (বাংলা)", "Products (English)") +
            tcPair("texts.nav_categories", "ক্যাটাগরি (বাংলা)", "Categories (English)") +
            tcPair("texts.nav_tips", "টিপস (বাংলা)", "Tips (English)") +
            tcPair("texts.nav_about", "আমাদের সম্পর্কে (বাংলা)", "About us (English)") +
            tcPair("texts.my_orders", "আমার অর্ডার (বাংলা)", "My Orders (English)") +
            tcPair("texts.nav_track", "অর্ডার ট্র্যাক (বাংলা)", "Track Order (English)") + '</div>';
        } else if (key === "search_chips"){
          title = L("সার্চ ও ক্যাটাগরি চিপ", "Search & category chips");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.search_ph", L("সার্চের লেখা (বাংলা)", "Search placeholder (Bangla)"), L("সার্চের লেখা (English)", "Search placeholder (English)")) +
            tcPair("texts.search_btn", L("সার্চ বাটন (বাংলা)", "Search button (Bangla)"), L("সার্চ বাটন (English)", "Search button (English)")) +
            tcPair("texts.chip_all", L("চিপ: সব পণ্য (বাংলা)", "Chip: All (Bangla)"), L("চিপ: সব পণ্য (English)", "Chip: All (English)")) +
            tcPair("texts.chip_home", L("চিপ: ঘরোয়া (বাংলা)", "Chip: Household (Bangla)"), L("চিপ: ঘরোয়া (English)", "Chip: Household (English)")) +
            tcPair("texts.chip_games", L("চিপ: গেমস (বাংলা)", "Chip: Games (Bangla)"), L("চিপ: গেমস (English)", "Chip: Games (English)")) +
            tcPair("texts.chip_decor", L("চিপ: শোপিস (বাংলা)", "Chip: Showpieces (Bangla)"), L("চিপ: শোপিস (English)", "Chip: Showpieces (English)")) +
            tcPair("texts.chip_deals", L("চিপ: অফার (বাংলা)", "Chip: Offers (Bangla)"), L("চিপ: অফার (English)", "Chip: Offers (English)")) + '</div>';
        } else if (key === "hero_cta"){
          title = L("হিরো বাটন", "Hero buttons");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.hero_cta", L("প্রধান বাটন (বাংলা)", "Main button (Bangla)"), L("প্রধান বাটন (English)", "Main button (English)")) +
            tcPair("texts.wa_order", L("WhatsApp বাটন (বাংলা)", "WhatsApp button (Bangla)"), L("WhatsApp বাটন (English)", "WhatsApp button (English)")) + '</div>';
        } else if (key === "hero_meta"){
          title = L("হিরো তথ্য", "Hero stats");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.meta_districts", L("জেলার লেবেল (বাংলা)", "Districts label (Bangla)"), L("জেলার লেবেল (English)", "Districts label (English)")) +
            tcPair("texts.meta_products", L("পণ্যের লেবেল (বাংলা)", "Products label (Bangla)"), L("পণ্যের লেবেল (English)", "Products label (English)")) +
            tcPair("texts.meta_cod", L("COD লেবেল (বাংলা)", "COD label (Bangla)"), L("COD লেবেল (English)", "COD label (English)")) + '</div>';
        } else if (key === "promo_cards"){
          title = L("অফার কার্ড", "Promo cards");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.promo1_t", L("কার্ড ১ শিরোনাম (বাংলা)", "Card 1 title (Bangla)"), L("কার্ড ১ শিরোনাম (English)", "Card 1 title (English)")) +
            tcPair("texts.promo1_d", L("কার্ড ১ বিবরণ (বাংলা)", "Card 1 text (Bangla)"), L("কার্ড ১ বিবরণ (English)", "Card 1 text (English)")) +
            tcPair("texts.promo2_t", L("কার্ড ২ শিরোনাম (বাংলা)", "Card 2 title (Bangla)"), L("কার্ড ২ শিরোনাম (English)", "Card 2 title (English)")) +
            tcPair("texts.promo2_d", L("কার্ড ২ বিবরণ (বাংলা)", "Card 2 text (Bangla)"), L("কার্ড ২ বিবরণ (English)", "Card 2 text (English)")) +
            tcPair("texts.discount_label", L("ছাড়ের লেবেল (বাংলা, খালি রাখলে কার্ড ১-এর শিরোনাম)", "Discount label (Bangla, blank = card 1 title)"), L("ছাড়ের লেবেল (English, blank = auto)", "Discount label (English, blank = auto)")) + '</div>';
        } else if (key === "categories_head" || key === "featured_head" || key === "products_head" ||
                   key === "testimonials_head" || key === "tips_head" || key === "trending_head"){
          var headMap = {
            categories_head: ["texts.cat_kicker", "texts.cat_title", L("ক্যাটাগরি শিরোনাম", "Categories heading")],
            featured_head: ["texts.feat_kicker", "texts.feat_title", L("ফিচার্ড শিরোনাম", "Featured heading")],
            products_head: ["texts.collection", "texts.viral_products", L("পণ্য সেকশনের শিরোনাম", "Products heading")],
            testimonials_head: ["texts.testi_kicker", "texts.testi_title", L("রিভিউ শিরোনাম", "Testimonials heading")],
            tips_head: ["texts.tips_kicker", "texts.tips_title", L("টিপস শিরোনাম", "Tips heading")]
          };
          if (key === "trending_head"){
            title = L("ট্রেন্ডিং শিরোনাম", "Trending heading");
            fields = '<div class="adm-form-grid">' +
              tcPair("texts.trending_title", L("শিরোনাম (বাংলা)", "Title (Bangla)"), L("শিরোনাম (English)", "Title (English)")) +
              tcPair("texts.view_all", L("“সব দেখুন” লেখা (বাংলা)", "“View all” text (Bangla)"), L("“সব দেখুন” লেখা (English)", "“View all” text (English)")) + '</div>';
          } else {
            var hm = headMap[key];
            title = hm[2];
            fields = '<div class="adm-form-grid">' +
              tcPair(hm[0], L("ছোট লেখা / কিকার (বাংলা)", "Kicker (Bangla)"), L("ছোট লেখা / কিকার (English)", "Kicker (English)")) +
              tcPair(hm[1], L("শিরোনাম (বাংলা)", "Title (Bangla)"), L("শিরোনাম (English)", "Title (English)")) +
              (key === "categories_head"
                ? tcPair("texts.view_all", L("“সব দেখুন” লেখা (বাংলা)", "“View all” text (Bangla)"), L("“সব দেখুন” লেখা (English)", "“View all” text (English)")) +
                  tcPair("texts.shop_cat", L("কার্ডের লিংক লেখা (বাংলা)", "Card link text (Bangla)"), L("কার্ডের লিংক লেখা (English)", "Card link text (English)")) +
                  tcPair("texts.items_count", L("পণ্য সংখ্যার লেবেল (বাংলা)", "Items label (Bangla)"), L("পণ্য সংখ্যার লেবেল (English)", "Items label (English)"))
                : "") +
              (key === "tips_head"
                ? tcPair("texts.read_more", L("কার্ডের লিংক লেখা (বাংলা)", "Card link text (Bangla)"), L("কার্ডের লিংক লেখা (English)", "Card link text (English)"))
                : "") + '</div>';
          }
        } else if (key === "trust"){
          title = L("ট্রাস্ট স্ট্রিপ", "Trust strip");
          fields = '<div class="adm-form-grid">' + [1, 2, 3, 4].map(function(i){
            return tcPair("texts.svc" + i + "_t", L("আইটেম ", "Item ") + i + L(" শিরোনাম (বাংলা)", " title (Bangla)"), L("আইটেম ", "Item ") + i + L(" শিরোনাম (English)", " title (English)")) +
                   tcPair("texts.svc" + i + "_d", L("আইটেম ", "Item ") + i + L(" বিবরণ (বাংলা)", " text (Bangla)"), L("আইটেম ", "Item ") + i + L(" বিবরণ (English)", " text (English)"));
          }).join("") + '</div>';
        } else if (key === "promo_banner"){
          title = L("প্রোমো ব্যানার", "Promo banner");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.promo_kicker", L("ছোট লেখা (বাংলা)", "Kicker (Bangla)"), L("ছোট লেখা (English)", "Kicker (English)")) +
            tcPair("texts.promo_title", L("ব্যানার শিরোনাম (বাংলা)", "Banner title (Bangla)"), L("ব্যানার শিরোনাম (English)", "Banner title (English)")) +
            tcPair("texts.promo_text", L("ব্যানার লেখা (বাংলা)", "Banner text (Bangla)"), L("ব্যানার লেখা (English)", "Banner text (English)"), true) +
            tcPair("texts.promo_btn", L("ব্যানার বাটন (বাংলা)", "Banner button (Bangla)"), L("ব্যানার বাটন (English)", "Banner button (English)")) + '</div>';
        } else if (key === "about"){
          title = L("About অংশ", "About section");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.why", L("শিরোনামের শুরু (বাংলা), যেমন: কেন", "Heading start (Bangla), e.g. Why"), L("শিরোনামের শুরু (English)", "Heading start (English)")) +
            tcPair("shop.about", L("About লেখা (বাংলা)", "About text (Bangla)"), L("About লেখা (English)", "About text (English)"), true) + '</div>';
        } else if (key === "about_points"){
          title = L("About তথ্য", "About points");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.meta_districts", L("জেলার লেবেল (বাংলা)", "Districts label (Bangla)"), L("জেলার লেবেল (English)", "Districts label (English)")) +
            tcPair("texts.about_point2", L("যাচাই লেবেল (বাংলা)", "Checked label (Bangla)"), L("যাচাই লেবেল (English)", "Checked label (English)")) +
            tcPair("texts.about_point3t", L("তৃতীয় তথ্যের শিরোনাম (বাংলা)", "Third point title (Bangla)"), L("তৃতীয় তথ্যের শিরোনাম (English)", "Third point title (English)")) +
            tcPair("texts.about_point3", L("তৃতীয় তথ্যের লেবেল (বাংলা)", "Third point label (Bangla)"), L("তৃতীয় তথ্যের লেবেল (English)", "Third point label (English)")) + '</div>';
        } else if (key === "footer_text"){
          title = L("ফুটার লেখা", "Footer text");
          pairEditor("shop.footer", L("ফুটার লেখা (বাংলা)", "Footer text (Bangla)"), L("ফুটার লেখা (English)", "Footer text (English)"), true);
        } else if (key === "footer_links"){
          title = L("ফুটার লিংক ও শিরোনাম", "Footer links & headings");
          fields = '<div class="adm-form-grid">' +
            tcPair("texts.quick_links", L("কুইক লিংক শিরোনাম (বাংলা)", "Quick links heading (Bangla)"), L("কুইক লিংক শিরোনাম (English)", "Quick links heading (English)")) +
            tcPair("texts.foot_cats", L("ক্যাটাগরি শিরোনাম (বাংলা)", "Categories heading (Bangla)"), L("ক্যাটাগরি শিরোনাম (English)", "Categories heading (English)")) +
            tcPair("texts.rights", L("সর্বস্বত্ব লেখা (বাংলা)", "Rights text (Bangla)"), L("সর্বস্বত্ব লেখা (English)", "Rights text (English)")) +
            tcPair("texts.foot_made", L("নিচের ডান পাশের লেখা (বাংলা)", "Bottom-right text (Bangla)"), L("নিচের ডান পাশের লেখা (English)", "Bottom-right text (English)")) + '</div>' +
            '<p class="cz-sub">' + L("লিংকের নাম বদলাতে উপরের মেনু লেখা এডিট করুন — ফুটারেও একই নাম দেখাবে।", "Rename the links in the menu labels editor — the footer uses the same names.") + '</p>';
        } else if (key === "contact"){
          title = L("যোগাযোগ", "Contact");
          fields = '<div class="adm-form-grid">' +
            czField("shop.whatsapp", L("WhatsApp নম্বর", "WhatsApp number"), { ph: "01325-252615" }) +
            czField("shop.facebook", "Facebook URL", { ph: "https://www.facebook.com/…" }) +
            tcPair("texts.contact_head", L("যোগাযোগ শিরোনাম (বাংলা)", "Contact heading (Bangla)"), L("যোগাযোগ শিরোনাম (English)", "Contact heading (English)")) +
            tcPair("shop.contact", L("যোগাযোগের লেখা (বাংলা)", "Contact text (Bangla)"), L("যোগাযোগের লেখা (English)", "Contact text (English)")) +
            tcPair("shop.address", L("শপের ঠিকানা (বাংলা) — ফুটারে দেখাবে", "Shop address (Bangla) — shown in footer"), L("শপের ঠিকানা (English) — ফুটারে দেখাবে", "Shop address (English) — shown in footer")) +
            tcPair("shop.hours", L("দোকানের সময় (বাংলা)", "Shop hours (Bangla)"), L("দোকানের সময় (English)", "Shop hours (English)")) + '</div>';
        } else if (key === "delivery"){
          title = L("ডেলিভারি চার্জ", "Delivery charge");
          sub = L("ডেলিভারি চার্জ এলাকা অনুযায়ী — ওয়েবসাইটে কোনো নির্দিষ্ট চার্জ দেখানো হয় না। Checkout-এ জেলা অনুযায়ী চার্জ নিজে নিজে যোগ হবে।",
                  "The delivery charge depends on the area — no fixed charge is featured on the website. At checkout the charge is added automatically by district.");
          fields = '<div class="adm-form-grid">' +
            czField("shop.delivery_charge_home_district", L("ডেলিভারি চার্জ — বরিশাল জেলা (৳)", "Delivery charge — Barishal district (৳)"), { type: "number" }) +
            czField("shop.delivery_charge_other_district", L("ডেলিভারি চার্জ — অন্য জেলা (৳)", "Delivery charge — other districts (৳)"), { type: "number" }) +
            tcPair("shop.delivery_note", L("ডেলিভারি নোট (বাংলা)", "Delivery note (Bangla)"), L("ডেলিভারি নোট (English)", "Delivery note (English)")) +
            czField("shop.currency", L("মুদ্রার চিহ্ন", "Currency symbol"), { ph: "৳" }) + '</div>' +
            czField("shop.cod", L("ক্যাশ অন ডেলিভারি (COD) চালু", "Cash on Delivery (COD) enabled"), { type: "check" });
        } else if (key === "credits"){
          title = L("ফুটার ক্রেডিট", "Footer credits");
          sub = L("হোমপেজের একদম নিচে দেখাবে। কোনো ঘর খালি রাখলে সেটি কাস্টমারদের দেখাবে না — পরে নাম বসালেই দেখাবে।",
                  "Shown at the very bottom of the homepage. Leave a field empty and customers will not see it — fill it in later and it appears.");
          fields = '<div class="adm-form-grid">' +
            tcPair("shop.credits.creator", L("Website তৈরি করেছেন — নাম (বাংলা)", "Website created by — name (Bangla)"), L("Website তৈরি করেছেন — নাম (English)", "Website created by — name (English)")) +
            tcPair("shop.credits.ceo", L("CEO — নাম (বাংলা)", "CEO — name (Bangla)"), L("CEO — নাম (English)", "CEO — name (English)")) +
            tcPair("shop.credits.extra_label", L("অতিরিক্ত ক্রেডিটের লেবেল (বাংলা), যেমন: ডেভেলপ করেছেন", "Extra credit label (Bangla), e.g. Developed by"), L("অতিরিক্ত ক্রেডিটের লেবেল (English)", "Extra credit label (English)")) +
            tcPair("shop.credits.extra_name", L("অতিরিক্ত ক্রেডিটের নাম (বাংলা)", "Extra credit name (Bangla)"), L("অতিরিক্ত ক্রেডিটের নাম (English)", "Extra credit name (English)")) + '</div>';
        } else if (key === "colours"){
          title = L("রঙ ও থিম", "Colours & theme");
          sub = L("ভিজ্যুয়াল কাস্টমাইজারের একই রঙ — এখানে বদলালে সেখানেও বদলাবে।",
                  "The same colours as the Visual Customizer — changing them here changes them there too.");
          fields = '<div class="cz-presets">' + VB_PRESETS.map(function(p, i){
              return '<button type="button" class="cz-preset" data-act="cz-preset" data-i="' + i + '"><span class="cz-swatches"><i style="background:' + p.primary + '"></i><i style="background:' + p.accent + '"></i><i style="background:' + p.bg + '"></i></span>' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</button>';
            }).join("") + '</div><div class="adm-form-grid">' +
            czColorField("design.primary", L("প্রধান রঙ (Primary)", "Primary colour")) +
            czColorField("design.accent", L("অ্যাকসেন্ট রঙ (Accent)", "Accent colour")) +
            czColorField("design.bg", L("ব্যাকগ্রাউন্ড রঙ", "Background colour")) +
            czColorField("design.text", L("লেখার রঙ", "Text colour")) +
            czField("design.font_display_bn", L("বাংলা ডিসপ্লে ফন্ট", "Bangla display font"), { type: "select", options: VB_FONT_BN_DISPLAY.map(function(f){ return [f, f]; }) }) +
            czField("design.font_ui_bn", L("বাংলা UI ফন্ট", "Bangla UI font"), { type: "select", options: VB_FONT_BN_UI.map(function(f){ return [f, f]; }) }) +
            czField("design.font_en", L("English ফন্ট", "English font"), { type: "select", options: VB_FONT_EN.map(function(f){ return [f, f]; }) }) +
            czField("design.radius", L("কোণার গোলভাব (px)", "Corner radius (px)"), { type: "number" }) +
            czField("design.hero_layout", L("হিরো লেআউট", "Hero layout"), { type: "select", options: [["banner", L("ব্যানার (ডিফল্ট)", "Banner (default)")], ["split", L("পূর্ণ প্রস্থ ব্যানার", "Full-width banner")], ["centered", L("মাঝখানে লেখা", "Centered text")], ["minimal", L("মিনিমাল (শুধু লেখা)", "Minimal (text only)")]] }) +
            czField("design.sidebar", L("সাইডবার স্টাইল", "Sidebar style"), { type: "select", options: [["full", L("পূর্ণ সাইডবার", "Full sidebar")], ["compact", L("ছোট (আইকন) সাইডবার", "Compact icon sidebar")], ["hidden", L("সাইডবার লুকানো", "Sidebar hidden")]] }) +
            '</div>';
        } else if (key === "sections"){
          title = L("সেকশন দেখান / লুকান ও সাজান", "Show, hide & reorder sections");
          sub = L("চোখের বাটনে সেকশন দেখান/লুকান, তীর বাটনে উপরে-নিচে সাজান।",
                  "Use the eye button to show/hide a section, arrows to reorder.");
          fields = czState.sections.map(function(sec, i){
            var def = VB_SEC_DEFS.filter(function(x){ return x.id === sec.id; })[0] || { bn: sec.id, en: sec.id, sub_bn: "", sub_en: "" };
            return '<div class="cz-sec-row"><span class="cz-sec-name">' + esc(lang === "bn" ? def.bn : def.en) + '<span>' + esc(lang === "bn" ? def.sub_bn : def.sub_en) + '</span></span>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-sec-up" data-i="' + i + '" ' + (i === 0 ? "disabled" : "") + ' aria-label="Move up">↑</button>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-sec-down" data-i="' + i + '" ' + (i === czState.sections.length - 1 ? "disabled" : "") + ' aria-label="Move down">↓</button>' +
              '<button type="button" class="cz-icon-btn cz-eye' + (sec.visible === false ? " off" : "") + '" data-act="cz-sec-eye" data-i="' + i + '">' + (sec.visible === false ? L("লুকানো", "Hidden") : L("দেখাচ্ছে", "Visible")) + '</button></div>';
          }).join("");
        } else if (key === "tagline"){
          title = L("ট্যাগলাইন / সাবটাইটেল", "Tagline / subtitle");
          pairEditor("texts.tagline", L("ট্যাগলাইন (বাংলা)", "Tagline (Bangla)"), L("ট্যাগলাইন (English)", "Tagline (English)"));
        } else if (key === "hero_title"){
          title = L("হিরো শিরোনাম", "Hero headline");
          pairEditor("texts.hero_title", L("শিরোনাম (বাংলা)", "Headline (Bangla)"), L("শিরোনাম (English)", "Headline (English)"));
        } else if (key === "hero_subtitle"){
          title = L("হিরো উপ-শিরোনাম", "Hero subtitle");
          pairEditor("texts.hero_subtitle", L("উপ-শিরোনাম (বাংলা)", "Subtitle (Bangla)"), L("উপ-শিরোনাম (English)", "Subtitle (English)"), true);
        } else if (key === "hero_offer"){
          title = L("অফার লাইন", "Offer line");
          pairEditor("texts.hero_offer", L("অফার লাইন (বাংলা)", "Offer line (Bangla)"), L("অফার লাইন (English)", "Offer line (English)"));
        } else if (key === "hero_note"){
          title = L("হিরো নোট", "Hero note");
          pairEditor("texts.hero_note", L("নোট (বাংলা)", "Note (Bangla)"), L("নোট (English)", "Note (English)"), true);
        } else if (key === "dept_deals"){
          title = L("অফার সারির শিরোনাম", "Offers row title");
          pairEditor("texts.dept_deals", L("শিরোনাম (বাংলা)", "Title (Bangla)"), L("শিরোনাম (English)", "Title (English)"));
        } else {
          title = L("এডিট", "Edit");
          fields = '<p class="cz-sub">' + L("এই অংশের ঘর পাওয়া যায়নি।", "No fields found for this part.") + '</p>';
        }
        return '<div class="tc-editor-head"><div style="flex:1"><h3>' + esc(title) + '</h3>' +
          (sub ? '<p>' + esc(sub) + '</p>' : "") +
          (admPreview ? '<p><strong>' + L("ডিজাইন প্রিভিউ — কিছুই সেভ হবে না।", "Design Preview — nothing is saved.") + '</strong></p>' : "") +
          '</div><button type="button" class="cz-icon-btn" data-act="tc-close" aria-label="' + esc(L("বন্ধ করুন", "Close")) + '">✕</button></div>' +
          '<div class="tc-editor-body">' + fields +
          '<button type="button" class="adm-btn" data-act="tc-close" style="margin-top:1rem;width:100%">' + L("হয়ে গেছে", "Done") + '</button>' +
          '<p class="cz-sub" style="margin-top:.6rem">' + L("পরিবর্তন প্রিভিউতে দেখা যাচ্ছে। লাইভ করতে উপরের Publish বাটন চাপ দিন, অথবা Draft সেভ করে রাখুন।",
            "Changes show in the preview. Press Publish above to go live, or Save Draft to keep them for later.") + '</p></div>';
      }
      function vThemeCustomization(){
        czInit(false);
        loadAdmTeam(false);
        var pvLang = tcPreviewLang();
        var h = admPageHead(L("থিম কাস্টমাইজেশন", "Theme Customization"),
          L("এটি আপনার আসল হোমপেজের মতোই দেখতে পেজ। যেকোনো লেখা, ছবি, লোগো, শিরোনাম বা সেকশনের পাশের পেন্সিল আইকনে চাপ দিয়ে বদলান — প্রিভিউতে সাথে সাথে দেখা যাবে।",
            "This page looks like your real homepage. Tap the pencil beside any text, image, logo, title or section to change it — the preview updates instantly."));
        h += '<div class="cz-bar"><div class="cz-bar-in"><div class="cz-status" id="czStatus"></div>' +
          '<span class="tc-lang-toggle" role="group" aria-label="' + esc(L("প্রিভিউ ভাষা", "Preview language")) + '">' +
          '<button type="button" data-act="tc-lang" data-lang="bn" class="' + (pvLang === "bn" ? "on" : "") + '">বাংলা</button>' +
          '<button type="button" data-act="tc-lang" data-lang="en" class="' + (pvLang === "en" ? "on" : "") + '">English</button></span>' +
          '<button type="button" class="adm-btn ghost sm" data-act="cz-reset">' + L("রিসেট", "Reset") + '</button>' +
          '<button type="button" class="adm-btn sm" data-act="cz-draft">' + L("Draft সেভ", "Save Draft") + '</button>' +
          '<button type="button" class="adm-btn red sm" data-act="cz-publish">' + L("Publish — লাইভ করুন", "Publish — go live") + '</button>' +
          vbAutoStatusHTML("design") + '</div></div>' + vbRestoreBannerHTML("design");
        if (admPreview) h += '<div class="adm-banner preview" style="margin-top:.8rem"><span><span class="pv-tag">PREVIEW</span> <strong>' +
          L("ডিজাইন প্রিভিউ — ডেমো।", "Design preview — demo.") + '</strong> ' +
          L("এখানে এডিট করে দেখতে পারবেন, কিন্তু কিছুই সেভ বা লাইভ হবে না। আসল পরিবর্তনের জন্য লগইন করুন।",
            "You can try editing here, but nothing is saved or published. Log in to make real changes.") + '</span></div>';
        h += '<div class="tc-layout"><div id="tcPreview">' + tcHomeHTML() + '</div>' +
          '<aside class="tc-editor' + (tcEdit ? " open" : "") + '" id="tcEditor" aria-label="' + esc(L("থিম এডিটর", "Theme editor")) + '">' + tcEditorHTML() + '</aside></div>';
        setTimeout(czPaintStatus, 0);
        return h;
      }
      function czSnapshot(){
        var cfg = vbClone(czState);
        cfg.products_snapshot = vbClone(czProducts);
        cfg.categories_snapshot = vbClone(czCats);
        cfg.tips_snapshot = vbClone(czTips || TIPS);
        var meta = {};
        czProducts.forEach(function(p){
          meta[String(p.sku || p.id)] = { featured: !!p.featured, trending: !!p.trending, badge: p.badge || "", rating: Number(p.rating) || 0, sizes: p.sizes || [], colours: p.colours || [] };
          meta[String(p.id)] = meta[String(p.sku || p.id)];
        });
        cfg.products_meta = meta;
        return cfg;
      }
      function czErrText(r){
        if (!r) return L("অজানা ত্রুটি", "Unknown error");
        var d = r.data || {};
        var msg = d.message || d.error_description || d.error || d.hint || r.raw || "";
        if (typeof msg !== "string") msg = JSON.stringify(msg);
        return ("HTTP " + (r.status || 0) + (msg ? " — " + msg.slice(0, 300) : "")).trim();
      }
      function czAiApi(method, path, body){
        var url = SETTINGS.order_system.functionsBaseUrl.replace(/\/$/, "") + "/ai-api" + path;
        var payload = body !== undefined ? JSON.stringify(body) : undefined;
        var headers = { "Authorization": "Bearer " + (adminToken || "") };
        if (payload !== undefined) headers["Content-Type"] = "application/json";
        return sbFetchCore(sbWithKey(url), { method: method, headers: headers, body: payload })
          .then(sbParse)
          .catch(function(err){ return { ok: false, status: 0, data: null, raw: String((err && err.message) || err) }; });
      }
      function czSaveDraft(){
        if (admPreview){ showToast(L("ডিজাইন প্রিভিউ — Draft সেভ করতে লগইন করুন।", "Design preview — log in to save a draft.")); return; }
        if (!adminToken){ showToast(L("আগে লগইন করুন।", "Log in first.")); return; }
        czStatus = { kind: "busy", msg: L("Draft সেভ হচ্ছে…", "Saving draft…") }; czPaintStatus();
        var cfg = czSnapshot();
        /* Keep status='published' so the public read policy keeps
           serving the current live value while the draft waits. */
        sbRest("POST", "site_content?on_conflict=key",
          { key: "vb_design", value: VB_DESIGN || cfg, draft_value: cfg, status: "published", updated_by: (adminUser && adminUser.email) || "admin" },
          { "Prefer": "resolution=merge-duplicates" })
        .then(function(r){
          if (r.ok){
            if (typeof vbAutoClear === "function") vbAutoClear("design");
            czStatus = { kind: "draft", msg: L("Draft Supabase-এ সেভ হয়েছে। Publish না করা পর্যন্ত লাইভ সাইট আগের মতোই থাকবে।", "Draft saved in Supabase. The live site stays as-is until you Publish.") };
          } else {
            czStatus = { kind: "error", msg: L("Draft সেভ হয়নি: ", "Draft was NOT saved: ") + czErrText(r) + L(" — পরিবর্তন এই পেজেই আছে, হারায়নি।", " — your edits are still on this page.") };
          }
          czPaintStatus();
        })
        .catch(function(err){
          czStatus = { kind: "error", msg: L("Draft সেভ হয়নি: ", "Draft was NOT saved: ") + String((err && err.message) || err) };
          czPaintStatus();
        });
      }
      function czPublishProducts(){
        var jobs = czProducts.map(function(p){
          var sku = p.sku || ("VB-" + String(p.id).replace(/[^a-zA-Z0-9-]/g, "-").toUpperCase());
          var row = {
            sku: sku, name_bn: p.name_bn, name_en: p.name_en,
            description_bn: p.desc_bn || null, description_en: p.desc_en || null,
            category: p.cat, price: Number(p.price) || 0,
            compare_at_price: p.old_price ? Number(p.old_price) : null,
            stock_quantity: Math.max(0, parseInt(p.stock, 10) || 0),
            image_url: (p.img && p.img.indexOf("data:") !== 0) ? p.img : (p.img || null),
            is_active: p.active !== false
          };
          if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(p.id))) row.id = p.id;
          row.deleted_at = null;
          return sbRest("POST", "products?on_conflict=sku", row, { "Prefer": "resolution=merge-duplicates" })
            .then(function(r){
              if (r.ok) return { ok: true, name: p.name_en, err: "" };
              var row2 = Object.assign({}, row); delete row2.deleted_at;
              return sbRest("POST", "products?on_conflict=sku", row2, { "Prefer": "resolution=merge-duplicates" })
                .then(function(r2){ return { ok: r2.ok, name: p.name_en, err: r2.ok ? "" : czErrText(r2) }; });
            })
            .catch(function(e){ return { ok: false, name: p.name_en, err: String((e && e.message) || e) }; });
        });
        czDeletedSkus.forEach(function(sku){
          jobs.push(sbRest("PATCH", "products?sku=eq." + encodeURIComponent(sku), { is_active: false, deleted_at: new Date().toISOString() })
            .then(function(r){ return r.ok ? r : sbRest("PATCH", "products?sku=eq." + encodeURIComponent(sku), { is_active: false }); })
            .then(function(r){ return { ok: r.ok, name: sku, err: r.ok ? "" : czErrText(r) }; })
            .catch(function(e){ return { ok: false, name: sku, err: String((e && e.message) || e) }; }));
        });
        return Promise.all(jobs);
      }
      function czPublishCats(){
        var rows = czCats.map(function(c, i){
          return { slug: c.slug, name_bn: c.name_bn, name_en: c.name_en, image_url: c.img || null, sort_order: i + 1, is_active: c.active !== false };
        });
        var up = rows.length
          ? sbRest("POST", "categories?on_conflict=slug", rows, { "Prefer": "resolution=merge-duplicates" })
          : Promise.resolve({ ok: true });
        return up.then(function(r){
          if (!r.ok || !czDeletedCats.length) return r;
          return Promise.all(czDeletedCats.map(function(slug){
            return sbRest("PATCH", "categories?slug=eq." + encodeURIComponent(slug), { is_active: false, deleted_at: new Date().toISOString() })
              .then(function(r){ return r.ok ? r : sbRest("PATCH", "categories?slug=eq." + encodeURIComponent(slug), { is_active: false }); });
          })).then(function(rs){
            var bad = rs.filter(function(x){ return !x.ok; })[0];
            return bad || { ok: true };
          });
        }).catch(function(e){ return { ok: false, status: 0, raw: String((e && e.message) || e) }; });
      }
      function czPublishSettings(){
        var sh = czState.shop;
        sh.delivery_charge_home_district = deliveryRate(sh.delivery_charge_home_district, 60);
        sh.delivery_charge_other_district = deliveryRate(sh.delivery_charge_other_district, 135);
        delete sh.delivery_charge; delete sh.del_in; delete sh.del_out;
        if (sh.delivery_note && typeof sh.delivery_note === "object"){
          sh.delivery_note = { bn: scrubDeliveryNoteText(sh.delivery_note.bn, true), en: scrubDeliveryNoteText(sh.delivery_note.en, false) };
        }
        var rows = [
          { key: "delivery_charge_home_district", value: sh.delivery_charge_home_district, is_public: true },
          { key: "delivery_charge_other_district", value: sh.delivery_charge_other_district, is_public: true },
          { key: "shop_whatsapp", value: sh.whatsapp || "", is_public: true },
          { key: "shop_facebook", value: sh.facebook || "", is_public: true },
          { key: "fb_pixel_id", value: sh.fb_pixel_id || "", is_public: true },
          { key: "ga_measurement_id", value: sh.ga_measurement_id || "", is_public: true },
          { key: "bkash_number", value: sh.bkash_number || "", is_public: true },
          { key: "nagad_number", value: sh.nagad_number || "", is_public: true },
          { key: "site_name", value: (sh.site_name && (sh.site_name.en || sh.site_name.bn)) || "", is_public: true },
          { key: "site_name_bn", value: (sh.site_name && sh.site_name.bn) || "", is_public: true },
          { key: "site_name_en", value: (sh.site_name && sh.site_name.en) || "", is_public: true },
          { key: "browser_title", value: sh.browser_title || {}, is_public: true },
          { key: "delivery_note", value: sh.delivery_note || {}, is_public: true },
          { key: "footer_creator", value: (sh.credits && sh.credits.creator) || {}, is_public: true },
          { key: "footer_ceo", value: (sh.credits && sh.credits.ceo) || {}, is_public: true },
          { key: "footer_extra_label", value: (sh.credits && sh.credits.extra_label) || {}, is_public: true },
          { key: "footer_extra_name", value: (sh.credits && sh.credits.extra_name) || {}, is_public: true },
          { key: "shop_address", value: sh.address || {}, is_public: true }
        ];
        return sbRest("POST", "shop_settings?on_conflict=key", rows, { "Prefer": "resolution=merge-duplicates" })
          .catch(function(e){ return { ok: false, status: 0, raw: String((e && e.message) || e) }; });
      }
      function czPublish(){
        if (admPreview){ showToast(L("ডিজাইন প্রিভিউ — Publish করতে লগইন করুন।", "Design preview — log in to publish.")); return; }
        if (!adminToken){ showToast(L("আগে লগইন করুন।", "Log in first.")); return; }
        czStatus = { kind: "busy", msg: L("Publish হচ্ছে — ডিজাইন, পণ্য, ক্যাটাগরি ও সেটিংস লাইভ করা হচ্ছে…", "Publishing — design, products, categories and settings going live…") };
        czPaintStatus();
        var cfg = czSnapshot();
        var cfgBefore = VB_DESIGN ? vbClone(VB_DESIGN) : null;
        var problems = [];
        sbRest("POST", "site_content?on_conflict=key",
          { key: "vb_design", value: cfg, draft_value: null, status: "published", updated_by: (adminUser && adminUser.email) || "admin" },
          { "Prefer": "resolution=merge-duplicates" })
        .then(function(r){
          if (r.ok) return { ok: true };
          /* site_content writes are service-role only under RLS, so
             fall back to the ai-api function with the admin JWT —
             it is built exactly for this and logs the change. */
          return czAiApi("PUT", "/content/vb_design", { value: cfg }).then(function(r2){
            if (!r2.ok) return { ok: false, err: czErrText(r) + " | ai-api: " + czErrText(r2) };
            return czAiApi("POST", "/content/vb_design/publish").then(function(r3){
              return r3.ok ? { ok: true } : { ok: false, err: "ai-api publish: " + czErrText(r3) };
            });
          });
        })
        .catch(function(e){ return { ok: false, err: String((e && e.message) || e) }; })
        .then(function(designRes){
          if (!designRes.ok) problems.push(L("ডিজাইন: ", "Design: ") + designRes.err);
          return czPublishProducts();
        })
        .then(function(prodRes){
          prodRes.filter(function(x){ return !x.ok; }).forEach(function(x){
            problems.push(L("পণ্য “", "Product “") + x.name + "”: " + x.err);
          });
          return czPublishCats();
        })
        .then(function(catRes){
          if (!catRes.ok) problems.push(L("ক্যাটাগরি: ", "Categories: ") + czErrText(catRes));
          return czPublishSettings();
        })
        .then(function(setRes){
          if (!setRes.ok) problems.push(L("শপ সেটিংস: ", "Shop settings: ") + czErrText(setRes));
          if (problems.length){
            czStatus = { kind: "error", msg: L("সবকিছু লাইভ হয়নি — ", "Not everything went live — ") + problems.join(" · ") + L(" পরিবর্তন এই পেজে অসেভড হিসেবেই আছে।", " Your edits remain unsaved on this page.") };
          } else {
            czStatus = { kind: "published", msg: L("ডিজাইন, পণ্য, ক্যাটাগরি ও শপ অপশন লাইভ ওয়েবসাইটে Publish হয়েছে।", "Design, products, categories and shop options are now live on the website.") };
            czDeletedSkus = []; czDeletedCats = []; czBaseSig = JSON.stringify(cfg);
            if (typeof vbAutoClear === "function") vbAutoClear("design");
            if (typeof vbRevision === "function") vbRevision("design", "vb_design", "publish", cfgBefore, cfg);
            if (czState.shop && czState.shop.address && typeof czState.shop.address === "object"){
              SETTINGS.shop_address_bn = czState.shop.address.bn || "";
              SETTINGS.shop_address_en = czState.shop.address.en || "";
              dynAddrFromSettings = true;
              if (typeof vbPaintShopAddress === "function") vbPaintShopAddress();
            }
            vbApplyDesignToStorefront(vbClone(cfg));
            if (typeof dynRefresh === "function") dynRefresh(true);
          }
          czPaintStatus();
        })
        .catch(function(err){
          czStatus = { kind: "error", msg: L("Publish হয়নি: ", "Publish failed: ") + String((err && err.message) || err) };
          czPaintStatus();
        });
      }
      function czReadImage(file, cb, maxPx){
        if (!file) return;
        var rd = new FileReader();
        rd.onload = function(){
          var img = new Image();
          img.onload = function(){
            var max = maxPx || 900, w = img.width, h = img.height;
            if (w > max || h > max){ var k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
            var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
            var ctx = cv.getContext("2d");
            ctx.drawImage(img, 0, 0, w, h);
            cb(cv.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85));
          };
          img.onerror = function(){ cb(String(rd.result)); };
          img.src = String(rd.result);
        };
        rd.readAsDataURL(file);
      }

      /* ============================================================
         AUTO-OPTIMIZE PRODUCT IMAGE UPLOAD (2026-12-22)
         Admin product editor photo -> optimized in the browser ->
         Supabase Storage bucket `product-images`:
           <sku>-<timestamp>.webp       full, max 1200px, q0.82
           <sku>-<timestamp>-600.webp   card, max 600px,  q0.82
         (JPEG when the browser cannot encode WebP.) Only the full
         public URL is stored in the product's image_url; the card
         URL is derived from the name (see 01-settings-and-data.js).
         Design Preview / no admin token / upload failure keeps the
         old inline data-URL behaviour with a clear note, so a photo
         is never silently lost and product save never breaks.
         ============================================================ */
      var vbProdImgUploading = false;
      function vbProdImgSlug(sku, name){
        var base = String(sku || "").trim() || String(name || "").trim() || "product";
        var slug = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
        return slug || "product";
      }
      function vbProdImgFileNames(sku, name, ts, ext){
        var stem = vbProdImgSlug(sku, name) + "-" + ts;
        return { stem: stem, full: stem + "." + ext, card: stem + "-600." + ext };
      }
      function vbProdImgPublicUrl(path){
        return sbBase() + "/storage/v1/object/public/product-images/" + path;
      }
      function vbDecodeImageFile(file){
        return new Promise(function(resolve, reject){
          var url = null;
          try { url = URL.createObjectURL(file); } catch(e){}
          var img = new Image();
          img.onload = function(){ resolve({ img: img, url: url }); };
          img.onerror = function(){
            if (url) { try { URL.revokeObjectURL(url); } catch(e){} }
            reject(new Error(L("ছবিটি পড়া যায়নি — অন্য ছবি দিন।", "Could not read that photo — try another image.")));
          };
          if (url) img.src = url;
          else {
            var rd = new FileReader();
            rd.onload = function(){ img.src = String(rd.result); };
            rd.onerror = function(){ reject(new Error(L("ছবিটি পড়া যায়নি — অন্য ছবি দিন।", "Could not read that photo — try another image."))); };
            rd.readAsDataURL(file);
          }
        });
      }
      function vbCanvasToBlob(cv, type, quality){
        return new Promise(function(resolve){
          if (cv.toBlob){
            try {
              cv.toBlob(function(blob){ resolve(blob || null); }, type, quality);
              return;
            } catch(e){}
          }
          try {
            var dataUrl = cv.toDataURL(type, quality);
            var parts = String(dataUrl).split(",");
            var mime = (parts[0].match(/:(.*?);/) || [])[1] || type;
            var bin = atob(parts[1] || "");
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            resolve(new Blob([arr], { type: mime }));
          } catch(e){ resolve(null); }
        });
      }
      /* One decoded photo -> one optimized blob at maxPx.
         WebP q0.82 first; JPEG q0.85 (white background, so PNG
         transparency does not turn black) when WebP encode is
         unsupported or comes back as another type. */
      function vbEncodeOptimized(img, maxPx){
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) return Promise.reject(new Error(L("ছবিটি পড়া যায়নি — অন্য ছবি দিন।", "Could not read that photo — try another image.")));
        if (w > maxPx || h > maxPx){
          var k = maxPx / Math.max(w, h);
          w = Math.max(1, Math.round(w * k));
          h = Math.max(1, Math.round(h * k));
        }
        function draw(whiteBg){
          var cv = document.createElement("canvas");
          cv.width = w; cv.height = h;
          var ctx = cv.getContext("2d");
          if (whiteBg){ ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
          ctx.drawImage(img, 0, 0, w, h);
          return cv;
        }
        return vbCanvasToBlob(draw(false), "image/webp", 0.82).then(function(blob){
          if (blob && blob.type === "image/webp")
            return { blob: blob, width: w, height: h, type: "image/webp", ext: "webp" };
          return vbCanvasToBlob(draw(true), "image/jpeg", 0.85).then(function(jpg){
            if (!jpg) throw new Error(L("ছবি optimize করা যায়নি।", "Could not optimize that photo."));
            return { blob: jpg, width: w, height: h, type: "image/jpeg", ext: "jpg" };
          });
        });
      }
      function vbOptimizeProductImages(file){
        return vbDecodeImageFile(file).then(function(dec){
          return Promise.all([
            vbEncodeOptimized(dec.img, 1200),
            vbEncodeOptimized(dec.img, 600)
          ]).then(function(pair){
            if (dec.url) { try { URL.revokeObjectURL(dec.url); } catch(e){} }
            return { full: pair[0], card: pair[1] };
          }, function(err){
            if (dec.url) { try { URL.revokeObjectURL(dec.url); } catch(e){} }
            throw err;
          });
        });
      }
      function vbStorageUploadProductImage(path, blob){
        var url = sbBase() + "/storage/v1/object/product-images/" + path;
        var headers = {
          "apikey": SETTINGS.order_system.supabaseAnonKey,
          "Authorization": "Bearer " + adminToken,
          "Content-Type": blob.type,
          "x-upsert": "true",
          "cache-control": "public, max-age=31536000, immutable"
        };
        var req = (typeof sbFetchCore === "function")
          ? sbFetchCore(url, { method: "POST", headers: headers, body: blob })
          : fetch(url, { method: "POST", headers: headers, body: blob });
        return req.then(function(res){
          if (res.ok) return true;
          return res.text().then(function(t){
            var detail = "";
            try { var d = JSON.parse(t); detail = d.message || d.error || ""; } catch(e){}
            throw new Error("HTTP " + res.status + (detail ? " — " + detail : ""));
          });
        });
      }
      /* Optimize + upload both sizes. Resolves {url, cardUrl, full,
         card, cardFailed}. Rejects when the full upload cannot
         happen (preview / no token / network / storage error) so
         the caller can fall back to the inline data URL. A failed
         CARD upload alone does not reject: the full URL is stored
         and cards fall back to it on error. */
      function vbUploadProductPhoto(file, sku, name){
        if (admPreview || !adminToken){
          var noAuth = new Error(admPreview ? "design-preview" : "no-admin-token");
          noAuth.code = admPreview ? "preview" : "no-token";
          return Promise.reject(noAuth);
        }
        return vbOptimizeProductImages(file).then(function(opt){
          var names = vbProdImgFileNames(sku, name, Date.now(), opt.full.ext);
          /* Full and card share one stem for the naming contract;
             both encodes use the same format in practice, but the
             card name carries its own extension just in case. */
          var cardPath = names.stem + "-600." + opt.card.ext;
          return Promise.all([
            vbStorageUploadProductImage(names.full, opt.full.blob).then(
              function(){ return { ok: true }; },
              function(err){ return { ok: false, err: err }; }),
            vbStorageUploadProductImage(cardPath, opt.card.blob).then(
              function(){ return { ok: true }; },
              function(err){ return { ok: false, err: err }; })
          ]).then(function(results){
            if (!results[0].ok) throw results[0].err;
            return {
              url: vbProdImgPublicUrl(names.full),
              cardUrl: vbProdImgPublicUrl(cardPath),
              full: opt.full, card: opt.card,
              cardFailed: !results[1].ok
            };
          });
        });
      }
      function vbProdImgStatus(kind, msg){
        var el = document.getElementById("pfImgStatus");
        if (!el) return;
        el.textContent = msg;
        el.className = "profit-note pf-img-status" + (kind ? " is-" + kind : "");
      }
      function vbProdImgSetBusy(busy){
        vbProdImgUploading = !!busy;
        document.querySelectorAll('[data-act="prod-save"]').forEach(function(btn){
          btn.disabled = !!busy;
          if (busy) btn.textContent = L("ছবি upload হচ্ছে…", "Uploading photo…");
        });
        var fileEl = document.getElementById("pfImgFile");
        if (fileEl) fileEl.disabled = !!busy;
      }
      function vbProdImgKb(bytes){
        return Math.max(1, Math.round((bytes || 0) / 1024)) + " KB";
      }
      /* Product editor file-select handler. Never loses the photo:
         optimized upload when signed in, inline data URL otherwise,
         with the reason shown under the file input either way. */
      function vbHandleProductPhotoFile(file){
        if (!file || vbProdImgUploading) return;
        if (file.type && file.type.indexOf("image/") !== 0){
          vbProdImgStatus("warn", L("এটি ছবির ফাইল নয় — JPG, PNG বা WebP ছবি দিন।", "That is not an image file — choose a JPG, PNG or WebP photo."));
          return;
        }
        if (file.size && file.size > 30 * 1024 * 1024){
          vbProdImgStatus("warn", L("ছবিটি অনেক বড় (30 MB-এর বেশি) — ছোট ছবি দিন।", "That photo is too large (over 30 MB) — choose a smaller one."));
          return;
        }
        var skuEl = document.getElementById("pfSku");
        var nameEl = document.getElementById("pfNameEn");
        var sku = skuEl ? skuEl.value.trim() : "";
        var name = nameEl ? nameEl.value.trim() : "";
        vbProdImgSetBusy(true);
        vbProdImgStatus("busy", L("ছবি optimize করে upload হচ্ছে…", "Optimizing and uploading photo…"));
        function finish(){
          vbProdImgSetBusy(false);
          document.querySelectorAll('[data-act="prod-save"]').forEach(function(btn){
            btn.disabled = false;
            btn.textContent = (typeof admProdEdit !== "undefined" && admProdEdit === "new")
              ? L("পণ্য যোগ করুন", "Add product") : L("আপডেট করুন", "Update product");
          });
        }
        function applyValue(value){
          var imgEl = document.getElementById("pfImg");
          if (imgEl) imgEl.value = value;
          if (typeof paintAdmProdPreview === "function") paintAdmProdPreview();
          if (typeof vbAutoSchedule === "function") vbAutoSchedule("product");
          return !!imgEl;
        }
        function inlineFallback(reason){
          czReadImage(file, function(dataUrl){
            applyValue(dataUrl);
            vbProdImgStatus("warn", reason);
            finish();
          }, 1200);
        }
        vbUploadProductPhoto(file, sku, name).then(function(r){
          var applied = applyValue(r.url);
          var fmt = r.full.ext === "webp" ? "WebP" : "JPEG";
          vbProdImgStatus("ok",
            L("✓ ছবি optimize হয়ে upload হয়েছে — বড় version " + r.full.width + "px " + fmt + " (" + vbProdImgKb(r.full.blob.size) + "), card version " + r.card.width + "px (" + vbProdImgKb(r.card.blob.size) + ")। Save চাপলেই পণ্যে বসবে।",
              "✓ Photo optimized and uploaded — full " + r.full.width + "px " + fmt + " (" + vbProdImgKb(r.full.blob.size) + "), card " + r.card.width + "px (" + vbProdImgKb(r.card.blob.size) + "). Press Save to put it on the product.") +
            (r.cardFailed ? L(" (Card version upload হয়নি — card-এ বড় ছবিটাই দেখাবে।)", " (The card version did not upload — cards will show the full photo.)") : "") +
            (applied ? "" : L(" Editor বন্ধ হয়ে গেছে বলে URL-টি বসানো যায়নি — আবার editor খুলে ছবিটি বেছে নিন।", " The editor was closed, so the URL could not be filled in — reopen the editor and choose the photo again.")));
          finish();
        }).catch(function(err){
          if (err && err.code === "preview"){
            inlineFallback(L("Design Preview-তে upload হয় না — ছবিটি inline (data URL) হিসেবে বসেছে, কিছু সেভ হবে না। লগইন করে upload করলে optimize হয়ে storage-এ যাবে।",
              "Uploads do not run in Design Preview — the photo was placed inline (data URL) and nothing will be saved. Log in and upload to optimize it into storage."));
          } else if (err && err.code === "no-token"){
            inlineFallback(L("লগইন session পাওয়া যায়নি বলে upload হয়নি — ছবিটি inline (data URL) হিসেবে বসেছে যাতে হারিয়ে না যায়। আবার লগইন করে upload করলে optimize হয়ে storage-এ যাবে।",
              "No signed-in session was found, so the upload did not run — the photo was placed inline (data URL) so it is not lost. Sign in again and upload to optimize it into storage."));
          } else {
            inlineFallback(L("Upload হয়নি (" + String((err && err.message) || err) + ") — ছবিটি inline (data URL) হিসেবে বসেছে যাতে হারিয়ে না যায়, Save করা যাবে। পরে আবার upload চেষ্টা করুন।",
              "Upload failed (" + String((err && err.message) || err) + ") — the photo was placed inline (data URL) so it is not lost, and Save still works. Try uploading again later."));
          }
        });
      }


      /* ---------- API & AI Connection (admin) ---------- */
      var AI_API_BASE = "https://emrqjzazsrbmzhdnrdln.supabase.co/functions/v1/ai-api";
      var apiHealth = null;      /* {ok, text} */
      var apiChanges = null;     /* null = not loaded, [] = loaded empty */
      var apiChangesErr = "";
      var apiRollbackArm = "";
      function apiInstructionBlock(){
        return [
          "You can edit the live Viral Bazar website through its AI API.",
          "",
          "Base URL: " + AI_API_BASE,
          "Auth: send header  x-api-key: <the API key from secret settings>",
          "Never print, log, or share the API key.",
          "",
          "Read first:",
          "  GET /content            -> all live site content, products, banners,",
          "                             testimonials, pages, settings (public)",
          "  GET /changes            -> recent change history (needs content.read)",
          "",
          "Change page text / design (hero, announcement_bar, about, footer, vb_design):",
          "  PUT  /content/:key      body {\"value\": {\"bn\": {...}, \"en\": {...}}}",
          "                          -> saves a DRAFT, site does not change yet",
          "  POST /content/:key/publish -> makes the draft live",
          "",
          "Products:",
          "  POST /products          {sku, name_bn, name_en, category, price,",
          "                           compare_at_price, stock_quantity, image_url,",
          "                           description_bn, description_en, is_active}",
          "  PUT  /products/:id      partial fields to update",
          "  DELETE /products/:id    soft-delete (hides from shop)",
          "",
          "Also: CRUD /banners, /testimonials, /pages; PUT /settings/:key {\"value\": ...}",
          "Undo any change: POST /rollback/:change_id  (ids from GET /changes)",
          "",
          "Rules:",
          "- Always GET current content before changing it.",
          "- Keep Bangla (bn) and English (en) text in sync.",
          "- Prices are in taka (BDT). The delivery charge depends on the customer's district (Barishal district vs other districts) and is added at checkout — never feature a fixed delivery charge anywhere on the site.",
          "- After publishing, GET /content again to verify the change is live.",
          "- If a call returns 401/403, the key is wrong or lacks scope — stop and",
          "  tell the owner; do not retry with invented keys."
        ].join("\n");
      }
      function apiExamples(){
        return [
          { t: L("১) Hero লেখা বদলানো (draft → publish)", "1) Change hero text (draft → publish)"),
            code: "# Draft save\ncurl -X PUT " + AI_API_BASE + "/content/hero \\\n  -H \"x-api-key: YOUR_API_KEY\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"value\":{\"bn\":{\"title\":\"নতুন শিরোনাম\",\"subtitle\":\"সারা বাংলাদেশে ক্যাশ অন ডেলিভারি\"},\"en\":{\"title\":\"New headline\",\"subtitle\":\"Cash on delivery across Bangladesh\"}}}'\n\n# Publish (make it live)\ncurl -X POST " + AI_API_BASE + "/content/hero/publish \\\n  -H \"x-api-key: YOUR_API_KEY\"" },
          { t: L("২) নতুন পণ্য যোগ করা", "2) Add a new product"),
            code: "curl -X POST " + AI_API_BASE + "/products \\\n  -H \"x-api-key: YOUR_API_KEY\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"sku\":\"VB-HOME-100\",\"name_bn\":\"নতুন পণ্য\",\"name_en\":\"New Product\",\"category\":\"home\",\"price\":850,\"compare_at_price\":1100,\"stock_quantity\":30,\"image_url\":\"https://example.com/photo.jpg\",\"is_active\":true}'" },
          { t: L("৩) Publish করা", "3) Publish a draft"),
            code: "curl -X POST " + AI_API_BASE + "/content/vb_design/publish \\\n  -H \"x-api-key: YOUR_API_KEY\"" },
          { t: L("৪) History দেখা ও Rollback", "4) View history & rollback"),
            code: "# Recent changes\ncurl " + AI_API_BASE + "/changes \\\n  -H \"x-api-key: YOUR_API_KEY\"\n\n# Roll back one change (put the CHANGE_ID)\ncurl -X POST " + AI_API_BASE + "/rollback/CHANGE_ID \\\n  -H \"x-api-key: YOUR_API_KEY\"" }
        ];
      }
      function vApiConnect(){
        var scopes = [
          ["content.read", L("Content, product আর change log পড়তে পারে — কিছু বদলাতে পারে না।", "Read content, products and the change log — cannot change anything.")],
          ["content.write", L("Hero / banner / testimonial / page / design লেখা draft হিসেবে বদলাতে পারে।", "Edit hero / banner / testimonial / page / design as drafts.")],
          ["products.write", L("Product যোগ, এডিট ও বন্ধ (soft delete) করতে পারে।", "Add, edit and soft-delete products.")],
          ["settings.write", L("Shop settings (WhatsApp, delivery charge ইত্যাদি) বদলাতে পারে।", "Change shop settings (WhatsApp, delivery charges, etc.).")],
          ["publish", L("Draft live করতে আর rollback করতে পারে — সবচেয়ে শক্তিশালী scope।", "Publish drafts and roll back — the most powerful scope.")]
        ];
        var h = admPageHead(L("API ও AI কানেকশন", "API & AI Connection"),
          L("Muse বা অন্য যেকোনো AI-কে API key দিয়ে connect করলে সে কোডিং ছাড়াই লাইভ ওয়েবসাইট বদলাতে পারবে — draft, publish আর rollback সহ।", "Connect Muse or any other AI with an API key and it can change the live website without coding — with draft, publish and rollback."));
        h += '<div class="api-url"><code>' + AI_API_BASE + '</code>' +
          '<button type="button" class="adm-btn sm" data-act="api-copy" data-copy="' + esc(AI_API_BASE) + '">' + L("কপি করুন", "Copy") + '</button>' +
          '<button type="button" class="adm-btn ghost sm" data-act="api-health">' + L("Health check করুন", "Check health") + '</button></div>' +
          '<div class="api-health" id="apiHealth">' + (apiHealth
            ? (apiHealth.ok ? '<span class="ok">● ' + L("API live আছে", "API is live") + '</span> — ' : '<span class="bad">● ' + L("API এখনো live নয় / পৌঁছানো যায়নি", "API not live yet / unreachable") + '</span> — ') + esc(apiHealth.text)
            : L("Health check বাটনে চাপ দিলে API চালু আছে কিনা এখনই যাচাই হবে।", "Press Check health to verify right now whether the API is running.")) + '</div>';
        h += '<div class="adm-card cz-card"><h3>' + L("চালু করার ধাপ (একবারই করতে হবে)", "Activation steps (one time only)") + '</h3>' +
          '<ol class="api-steps">' +
          '<li>' + L("<strong>ধাপ ১ — SQL run করুন:</strong> Supabase dashboard-এ <strong>SQL Editor → New query</strong> খুলে <code>ai-api-extension.sql</code> file-এর পুরো লেখা paste করে <strong>Run</strong> চাপ দিন। এতে <code>ai_api_keys</code>, <code>change_log</code> আর <code>site_content</code> table তৈরি হবে।", "<strong>Step 1 — Run the SQL:</strong> In the Supabase dashboard open <strong>SQL Editor → New query</strong>, paste the full contents of <code>ai-api-extension.sql</code> and press <strong>Run</strong>. This creates the <code>ai_api_keys</code>, <code>change_log</code> and <code>site_content</code> tables.") + '</li>' +
          '<li>' + L("<strong>ধাপ ২ — Function deploy করুন:</strong> Supabase-এ <strong>Edge Functions → Deploy a new function → Via Editor</strong>, নাম দিন ঠিক <code>ai-api</code>, <code>supabase/functions/ai-api/index.ts</code> file-এর পুরো লেখা paste করুন, <strong>Verify JWT OFF</strong> করে <strong>Deploy</strong> চাপ দিন। (Verify JWT ON থাকলে API key দিয়ে ঢোকা যাবে না — 401 আসবে। Function নিজেই key check করে, তাই OFF রাখা safe।)", "<strong>Step 2 — Deploy the function:</strong> In Supabase go to <strong>Edge Functions → Deploy a new function → Via Editor</strong>, name it exactly <code>ai-api</code>, paste the full contents of <code>supabase/functions/ai-api/index.ts</code>, turn <strong>Verify JWT OFF</strong> and press <strong>Deploy</strong>. (With Verify JWT ON, API-key calls cannot get in — you would get 401. The function checks the key itself, so OFF is safe.)") + '</li>' +
          '<li>' + L("<strong>ধাপ ৩ — API key বানান:</strong> SQL Editor-এ নিচের query run করুন। Key-টা <strong>একবারই</strong> দেখাবে — copy করে AI tool-এর <strong>secret settings</strong>-এ রেখে দিন। কখনো chat, screenshot বা এই panel-এ key বসাবেন না।", "<strong>Step 3 — Create an API key:</strong> Run the query below in the SQL Editor. The key is shown <strong>only once</strong> — copy it into the AI tool's <strong>secret settings</strong>. Never paste the key in chat, a screenshot, or this panel.") + '</li>' +
          '</ol>' +
          '<pre class="api-code">select public.create_ai_api_key(\n  \'claude-main\',\n  array[\'content.read\',\'content.write\',\'products.write\',\'settings.write\',\'publish\'],\n  \'fardeeenmahamud@gmail.com\'\n);</pre>' +
          '<div style="margin-top:.6rem"><button type="button" class="adm-btn ghost sm" data-act="api-copy" data-copy="select public.create_ai_api_key(&#39;claude-main&#39;, array[&#39;content.read&#39;,&#39;content.write&#39;,&#39;products.write&#39;,&#39;settings.write&#39;,&#39;publish&#39;], &#39;fardeeenmahamud@gmail.com&#39;);">' + L("SQL কপি করুন", "Copy SQL") + '</button></div>' +
          '<div class="api-warn"><strong>' + L("Key = দোকানের চাবি।", "The key is your shop key.") + '</strong> ' +
          L("যার কাছে key, সে ওয়েবসাইট বদলাতে পারবে। এই panel কখনো আপনার আসল key দেখাবে না বা চাইবে না — key শুধু AI tool-এর secret settings-এ রাখুন। Database-এ শুধু key-র hash থাকে, আসল key না। Key বন্ধ করতে SQL Editor-এ: ", "Whoever holds the key can change the website. This panel never shows or asks for your real key — keep it only in the AI tool's secret settings. The database stores only a hash of the key. To disable a key, run in SQL Editor: ") +
          '<code class="api-inline-code">update public.ai_api_keys set is_active = false where name = \'claude-main\';</code></div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("Scope (permission) গুলো", "Scopes (permissions)") + '</h3>' +
          '<p class="cz-sub">' + L("প্রতিটি AI-র জন্য আলাদা key, দরকারমতো কম permission দিয়ে বানাতে পারেন — যেমন শুধু পড়ার জন্য array[\'content.read\']।", "Make a separate key per AI with only the permissions it needs — e.g. array['content.read'] for read-only.") + '</p>' +
          scopes.map(function(s){ return '<div class="api-scope"><code>' + s[0] + '</code><span>' + s[1] + '</span></div>'; }).join("") + '</div>';
        h += '<div class="adm-card cz-card"><h3>' + L("AI-কে দেওয়ার instruction (copy-paste)", "Instruction to give the AI (copy-paste)") + '</h3>' +
          '<p class="cz-sub">' + L("এই block-টা copy করে Muse বা অন্য যেকোনো AI-কে দিলে সে বুঝবে কীভাবে ওয়েবসাইট বদলাতে হয়। Key এখানে লেখা নেই — key আলাদা করে AI tool-এর secret settings-এ দিন।", "Copy this block into Muse or any other AI and it will know how to edit the website. The key is not in here — give it separately via the AI tool's secret settings.") + '</p>' +
          '<pre class="api-code" id="apiInstr">' + esc(apiInstructionBlock()) + '</pre>' +
          '<div style="margin-top:.7rem"><button type="button" class="adm-btn" data-act="api-copy-instr">' + L("Instruction কপি করুন", "Copy instruction") + '</button></div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("Example request গুলো", "Example requests") + '</h3>' +
          '<p class="cz-sub">' + L("YOUR_API_KEY-এর জায়গায় আসল key বসবে নিজের computer / AI tool-এ — chat-এ নয়।", "Replace YOUR_API_KEY with the real key on your own computer / AI tool — never in chat.") + '</p>' +
          apiExamples().map(function(ex, i){
            return '<p style="font-weight:700;color:#0A1830;margin:1rem 0 0">' + ex.t + '</p>' +
              '<pre class="api-code" id="apiEx' + i + '">' + esc(ex.code) + '</pre>' +
              '<div style="margin-top:.5rem"><button type="button" class="adm-btn ghost sm" data-act="api-copy-ex" data-i="' + i + '">' + L("কপি করুন", "Copy") + '</button></div>';
          }).join("") + '</div>';
        h += '<div class="adm-card cz-card"><h3>' + L("পরিবর্তনের history ও Rollback", "Change history & rollback") + '</h3>' +
          '<p class="cz-sub">' + L("AI বা admin কে, কখন, কী বদলেছে — change_log থেকে। ভুল হলে এক click-এ আগের অবস্থায় ফেরা যাবে।", "Who changed what and when — from change_log. Roll back any change in one click.") + '</p>' +
          '<button type="button" class="adm-btn ghost sm" data-act="api-changes">' + L("History লোড করুন", "Load history") + '</button>' +
          '<div id="apiChanges">' + apiChangesHTML() + '</div></div>';
        return h;
      }
      function apiChangesHTML(){
        if (admPreview){
          return '<div class="chg-row"><span class="chg-mid"><strong>vb_design — publish</strong><span>' + L("ডেমো ডেটা — আসল history দেখতে লগইন করুন।", "Demo data — log in to see the real history.") + '</span></span></div>' +
            '<div class="chg-row"><span class="chg-mid"><strong>hero — update</strong><span>' + L("ডেমো ডেটা", "Demo data") + '</span></span></div>';
        }
        if (apiChanges === null) return apiChangesErr ? '<p class="api-health"><span class="bad">' + esc(apiChangesErr) + '</span></p>' : "";
        if (!apiChanges.length) return '<p class="api-health">' + L("এখনো কোনো পরিবর্তনের history নেই।", "No changes recorded yet.") + '</p>';
        return apiChanges.map(function(c){
          var id = c.id || c.change_id || "";
          var when = c.created_at ? fmtDate(c.created_at) : "";
          return '<div class="chg-row"><span class="chg-mid"><strong>' + esc((c.entity_type || "") + " · " + (c.entity_id || "") + " — " + (c.action || "")) + '</strong>' +
            '<span>' + esc([c.actor || "", when].filter(Boolean).join(" · ")) + '</span></span>' +
            (id ? '<button type="button" class="adm-btn ' + (apiRollbackArm === String(id) ? "red" : "ghost") + ' sm" data-act="api-rollback" data-id="' + esc(id) + '">' +
              (apiRollbackArm === String(id) ? L("নিশ্চিত? আবার চাপুন", "Sure? Press again") : L("Rollback", "Rollback")) + '</button>' : "") +
            '</div>';
        }).join("");
      }
      function apiCopyText(text, btn){
        function done(){ showToast(L("কপি হয়েছে", "Copied")); if (btn){ var old = btn.textContent; btn.textContent = L("কপি হয়েছে ✓", "Copied ✓"); setTimeout(function(){ btn.textContent = old; }, 1600); } }
        if (navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(text).then(done).catch(function(){ apiCopyFallback(text); done(); });
        } else { apiCopyFallback(text); done(); }
      }
      function apiCopyFallback(text){
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch(e){}
        ta.remove();
      }
      function apiCheckHealth(){
        var el = document.getElementById("apiHealth");
        if (el) el.textContent = L("যাচাই হচ্ছে…", "Checking…");
        sbFetchCore(AI_API_BASE + "/health", { method: "GET" }).then(sbParse).then(function(r){
          var body = r.data ? JSON.stringify(r.data).slice(0, 220) : (r.raw || "").slice(0, 220);
          apiHealth = { ok: r.ok, text: "HTTP " + r.status + (body ? " — " + body : "") +
            (r.ok ? "" : L("। Function deploy হয়েছে কিনা আর Verify JWT OFF আছে কিনা দেখুন।", ". Check the function is deployed and Verify JWT is OFF.")) };
          if (adminIsOpen() && admView === "api") renderAdmView();
        }).catch(function(err){
          apiHealth = { ok: false, text: String((err && err.message) || err) + L(" — এই browser/frame থেকে সরাসরি পৌঁছানো যাচ্ছে না, অথবা function এখনো deploy হয়নি।", " — unreachable from this browser/frame, or the function is not deployed yet.") };
          if (adminIsOpen() && admView === "api") renderAdmView();
        });
      }
      function apiLoadChanges(){
        if (admPreview){ showToast(L("ডিজাইন প্রিভিউ — আসল history দেখতে লগইন করুন।", "Design preview — log in to see real history.")); return; }
        apiChangesErr = "";
        var el = document.getElementById("apiChanges");
        if (el) el.innerHTML = '<p class="api-health">' + L("লোড হচ্ছে…", "Loading…") + '</p>';
        czAiApi("GET", "/changes?limit=20").then(function(r){
          var rows = r.data && (r.data.data || r.data.changes || r.data);
          if (r.ok && Array.isArray(rows)){ apiChanges = rows; }
          else {
            return sbRest("GET", "change_log?select=*&order=created_at.desc&limit=20").then(function(r2){
              if (r2.ok && Array.isArray(r2.data)) apiChanges = r2.data;
              else { apiChanges = null; apiChangesErr = L("History পড়া যায়নি: ", "Could not read history: ") + czErrText(r) + " | change_log: " + czErrText(r2) + L(" — ai-api function deploy ও SQL run হয়েছে কিনা দেখুন।", " — check the ai-api function is deployed and the SQL was run."); }
            });
          }
        }).catch(function(err){
          apiChanges = null;
          apiChangesErr = L("History পড়া যায়নি: ", "Could not read history: ") + String((err && err.message) || err);
        }).then(function(){
          if (adminIsOpen() && admView === "api") renderAdmView();
        });
      }
      function apiRollback(id){
        if (admPreview){ showToast(L("ডিজাইন প্রিভিউ — Rollback করতে লগইন করুন।", "Design preview — log in to roll back.")); return; }
        if (apiRollbackArm !== String(id)){ apiRollbackArm = String(id); renderAdmView(); return; }
        apiRollbackArm = "";
        czAiApi("POST", "/rollback/" + encodeURIComponent(id)).then(function(r){
          if (r.ok){
            showToast(L("Rollback হয়েছে — আগের অবস্থা ফিরে এসেছে।", "Rolled back — previous state restored."));
            apiChanges = null;
            if (typeof dynRefresh === "function") dynRefresh(true);
          } else {
            showToast(L("Rollback হয়নি: ", "Rollback failed: ") + czErrText(r));
          }
          if (adminIsOpen() && admView === "api") renderAdmView();
        });
      }


      /* ---------- Visual Customizer / API actions ---------- */
      function czSyncAdmProducts(){
        admProducts = czProducts.map(function(p){
          return { id: p.id, sku: p.sku, name_bn: p.name_bn, name_en: p.name_en, desc_bn: p.desc_bn || "", desc_en: p.desc_en || "", price: p.price, old_price: p.old_price, stock: p.stock, active: p.active !== false, cat: p.cat, brand: p.brand || "", img: p.img, badge: p.badge || "", featured: !!p.featured, trending: !!p.trending, sizes: p.sizes || [], colours: p.colours || [] };
        });
      }
      function czHandleClick(act, el){
        if (act.indexOf("tc-") === 0){
          czInit(false);
          if (act === "tc-edit"){
            var tcKey = el.getAttribute("data-key") || "";
            if (tcKey.indexOf("product:") === 0){
              czSyncAdmProducts();
              openAdmProdEditor(tcKey.slice(8), "theme");
              return true;
            }
            if (tcKey.indexOf("team:") === 0){
              admTeamEdit = tcKey.slice(5);
              admTeamErr = "";
              loadAdmTeam(false);
            }
            tcEdit = tcKey;
            renderAdmView();
            var ed = document.getElementById("tcEditor");
            if (ed && window.innerWidth > 1179) ed.scrollIntoView({ behavior: "smooth", block: "nearest" });
            var first = ed ? ed.querySelector("input,textarea,select") : null;
            if (first && window.innerWidth > 1179) first.focus({ preventScroll: true });
            return true;
          }
          if (act === "tc-close"){ tcEdit = ""; renderAdmView(); return true; }
          if (act === "tc-lang"){ tcLang = el.getAttribute("data-lang") || ""; renderAdmView(); return true; }
          if (act === "tc-logo-remove"){
            czState.design.logo = "";
            czMarkUnsaved(); renderAdmView();
            showToast(L("লোগো সরানো হয়েছে — ডিফল্ট লোগো দেখাবে। Publish করলে লাইভ হবে।", "Logo removed — the default logo will show. Publish to go live."));
            return true;
          }
          return false;
        }
        if (act.indexOf("cz-") !== 0 && act.indexOf("api-") !== 0) return false;
        czInit(false);
        if (act === "cz-tab"){ czTab = el.getAttribute("data-tab"); renderAdmView(); return true; }
        if (act === "cz-preset"){
          var p = VB_PRESETS[parseInt(el.getAttribute("data-i"), 10)];
          if (p){ czState.design.primary = p.primary; czState.design.accent = p.accent; czState.design.bg = p.bg; czState.design.text = p.text; czMarkUnsaved(); renderAdmView(); }
          return true;
        }
        if (act === "cz-sec-up" || act === "cz-sec-down"){
          var i = parseInt(el.getAttribute("data-i"), 10);
          var j = act === "cz-sec-up" ? i - 1 : i + 1;
          if (j >= 0 && j < czState.sections.length){
            var tmp = czState.sections[i]; czState.sections[i] = czState.sections[j]; czState.sections[j] = tmp;
            czMarkUnsaved(); renderAdmView();
          }
          return true;
        }
        if (act === "cz-sec-eye"){
          var si = parseInt(el.getAttribute("data-i"), 10);
          if (czState.sections[si]){ czState.sections[si].visible = czState.sections[si].visible === false; czMarkUnsaved(); renderAdmView(); }
          return true;
        }
        if (act === "cz-reset"){
          czState = vbDesignDefaults();
          czProducts = czSeedProducts(); czCats = czSeedCats(); czTips = czSeedTips();
          czProdEdit = null; czCatEdit = null;
          czMarkUnsaved(); renderAdmView();
          showToast(L("ডিফল্ট ডিজাইনে ফিরিয়ে আনা হয়েছে (Publish না করা পর্যন্ত লাইভ বদলাবে না)।", "Reset to the default design (live site unchanged until Publish)."));
          return true;
        }
        if (act === "cz-hero-add-url"){
          var urlIn = document.getElementById("czHeroUrl");
          var url = urlIn ? urlIn.value.trim() : "";
          var hlist = czEnsureHeroPhotos();
          if (!url || !vbValidUrl(url, true)){ showToast(L("সঠিক ছবির URL দিন, যেমন https://…", "Enter a valid image URL, e.g. https://…")); return true; }
          if (hlist.indexOf(url) > -1){ showToast(L("এই ফটোটি আগেই যোগ করা আছে।", "That photo is already added.")); return true; }
          if (hlist.length >= 10){ showToast(L("সর্বোচ্চ ১০টি হিরো ফটো রাখা যাবে।", "Up to 10 hero photos can be kept.")); return true; }
          hlist.push(url);
          czState.design.hero_photo = hlist[0] || "";
          czMarkUnsaved(); renderAdmView();
          showToast(L("হিরো ফটো যোগ হয়েছে — Publish করলে লাইভ স্লাইডে আসবে।", "Hero photo added — Publish to put it in the live slide."));
          return true;
        }
        if (act === "cz-hero-del" || act === "cz-hero-up" || act === "cz-hero-down"){
          var hlist2 = czEnsureHeroPhotos();
          var hi = parseInt(el.getAttribute("data-i"), 10);
          if (hi >= 0 && hi < hlist2.length){
            if (act === "cz-hero-del") hlist2.splice(hi, 1);
            else {
              var hj = act === "cz-hero-up" ? hi - 1 : hi + 1;
              if (hj >= 0 && hj < hlist2.length){
                var htmp = hlist2[hi]; hlist2[hi] = hlist2[hj]; hlist2[hj] = htmp;
              }
            }
            czState.design.hero_photo = hlist2[0] || "";
            czMarkUnsaved(); renderAdmView();
          }
          return true;
        }
        if (act === "cz-hero-remove"){
          czState.design.hero_photos = [];
          czState.design.hero_photo = "";
          czMarkUnsaved(); renderAdmView();
          showToast(L("হিরো ফটো সরানো হয়েছে — ডিফল্ট ছবি দেখাবে। Publish করলে লাইভ হবে।", "Hero photo removed — the default visual will show. Publish to go live."));
          return true;
        }
        if (act === "cz-draft"){ czSaveDraft(); return true; }
        if (act === "cz-publish"){ czPublish(); return true; }
        if (act === "cz-prod-add"){ czSyncAdmProducts(); openAdmProdEditor("new", "customizer"); return true; }
        if (act === "cz-prod-edit"){ czSyncAdmProducts(); openAdmProdEditor(el.getAttribute("data-id"), "customizer"); return true; }
        if (act === "cz-prod-cancel"){ czProdEdit = null; renderAdmView(); return true; }
        if (act === "cz-prod-toggle"){
          var pt = czProducts.filter(function(x){ return String(x.id) === el.getAttribute("data-id"); })[0];
          if (pt){ pt.active = pt.active === false; czSyncAdmProducts(); czMarkUnsaved(); renderAdmView(); }
          return true;
        }
        if (act === "cz-prod-del"){
          var delP = czProducts.filter(function(x){ return String(x.id) === el.getAttribute("data-id"); })[0];
          if (delP && delP.sku) czDeletedSkus.push(delP.sku);
          czProducts = czProducts.filter(function(x){ return String(x.id) !== el.getAttribute("data-id"); });
          if (String(czProdEdit) === el.getAttribute("data-id")) czProdEdit = null;
          czSyncAdmProducts(); czMarkUnsaved(); renderAdmView();
          showToast(L("পণ্য তালিকা থেকে সরানো হয়েছে — Publish করলে লাইভ থেকেও যাবে।", "Product removed from the list — Publish to remove it live too."));
          return true;
        }
        if (act === "cz-cat-edit"){ czCatEdit = el.getAttribute("data-id"); renderAdmView(); return true; }
        if (act === "cz-cat-cancel"){ czCatEdit = null; renderAdmView(); return true; }
        if (act === "cz-cat-del"){
          var slug = el.getAttribute("data-id");
          if (czProducts.some(function(x){ return x.cat === slug; })){
            showToast(L("এই ক্যাটাগরিতে পণ্য আছে — আগে পণ্যগুলো অন্য ক্যাটাগরিতে নিন।", "Products use this category — move them first."));
            return true;
          }
          czCats = czCats.filter(function(c){ return c.slug !== slug; });
          czDeletedCats.push(slug);
          if (czCatEdit === slug) czCatEdit = null;
          czMarkUnsaved(); renderAdmView();
          return true;
        }
        if (act === "cz-cat-save"){
          var cg = function(id){ var n = document.getElementById(id); return n ? n.value.trim() : ""; };
          var cBn = cg("czcNameBn"), cEn = cg("czcNameEn");
          var cSlug = cg("czcSlug").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          if (!cBn && !cEn){ showToast(L("ক্যাটাগরির নাম দিন", "Enter a category name")); return true; }
          if (!cSlug) cSlug = (cEn || "category").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || ("cat-" + Date.now().toString(36));
          var dup = czCats.some(function(c){ return c.slug === cSlug && c.slug !== czCatEdit; });
          if (dup){ showToast(L("এই স্লাগের ক্যাটাগরি আগেই আছে", "A category with this slug already exists")); return true; }
          if (czCatEdit){
            var exc = czCats.filter(function(c){ return c.slug === czCatEdit; })[0];
            if (exc){
              if (exc.slug !== cSlug) czProducts.forEach(function(x){ if (x.cat === exc.slug) x.cat = cSlug; });
              exc.slug = cSlug; exc.name_bn = cBn || cEn; exc.name_en = cEn || cBn; exc.img = cg("czcImg");
            }
            czCatEdit = null;
            showToast(L("ক্যাটাগরি আপডেট হয়েছে (Draft-এ আছে)।", "Category updated (in draft)."));
          } else {
            czCats.push({ slug: cSlug, name_bn: cBn || cEn, name_en: cEn || cBn, img: cg("czcImg"), sort: czCats.length + 1, active: true });
            showToast(L("ক্যাটাগরি যোগ হয়েছে (Draft-এ আছে)।", "Category added (in draft)."));
          }
          czMarkUnsaved(); renderAdmView();
          return true;
        }
        if (act === "api-copy"){ apiCopyText(el.getAttribute("data-copy") || "", el); return true; }
        if (act === "api-copy-instr"){ apiCopyText(apiInstructionBlock(), el); return true; }
        if (act === "api-copy-ex"){
          var ex2 = apiExamples()[parseInt(el.getAttribute("data-i"), 10)];
          if (ex2) apiCopyText(ex2.code, el);
          return true;
        }
        if (act === "api-health"){ apiCheckHealth(); return true; }
        if (act === "api-changes"){ apiLoadChanges(); return true; }
        if (act === "api-rollback"){ apiRollback(el.getAttribute("data-id")); return true; }
        return false;
      }
      function czHandleInput(e){
        var t = e.target;
        if (!t || !t.getAttribute) return false;
        if (t.getAttribute("data-tc-file")){
          var tcFile = t.getAttribute("data-tc-file");
          if (t.files && t.files[0]){
            czReadImage(t.files[0], function(dataUrl){
              if (tcFile.indexOf("cat:") === 0){
                var cc = (czCats || []).filter(function(c){ return c.slug === tcFile.slice(4); })[0];
                if (cc) cc.img = dataUrl;
              } else if (tcFile.indexOf("tip:") === 0){
                var tt = (czTips || [])[parseInt(tcFile.slice(4), 10)];
                if (tt) tt.img = dataUrl;
              }
              czMarkUnsaved(); renderAdmView();
            }, 1200);
          }
          return true;
        }
        if (t.getAttribute("data-tc-cat")){
          var catParts = t.getAttribute("data-tc-cat").split(":");
          var catObj = (czCats || []).filter(function(c){ return c.slug === catParts[0]; })[0];
          if (catObj) catObj[catParts[1]] = t.value;
          czMarkUnsaved(); czPaintPreview();
          return true;
        }
        if (t.getAttribute("data-tc-tip")){
          var tipParts = t.getAttribute("data-tc-tip").split(":");
          var tipObj = (czTips || [])[parseInt(tipParts[0], 10)];
          if (tipObj) tipObj[tipParts[1]] = t.value;
          czMarkUnsaved(); czPaintPreview();
          return true;
        }
        if (t.getAttribute("data-cz-hero-file")){
          var heroFiles = t.files ? Array.prototype.slice.call(t.files) : [];
          if (heroFiles.length){
            var heroList = czEnsureHeroPhotos();
            var heroQueue = heroFiles.slice(0, Math.max(0, 10 - heroList.length));
            if (!heroQueue.length){
              showToast(L("সর্বোচ্চ ১০টি হিরো ফটো রাখা যাবে।", "Up to 10 hero photos can be kept."));
              return true;
            }
            showToast(L("ছবি আপলোড হচ্ছে…", "Uploading photos…"));
            var heroAll = Promise.all(heroQueue.map(function(f){
              return vbUploadProductPhoto(f, "hero", "hero-" + Math.random().toString(36).slice(2, 7))
                .then(function(r){ return r.url; })
                .catch(function(){ return new Promise(function(done){ czReadImage(f, done, 1600); }); });
            }));
            heroAll.then(function(urls){
              var list = czEnsureHeroPhotos();
              urls.forEach(function(x){ if (list.indexOf(x) < 0 && list.length < 10) list.push(x); });
              czState.design.hero_photos = list;
              czState.design.hero_photo = list[0] || "";
              czMarkUnsaved(); renderAdmView();
              showToast(L("হিরো ফটো যোগ হয়েছে — Publish করলে লাইভে যাবে।", "Hero photos added — Publish to make them live."));
            });
          }
          return true;
        }
        if (t.getAttribute("data-cz-file")){
          var path = t.getAttribute("data-cz-file");
          if (t.files && t.files[0]){
            czReadImage(t.files[0], function(dataUrl){
              czSet(path, dataUrl);
              czMarkUnsaved(); renderAdmView();
            }, path === "design.hero_photo" ? 1600 : 900);
          }
          return true;
        }
        var czPath = t.getAttribute("data-cz");
        if (!czPath) return false;
        var val;
        if (t.getAttribute("data-cz-type") === "check") val = t.checked;
        else if (t.getAttribute("data-cz-type") === "number") val = t.value === "" ? 0 : Number(t.value);
        else val = t.value;
        czSet(czPath, val);
        if ((czPath === "shop.delivery_charge_home_district" || czPath === "shop.delivery_charge_other_district") && czState && czState.shop){
          czState.shop[czPath.split(".")[1]] = deliveryRate(val, czPath === "shop.delivery_charge_home_district" ? 60 : 135);
        }
        /* keep colour picker + hex box in sync */
        if (t.type === "color"){
          var mirror = document.querySelector('[data-cz-mirror="' + t.id + '"]');
          if (mirror) mirror.value = t.value;
        }
        if (t.getAttribute("data-cz-mirror") && vbHexOk(t.value)){
          var picker = document.getElementById(t.getAttribute("data-cz-mirror"));
          if (picker) picker.value = t.value;
        }
        if (czPath === "design.radius"){
          var rv = document.getElementById("czRadiusVal");
          if (rv) rv.textContent = bnDigits(val) + "px";
        }
        if (czPath === "design.logo"){
          var lp = document.getElementById("czLogoPrev");
          if (lp) lp.src = vbSafeUrl(val) || "assets/img-1.png";
        }
        if (czPath === "design.hero_photo"){
          czState.design.hero_photos = val ? [val] : [];
          var hpv = document.getElementById("czHeroPrev");
          if (hpv) hpv.src = vbSafeUrl(val) || "assets/img-2.jpg";
        }
        czMarkUnsaved();
        czPaintPreview();
        return true;
      }

