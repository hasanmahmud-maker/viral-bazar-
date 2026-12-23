/* ============================================================
   Viral Bazar — 13-visual-customizer.js
   Visual Customizer: no-code design / sections / texts / shop settings editor.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ============================================================
         VISUAL CUSTOMIZER — no-code design / sections / texts / shop
         ------------------------------------------------------------
         One config object ("vb_design" row in site_content) drives
         the whole storefront look: colours, fonts, radius, sidebar
         style, hero layout, logo, favicon, homepage section order
         + visibility, hero/promo/announcement texts (BN+EN) and
         shop options. Admin edits it in the Visual Customizer with
         a live preview; Save Draft writes draft_value, Publish
         writes value (status stays "published" so the public read
         policy keeps serving the live value while a draft exists).
         The dynamic loader applies the published config on load and
         on every refresh; embedded defaults are the fallback.
         ============================================================ */
      var VB_SEC_DEFS = [
        { id: "hero", bn: "হিরো ব্যানার", en: "Hero banner", sub_bn: "বড় ব্যানার, শিরোনাম ও CTA", sub_en: "Big banner, headline and CTA" },
        { id: "promo", bn: "অফার কার্ড (২টি)", en: "Promo cards (2)", sub_bn: "ছাড় / স্পেশাল অফার কার্ড", sub_en: "Discount / special offer cards" },
        { id: "categories", bn: "ক্যাটাগরি পিল", en: "Category pills", sub_bn: "ক্যাটাগরি বেছে নেওয়ার সারি", sub_en: "Category picker row" },
        { id: "featured", bn: "ফিচার্ড পণ্য", en: "Featured products", sub_bn: "এই সপ্তাহের বাছাই করা পণ্য", sub_en: "This week's picked products" },
        { id: "trust", bn: "ট্রাস্ট স্ট্রিপ", en: "Trust strip", sub_bn: "ডেলিভারি / পেমেন্ট / সাপোর্ট বার", sub_en: "Delivery / payment / support bar" },
        { id: "trending", bn: "ট্রেন্ডিং এখন", en: "Trending now", sub_bn: "জনপ্রিয় পণ্যের সারি", sub_en: "Popular products row" },
        { id: "testimonials", bn: "আসল কাস্টমার রিভিউ", en: "Real customer reviews", sub_bn: "নাম, নোট ও স্টার রেটিং — পেজের একদম নিচে", sub_en: "Name, note and star ratings — at the very bottom" },
        { id: "tips", bn: "টিপস ও গাইড", en: "Tips & guides", sub_bn: "পণ্য ব্যবহারের টিপস কার্ড", sub_en: "Product tip cards" }
      ];
      var VB_FONT_BN_DISPLAY = ["Hind Siliguri", "Noto Serif Bengali", "Tiro Bangla", "Noto Sans Bengali"];
      var VB_FONT_BN_UI = ["Hind Siliguri", "Noto Sans Bengali"];
      var VB_FONT_EN = ["Playfair Display", "Inter", "Hind Siliguri"];
      var VB_PRESETS = [
        { name_bn: "Editorial Paper (নতুন ডিজাইন)", name_en: "Editorial Paper (new design)", primary: "#1a1a1a", accent: "#e61e14", bg: "#faf8f5", text: "#1a1a1a" },
        { name_bn: "Obsidian Dark", name_en: "Obsidian Dark", primary: "#faf8f5", accent: "#fad6b8", bg: "#141414", text: "#faf8f5" },
        { name_bn: "সবুজ সফল", name_en: "Success Green", primary: "#008552", accent: "#e61e14", bg: "#faf8f5", text: "#1a1a1a" },
        { name_bn: "কালো ইনভার্স", name_en: "Black Inverse", primary: "#121212", accent: "#8b7e74", bg: "#faf8f5", text: "#1a1a1a" }
      ];

      /* Light / Dark theme: visitor choice, remembered on this device.
         Customizer colours (primary/bg/text) feed the palette in both
         themes; dark derives a dark canvas + light ink + brighter
         primary from them instead of ignoring the customizer. */
      var vbTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      /* Hero photos: design.hero_photos (list, admin-managed) crossfades
         every ~5.5s on the banner background. The legacy single
         design.hero_photo stays as fallback (and is kept in sync as
         the first photo), so older saved settings keep working.
         One photo = static. Pauses on hover/focus, honours
         prefers-reduced-motion, and runs independently of the
         featured-product card rotation below the banner copy. */
      var vbHeroSlide = { list: [], idx: 0, timer: null, paused: false, front: 0, sig: "", bound: false };
      function vbHeroPhotoList(d){
        var out = [], seen = {};
        function push(v){
          v = preferLocalProductImage(String(v == null ? "" : v).trim(), true);
          if (v && !seen[v] && out.length < 10){ seen[v] = 1; out.push(v); }
        }
        if (d && Array.isArray(d.hero_photos)) d.hero_photos.forEach(push);
        if (!out.length && d) push(d.hero_photo);
        return out;
      }
      function vbHeroShow(i){
        var els = [document.getElementById("heroPhotoImg"), document.getElementById("heroPhotoImgB")];
        var list = vbHeroSlide.list;
        if (!els[0] || !list.length) return;
        vbHeroSlide.idx = ((i % list.length) + list.length) % list.length;
        var src = list[vbHeroSlide.idx];
        var frontEl = els[vbHeroSlide.front], backEl = els[1 - vbHeroSlide.front];
        if (!backEl || (frontEl.getAttribute("src") === src && frontEl.classList.contains("on"))){
          if (frontEl.getAttribute("src") !== src) frontEl.setAttribute("src", src);
          frontEl.classList.add("on");
          if (backEl) backEl.classList.remove("on");
        } else {
          backEl.setAttribute("src", src);
          backEl.classList.add("on");
          frontEl.classList.remove("on");
          vbHeroSlide.front = 1 - vbHeroSlide.front;
        }
        if (list.length > 1){
          var pre = new Image();
          pre.decoding = "async";
          if ("fetchPriority" in pre) pre.fetchPriority = "low";
          pre.src = list[(vbHeroSlide.idx + 1) % list.length];
        }
      }
      function vbHeroSlideRestart(){
        if (vbHeroSlide.timer){ clearInterval(vbHeroSlide.timer); vbHeroSlide.timer = null; }
        if (vbHeroSlide.list.length < 2) return;
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        vbHeroSlide.timer = setInterval(function(){
          if (!vbHeroSlide.paused && !document.hidden) vbHeroShow(vbHeroSlide.idx + 1);
        }, 5500);
      }
      function vbPaintHeroPhoto(){
        var img = document.getElementById("heroPhotoImg");
        if (!img){
          /* Reference hero: an admin-chosen hero photo becomes the
             first slide background; otherwise the three reference
             photos stay exactly as built. */
          var list0 = vbHeroPhotoList({ hero_photos: SETTINGS.hero_photos, hero_photo: SETTINGS.hero_photo || SETTINGS.hero_image });
          var img0 = document.querySelector(".hero-slide .hero-bg-img");
          if (img0){
            if (!list0.length){
              /* No admin photo: the reference photo stays / comes back. */
              if (img0.getAttribute("src") !== "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1800&q=80") img0.setAttribute("src", "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1800&q=80");
            } else if (img0.getAttribute("src") !== list0[0]){
              /* Swap only after the admin photo actually loads. A broken
                 or blocked URL must never blank the hero — the reference
                 photo already painted stays visible instead. */
              var want0 = list0[0], pre0 = new Image();
              pre0.onload = function(){ img0.setAttribute("src", want0); };
              pre0.onerror = function(){};
              pre0.src = want0;
            }
          }
          return;
        }
        var list = vbHeroPhotoList({ hero_photos: SETTINGS.hero_photos, hero_photo: SETTINGS.hero_photo || SETTINGS.hero_image });
        if (!list.length) list = ["https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1800&q=80"];
        var sig = list.join("\n");
        if (sig === vbHeroSlide.sig) return; /* language/theme repaints keep the slide running */
        vbHeroSlide.sig = sig;
        vbHeroSlide.list = list;
        vbHeroSlide.idx = 0;
        vbHeroSlide.front = 0;
        if (img.getAttribute("src") !== list[0]) img.setAttribute("src", list[0]);
        img.classList.add("on");
        var imgB = document.getElementById("heroPhotoImgB");
        if (imgB) imgB.classList.remove("on");
        if (!vbHeroSlide.bound){
          vbHeroSlide.bound = true;
          var banner = document.querySelector(".vbh-banner");
          if (banner){
            banner.addEventListener("mouseenter", function(){ vbHeroSlide.paused = true; });
            banner.addEventListener("mouseleave", function(){ vbHeroSlide.paused = false; });
            banner.addEventListener("focusin", function(){ vbHeroSlide.paused = true; });
            banner.addEventListener("focusout", function(){ vbHeroSlide.paused = false; });
          }
        }
        vbHeroSlideRestart();
      }
      function vbThemePalette(primary, bg, text){
        var dark = vbTheme === "dark";
        var canvas = dark ? (vbLum(bg) < 0.35 ? bg : "#101014") : bg;
        var ink = dark ? (vbLum(text) > 0.6 ? text : "#f5f3ff") : text;
        var prim = dark && vbLum(primary) < 0.38 ? vbShade(primary, 30) : primary;
        var onDark = vbLum(canvas) < 0.5;
        return {
          dark: onDark, canvas: canvas, ink: ink, primary: prim,
          surface: onDark ? vbShade(canvas, 9) : canvas,
          soft: vbShade(canvas, onDark ? 13 : -4),
          soft2: vbShade(canvas, onDark ? 20 : -9),
          muted: vbShade(ink, onDark ? -36 : 42),
          line: onDark ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.1)",
          line2: vbShade(canvas, onDark ? 30 : -20),
          primaryHover: vbShade(prim, onDark ? 14 : -14),
          primarySoft: onDark ? vbShade(prim, -62) : vbShade(prim, 88)
        };
      }
      function vbPaintThemeVars(primary, bg, text){
        var pal = vbThemePalette(primary, bg, text), root = document.documentElement;
        var vars = {
          "--vb-canvas": pal.canvas, "--vb-surface": pal.surface, "--vb-soft": pal.soft,
          "--vb-soft2": pal.soft2, "--vb-ink": pal.ink, "--vb-muted": pal.muted,
          "--vb-line": pal.line, "--vb-line2": pal.line2, "--vb-primary": pal.primary,
          "--vb-primary-hover": pal.primaryHover, "--vb-primary-soft": pal.primarySoft,
          "--vb-header": pal.canvas + "f5", "--vb-input": pal.surface
        };
        Object.keys(vars).forEach(function(k){ root.style.setProperty(k, vars[k]); });
        return pal;
      }
      function vbPaintThemeToggles(){
        document.querySelectorAll("[data-theme-toggle]").forEach(function(b){
          var dark = vbTheme === "dark";
          b.setAttribute("aria-pressed", dark ? "true" : "false");
          b.setAttribute("aria-label", lang === "bn"
            ? (dark ? "লাইট থিমে যান" : "ডার্ক থিমে যান")
            : (dark ? "Switch to light theme" : "Switch to dark theme"));
        });
      }
      function vbSetTheme(t, save){
        vbTheme = t === "dark" ? "dark" : "light";
        document.documentElement.dataset.theme = vbTheme;
        if (save !== false){ try { localStorage.setItem("vb_theme", JSON.stringify(vbTheme)); } catch(e){} }
        vbPaintThemeToggles();
        if (VB_DESIGN) vbApplyDesignToStorefront(VB_DESIGN);
        else vbPaintThemeVars("#1a1a1a", "#faf8f5", "#1a1a1a");
        if (document.getElementById("adminDrawer") &&
            document.getElementById("adminDrawer").classList.contains("show") &&
            typeof renderAdmin === "function") renderAdmin();
      }
      document.addEventListener("click", function(e){
        var b = e.target && e.target.closest ? e.target.closest("[data-theme-toggle]") : null;
        if (b) vbSetTheme(vbTheme === "dark" ? "light" : "dark");
      });
      function vbDesignDefaults(){
        function sp(k){ return { bn: STR[k][0], en: STR[k][1] }; }
        return {
          design: {
            primary: "#1a1a1a", accent: "#e61e14", bg: "#faf8f5", text: "#1a1a1a",
            font_display_bn: "Hind Siliguri", font_ui_bn: "Hind Siliguri", font_en: "Playfair Display",
            radius: 0, sidebar: "hidden", hero_layout: "centered", logo: "", favicon: "", hero_photo: "", hero_photos: []
          },
          sections: VB_SEC_DEFS.map(function(d){ return { id: d.id, visible: true }; }),
          texts: {
            hero_title: { bn: SETTINGS.hero_title_bn, en: SETTINGS.hero_title_en },
            hero_subtitle: { bn: SETTINGS.hero_subtitle_bn, en: SETTINGS.hero_subtitle_en },
            tagline: { bn: SETTINGS.tagline_bn, en: SETTINGS.tagline_en },
            hero_offer: { bn: STR.hero_offer[0], en: STR.hero_offer[1] },
            hero_cta: { bn: STR.shop_now[0], en: STR.shop_now[1] },
            announcement: {
              bn: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি · WhatsApp-এ অর্ডার: 01325-252615 · ১ নম্বর সিএনবি পোল, চৌমাথা, বরিশাল",
              en: "Cash on delivery all over Bangladesh · Order on WhatsApp: 01325-252615 · 1 No. CNB Pole, Choumatha, Barishal"
            },
            show_announcement: true,
            promo1_t: { bn: "ক্যাশ অন ডেলিভারি", en: "Cash on Delivery" },
            promo1_d: { bn: "পণ্য হাতে পেয়ে টাকা দিন", en: "Pay when your order arrives" },
            promo2_t: { bn: "বাছাই করা পণ্য", en: "Featured Products" },
            promo2_d: { bn: "আমাদের বাছাই দেখুন", en: "See our picks" },
            discount_label: { bn: "", en: "" },
            promo_title: { bn: STR.promo_title[0], en: STR.promo_title[1] },
            promo_text: { bn: STR.promo_text[0], en: STR.promo_text[1] },
            promo_btn: { bn: STR.promo_btn[0], en: STR.promo_btn[1] },
            /* Theme Customization: every other homepage text, same
               vb_design object the Visual Customizer edits. */
            nav_home: sp("nav_home"), nav_products: sp("nav_products"),
            nav_categories: sp("nav_categories"), nav_tips: sp("nav_tips"),
            nav_about: sp("nav_about"), my_orders: sp("my_orders"), nav_track: sp("nav_track"),
            wa_order: sp("wa_order"), hero_note: sp("hero_note"),
            meta_districts: sp("meta_districts"), meta_products: sp("meta_products"), meta_cod: sp("meta_cod"),
            tb_cod: sp("tb_cod"), search_ph: sp("search_ph"),
            search_btn: { bn: "খুঁজুন", en: "Search" },
            chip_all: { bn: "সব পণ্য", en: "All Products" },
            chip_home: { bn: "ঘরোয়া", en: "Household" },
            chip_games: { bn: "গেমস", en: "Games" },
            chip_decor: { bn: "শোপিস", en: "Showpieces" },
            chip_deals: { bn: "অফার ও ট্রেন্ডিং", en: "Offers & Trending" },
            dept_deals: { bn: "অফার ও ট্রেন্ডিং", en: "Offers & Trending" },
            cat_kicker: sp("cat_kicker"), cat_title: sp("cat_title"),
            feat_kicker: sp("feat_kicker"), feat_title: sp("feat_title"),
            trending_title: { bn: "ট্রেন্ডিং এখন", en: "Trending Now" },
            view_all: sp("view_all"), shop_cat: sp("shop_cat"), items_count: sp("items_count"),
            collection: sp("collection"), viral_products: sp("viral_products"),
            promo_kicker: sp("promo_kicker"),
            testi_kicker: sp("testi_kicker"), testi_title: sp("testi_title"),
            team_kicker: sp("team_kicker"), team_title: sp("team_title"),
            tips_kicker: sp("tips_kicker"), tips_title: sp("tips_title"), read_more: sp("read_more"),
            why: sp("why"), about_point2: sp("about_point2"),
            about_point3t: sp("about_point3t"), about_point3: sp("about_point3"),
            quick_links: sp("quick_links"), foot_cats: sp("foot_cats"), contact_head: sp("contact"),
            rights: sp("rights"), foot_made: sp("foot_made"),
            svc1_t: sp("svc1_t"), svc1_d: sp("svc1_d"), svc2_t: sp("svc2_t"), svc2_d: sp("svc2_d"),
            svc3_t: sp("svc3_t"), svc3_d: sp("svc3_d"), svc4_t: sp("svc4_t"), svc4_d: sp("svc4_d")
          },
          shop: {
            whatsapp: SETTINGS.whatsapp_display, facebook: SETTINGS.facebook,
            delivery_charge_home_district: deliveryHomeCharge(), delivery_charge_other_district: deliveryOtherCharge(),
            hours: { bn: STR.tb_hours[0], en: STR.tb_hours[1] },
            cod: true, currency: "৳",
            fb_pixel_id: SETTINGS.fb_pixel_id || "", ga_measurement_id: SETTINGS.ga_measurement_id || "",
            bkash_number: SETTINGS.bkash_number || "", nagad_number: SETTINGS.nagad_number || "",
            footer: { bn: SETTINGS.footer_text_bn, en: SETTINGS.footer_text_en },
            about: { bn: SETTINGS.about_text_bn, en: SETTINGS.about_text_en },
            contact: { bn: "ক্যাশ অন ডেলিভারি — সারা বাংলাদেশে", en: "Cash on delivery — across Bangladesh" },
            address: { bn: SETTINGS.shop_address_bn || "", en: SETTINGS.shop_address_en || "" },
            site_name: { bn: SETTINGS.site_name_bn || SETTINGS.site_name, en: SETTINGS.site_name_en || SETTINGS.site_name },
            browser_title: { bn: SETTINGS.browser_title_bn || STR.doc_title[0], en: SETTINGS.browser_title_en || STR.doc_title[1] },
            delivery_note: { bn: SETTINGS.delivery_note_bn, en: SETTINGS.delivery_note_en },
            credits: {
              creator: { bn: SETTINGS.footer_creator_bn || "", en: SETTINGS.footer_creator_en || "" },
              ceo: { bn: SETTINGS.footer_ceo_bn || "", en: SETTINGS.footer_ceo_en || "" },
              extra_label: { bn: SETTINGS.footer_extra_label_bn || "", en: SETTINGS.footer_extra_label_en || "" },
              extra_name: { bn: SETTINGS.footer_extra_name_bn || "", en: SETTINGS.footer_extra_name_en || "" }
            }
          },
          products_meta: {},
          products_snapshot: null,
          categories_snapshot: null,
          tips_snapshot: vbClone(TIPS)
        };
      }
      function vbClone(o){ return JSON.parse(JSON.stringify(o)); }
      var VB_TIPS_BASE = vbClone(TIPS);
      function vbMergeDesign(base, over){
        if (!over || typeof over !== "object") return base;
        /* Menubar redesign (2026-12-23): the black announcement bar
           is on by default now. A saved config that merely carries
           the old default (bar off + untouched "Cash on delivery"
           text) migrates to the new default; a deliberate admin
           choice (custom text, or off with the new text) is kept. */
        var annLegacyDefault = !!(over.texts && over.texts.show_announcement === false &&
          (!over.texts.announcement ||
            ((over.texts.announcement.en || "") === "Cash on delivery" &&
             (over.texts.announcement.bn || "") === "ক্যাশ অন ডেলিভারি")));
        ["design", "texts", "shop"].forEach(function(k){
          if (over[k] && typeof over[k] === "object"){
            Object.keys(over[k]).forEach(function(sub){
              var v = over[k][sub];
              if (v && typeof v === "object" && !Array.isArray(v) && base[k][sub] && typeof base[k][sub] === "object"){
                Object.keys(v).forEach(function(x){ base[k][sub][x] = v[x]; });
              } else if (v !== undefined && v !== null) base[k][sub] = v;
            });
          }
        });
        if (base.shop){
          base.shop.delivery_charge_home_district = deliveryRate(base.shop.delivery_charge_home_district, 60);
          base.shop.delivery_charge_other_district = deliveryRate(base.shop.delivery_charge_other_district, 135);
          delete base.shop.delivery_charge;
          delete base.shop.del_in;
          delete base.shop.del_out;
          if (base.shop.delivery_note && typeof base.shop.delivery_note === "object"){
            base.shop.delivery_note = {
              bn: scrubDeliveryNoteText(base.shop.delivery_note.bn, true),
              en: scrubDeliveryNoteText(base.shop.delivery_note.en, false)
            };
          }
        }
        if (Array.isArray(over.sections) && over.sections.length){
          var seen = {}, secs = [];
          over.sections.forEach(function(s){
            if (!s || !s.id || seen[s.id]) return;
            if (!VB_SEC_DEFS.some(function(d){ return d.id === s.id; })) return;
            seen[s.id] = 1;
            secs.push({ id: s.id, visible: s.visible !== false });
          });
          VB_SEC_DEFS.forEach(function(d){ if (!seen[d.id]) secs.push({ id: d.id, visible: true }); });
          if (secs.length) base.sections = secs;
        }
        if (over.products_meta && typeof over.products_meta === "object") base.products_meta = over.products_meta;
        if (over.products_snapshot !== undefined) base.products_snapshot = over.products_snapshot;
        if (over.categories_snapshot !== undefined) base.categories_snapshot = over.categories_snapshot;
        if (Array.isArray(over.tips_snapshot) && over.tips_snapshot.length) base.tips_snapshot = over.tips_snapshot;
        if (annLegacyDefault && base.texts){
          var annDef = vbDesignDefaults().texts;
          base.texts.show_announcement = true;
          base.texts.announcement = annDef.announcement;
        }
        return base;
      }
      var VB_DESIGN = null; /* last published config applied to storefront */
      function vbHexOk(v){ return /^#[0-9a-fA-F]{6}$/.test(String(v || "")); }
      function vbShade(hex, amt){
        /* amt -100..100: mix toward black / white */
        if (!vbHexOk(hex)) return hex;
        var n = parseInt(hex.slice(1), 16);
        var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
        var t = amt < 0 ? 0 : 255, p = Math.abs(amt) / 100;
        r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
      }
      function vbLum(hex){
        if (!vbHexOk(hex)) return 0;
        var n = parseInt(hex.slice(1), 16);
        return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      }
      function vbSecEl(id){
        if (id === "promo") return document.querySelector(".vb-promos") || document.querySelector('[data-vb-sec="promo"]');
        return document.querySelector('[data-vb-sec="' + id + '"]');
      }
      function vbApplySections(cfg){
        var secs = cfg.sections || [];
        var heroSec = vbSecEl("hero"), promoEl = vbSecEl("promo");
        var promoIdx = -1, heroVisible = true;
        secs.forEach(function(s, i){ if (s.id === "promo") promoIdx = i; if (s.id === "hero") heroVisible = s.visible !== false; });
        /* Promo cards live inside the hero grid while they sit right
           after the hero; anywhere else they become their own row. */
        if (promoEl && heroSec){
          var grid = heroSec.querySelector(".hero-grid");
          var standalone = document.getElementById("vbPromoSec");
          var wantStandalone = promoIdx !== 1 || !heroVisible;
          if (wantStandalone && promoEl.parentElement === grid){
            if (!standalone){
              standalone = document.createElement("section");
              standalone.id = "vbPromoSec"; standalone.className = "wrap";
              document.body.appendChild(standalone);
            }
            standalone.appendChild(promoEl);
          } else if (!wantStandalone && standalone && promoEl.parentElement === standalone && grid){
            grid.appendChild(promoEl);
          }
          if (standalone) standalone.style.display = (promoEl.parentElement === standalone) ? "" : "none";
        }
        secs.forEach(function(s, i){
          var el = vbSecEl(s.id);
          if (!el) return;
          el.classList.toggle("vb-sec-hidden", s.visible === false);
          var host = (s.id === "promo" && el.parentElement && el.parentElement.id === "vbPromoSec") ? el.parentElement : el;
          host.style.order = String(10 + i);
        });
      }
      function vbCreditParts(credits, forLang){
        var cr = credits || {};
        function nm(v){ return v ? String((forLang === "bn" ? (v.bn || v.en) : (v.en || v.bn)) || "").trim() : ""; }
        var parts = [];
        var creator = nm(cr.creator), ceo = nm(cr.ceo), extraName = nm(cr.extra_name);
        var extraLabel = nm(cr.extra_label) || (forLang === "bn" ? "ডেভেলপ করেছেন" : "Developed by");
        if (creator) parts.push({ label: forLang === "bn" ? "Website তৈরি করেছেন" : "Website created by", name: creator });
        if (ceo) parts.push({ label: "CEO", name: ceo });
        if (extraName) parts.push({ label: extraLabel, name: extraName });
        return parts;
      }
      function vbPaintFooterCredits(){
        var el = document.getElementById("footCredits");
        if (!el) return;
        var parts = vbCreditParts({
          creator: { bn: SETTINGS.footer_creator_bn, en: SETTINGS.footer_creator_en },
          ceo: { bn: SETTINGS.footer_ceo_bn, en: SETTINGS.footer_ceo_en },
          extra_label: { bn: SETTINGS.footer_extra_label_bn, en: SETTINGS.footer_extra_label_en },
          extra_name: { bn: SETTINGS.footer_extra_name_bn, en: SETTINGS.footer_extra_name_en }
        }, lang);
        el.innerHTML = parts.map(function(x){
          return '<span>' + esc(x.label) + ': <strong>' + esc(x.name) + '</strong></span>';
        }).join("");
        el.hidden = !parts.length;
      }
      function vbPaintShopAddress(){
        var wrap = document.getElementById("footAddress");
        var el = document.getElementById("footAddressText");
        if (!wrap || !el) return;
        var txt = lang === "bn"
          ? (SETTINGS.shop_address_bn || SETTINGS.shop_address_en || "")
          : (SETTINGS.shop_address_en || SETTINGS.shop_address_bn || "");
        el.textContent = txt;
        wrap.style.display = txt ? "" : "none";
      }
      var TEAM_ICONS = {
        person: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
        fb: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>',
        wa: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.82.37-.3.3-1.14 1.12-1.14 2.72s1.17 3.15 1.34 3.37c.17.22 2.31 3.53 5.6 4.95.78.34 1.39.54 1.87.69.78.25 1.5.21 2.06.13.63-.09 1.76-.72 2.14-1.42.38-.7.38-1.29.27-1.42-.11-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.82 9.82 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.87-9.89 9.87m8.42-18.29A11.83 11.83 0 0 0 12.04 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.47-8.41"/></svg>',
        mail: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>'
      };
      function teamWaDigits(v){
        var d = String(v || "").replace(/[^0-9]/g, "");
        if (d.indexOf("01") === 0 && d.length === 11) return "880" + d.slice(1);
        return d;
      }
      function teamBlankCardHTML(){
        return '<article class="team-card blank" aria-label="' + esc(L("খালি টিম কার্ড", "Blank team card")) + '">' +
          '<span class="team-silhouette">' + TEAM_ICONS.person + '</span>' +
          '<span class="team-blank-line" aria-hidden="true"></span>' +
          '<span class="team-blank-line w40" aria-hidden="true"></span>' +
          '<span class="team-blank-line w70" aria-hidden="true"></span>' +
          '<span class="team-blank-chip">' + esc(L("খালি কার্ড — অ্যাডমিন থেকে তথ্য যোগ করুন", "Blank card — add details from admin")) + '</span></article>';
      }
      function teamCardHTML(m){
        var bn = lang === "bn";
        var name = bn ? (m.name_bn || m.name_en) : (m.name_en || m.name_bn);
        var role = bn ? (m.role_bn || m.role_en) : (m.role_en || m.role_bn);
        var desig = bn ? (m.desig_bn || m.desig_en) : (m.desig_en || m.desig_bn);
        var bio = bn ? (m.bio_bn || m.bio_en) : (m.bio_en || m.bio_bn);
        var social = "";
        if (m.facebook) social += '<a href="' + esc(vbSafeUrl(m.facebook)) + '" target="_blank" rel="noreferrer" aria-label="Facebook — ' + esc(name) + '">' + TEAM_ICONS.fb + '</a>';
        var wa = teamWaDigits(m.whatsapp);
        if (wa.length >= 10) social += '<a href="https://wa.me/' + wa + '" target="_blank" rel="noreferrer" aria-label="WhatsApp — ' + esc(name) + '">' + TEAM_ICONS.wa + '</a>';
        if (m.email) social += '<a href="mailto:' + esc(m.email) + '" aria-label="Email — ' + esc(name) + '">' + TEAM_ICONS.mail + '</a>';
        return '<article class="team-card">' +
          (m.photo
            ? '<img class="team-photo" src="' + esc(vbSafeUrl(m.photo)) + '" alt="' + esc(name) + '" loading="lazy" />'
            : '<span class="team-silhouette">' + TEAM_ICONS.person + '</span>') +
          '<h3>' + esc(name) + '</h3>' +
          (role ? '<span class="team-role">' + esc(role) + '</span>' : "") +
          (desig ? '<span class="team-desig">' + esc(desig) + '</span>' : "") +
          (bio ? '<p class="team-bio">' + esc(bio) + '</p>' : "") +
          (social ? '<div class="team-social">' + social + '</div>' : "") +
          '</article>';
      }
      function renderTeam(){
        var grid = document.getElementById("teamGrid");
        if (!grid) return;
        var note = document.getElementById("teamNote");
        if (TEAM && TEAM.length){
          grid.innerHTML = TEAM.map(teamCardHTML).join("");
          if (note){ note.hidden = true; note.textContent = ""; }
        } else {
          grid.innerHTML = teamBlankCardHTML() + teamBlankCardHTML() + teamBlankCardHTML();
          if (note){
            note.hidden = false;
            note.textContent = L("টিম মেম্বারদের ছবি, নাম ও তথ্য অ্যাডমিন প্যানেলের “টিম মেম্বার” অংশ থেকে যোগ করা যাবে।",
                                 "Team photos, names and details can be added from the “Team Members” section of the admin panel.");
          }
        }
      }
      function vbDeliveryNoteText(forLang){
        var raw = forLang === "bn"
          ? (SETTINGS.delivery_note_bn || SETTINGS.delivery_note_en || "")
          : (SETTINGS.delivery_note_en || SETTINGS.delivery_note_bn || "");
        return scrubDeliveryNoteText(raw, forLang === "bn");
      }
      function vbPaintDeliveryNote(){
        var el = document.getElementById("footDeliveryNote");
        if (el) el.textContent = vbDeliveryNoteText(lang);
      }
      function vbApplyDesignToStorefront(cfg){
        VB_DESIGN = cfg;
        var d = cfg.design || {}, root = document.documentElement;
        var primary = vbHexOk(d.primary) ? d.primary : "#1a1a1a";
        var accent = vbHexOk(d.accent) ? d.accent : "#e61e14";
        var bg = vbHexOk(d.bg) ? d.bg : "#faf8f5";
        var text = vbHexOk(d.text) ? d.text : "#1a1a1a";
        /* Editorial redesign (2026-12-23): a design saved under the
           old Shop theme carries its exact legacy defaults — map
           those to the Editorial palette so the old purple/white
           never returns. Colours Hasan actually customised differ
           from the legacy defaults and are respected as-is. */
        if (String(primary).toLowerCase() === "#5433eb") primary = "#1a1a1a";
        if (String(accent).toLowerCase() === "#e3be2b") accent = "#e61e14";
        if (String(bg).toLowerCase() === "#ffffff") bg = "#faf8f5";
        if (String(text).toLowerCase() === "#000000") text = "#1a1a1a";
        var pal = vbPaintThemeVars(primary, bg, text);
        bg = pal.canvas; text = pal.ink; primary = pal.primary;
        var dark = pal.dark;
        var lift = dark ? 7 : -4, lift2 = dark ? 13 : -8;
        var vars = {
          "--bg": bg, "--bg-soft": vbShade(bg, lift), "--bg-warm": vbShade(bg, lift2),
          "--card": vbShade(bg, lift), "--border": vbShade(bg, dark ? 16 : -12),
          "--border-strong": vbShade(bg, dark ? 26 : -22),
          "--ink": text, "--ink-soft": text, "--text": text,
          "--muted": vbShade(text, dark ? -32 : 32), "--faint": vbShade(text, dark ? -48 : 48),
          "--accent": primary, "--accent-hover": vbShade(primary, dark ? 14 : -14),
          "--accent-soft": primary + "22",
          "--vb-red": primary, "--vb-red-bright": vbShade(primary, 16), "--vb-yellow": accent,
          "--header-bg": bg + "f2",
          "--vb-radius": Math.max(0, Math.min(28, Number(d.radius) || 0)) + "px",
          "--vb-radius-lg": Math.max(0, Math.min(36, Number(d.radius) || 0)) + "px",
          "--radius": Math.max(0, Math.min(28, Number(d.radius) || 0)) + "px",
          "--radius-lg": Math.max(0, Math.min(36, Number(d.radius) || 0)) + "px"
        };
        Object.keys(vars).forEach(function(k){ root.style.setProperty(k, vars[k]); });
        var fDisp = VB_FONT_BN_DISPLAY.indexOf(vbSafeFont(d.font_display_bn)) > -1 ? vbSafeFont(d.font_display_bn) : "Hind Siliguri";
        var fUi = VB_FONT_BN_UI.indexOf(vbSafeFont(d.font_ui_bn)) > -1 ? vbSafeFont(d.font_ui_bn) : "Hind Siliguri";
        var fEn = VB_FONT_EN.indexOf(vbSafeFont(d.font_en)) > -1 ? vbSafeFont(d.font_en) : "Playfair Display";
        /* Editorial type: Playfair Display for Latin headings, the
           chosen Bangla display font behind it; Inter stays the UI
           font when Playfair is the display choice. */
        root.style.setProperty("--font-display", '"' + fEn + '","' + fDisp + '","' + fUi + '",Georgia,serif');
        var fBodyEn = fEn === "Playfair Display" ? "Inter" : fEn;
        root.style.setProperty("--font-body", lang === "en"
          ? '"' + fBodyEn + '","' + fUi + '",system-ui,sans-serif'
          : '"' + fUi + '","' + fBodyEn + '",system-ui,sans-serif');
        document.body.classList.toggle("vb-side-compact", d.sidebar === "compact");
        document.body.classList.toggle("vb-side-hidden", d.sidebar === "hidden");
        document.body.classList.toggle("vb-hero-centered", d.hero_layout === "centered");
        document.body.classList.toggle("vb-hero-minimal", d.hero_layout === "minimal");
        document.body.classList.toggle("vb-hero-split", d.hero_layout === "split");
        /* Hero photos (customizer uploads / URLs; empty = default
           visual). hero_photos is the auto-slide list; the legacy
           single hero_photo is its fallback and mirrors photo 1. */
        SETTINGS.hero_photos = vbHeroPhotoList(d);
        SETTINGS.hero_photo = SETTINGS.hero_photos[0] || "";
        vbPaintHeroPhoto();
        /* Logo + favicon */
        var logo = (d.logo || "").trim();
        document.querySelectorAll(".vb-logo-img").forEach(function(img){
          img.src = vbSafeUrl(logo) || "assets/img-1.png";
        });
        var fav = (d.favicon || "").trim();
        var link = document.querySelector('link[rel="icon"]');
        if (link){
          if (fav && !/^https?:\/\//i.test(fav) && fav.indexOf("data:") !== 0){
            link.href = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">' + fav.slice(0, 4) + "</text></svg>");
          } else if (fav) link.href = fav;
          else if (logo) link.href = logo;
          else link.href = "assets/img-1.png";
        }
        /* Texts + shop options flow into SETTINGS/STR so every
           existing render path picks them up. */
        var t = cfg.texts || {}, sh = cfg.shop || {};
        function pair(obj, bnK, enK, v){ if (v && typeof v === "object"){ if (v.bn) obj[bnK] = v.bn; if (v.en) obj[enK] = v.en; } }
        pair(SETTINGS, "hero_title_bn", "hero_title_en", t.hero_title);
        pair(SETTINGS, "hero_subtitle_bn", "hero_subtitle_en", t.hero_subtitle);
        pair(SETTINGS, "tagline_bn", "tagline_en", t.tagline);
        pair(SETTINGS, "footer_text_bn", "footer_text_en", sh.footer);
        SETTINGS.footer_text_bn = vbScrubFixedDeliveryText(SETTINGS.footer_text_bn, true, "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।");
        SETTINGS.footer_text_en = vbScrubFixedDeliveryText(SETTINGS.footer_text_en, false, "Cash on delivery all over Bangladesh.");
        SETTINGS.hero_subtitle_bn = vbScrubFixedDeliveryText(SETTINGS.hero_subtitle_bn, true, "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।");
        SETTINGS.hero_subtitle_en = vbScrubFixedDeliveryText(SETTINGS.hero_subtitle_en, false, "Cash on delivery all over Bangladesh.");
        if (sh.about && (sh.about.bn || sh.about.en)) pair(SETTINGS, "about_text_bn", "about_text_en", sh.about);
        function strPair(key, v){
          if (!v || typeof v !== "object" || !STR[key]) return;
          var legacy = ["Up to 30% off on selected items", "Up to 30% off all best-selling products",
            "নির্বাচিত পণ্যে ৩০% পর্যন্ত ছাড়", "সব বেস্ট-সেলিং পণ্যে ৩০% পর্যন্ত ছাড়", "Limited-time offer", "সীমিত সময়ের অফার"];
          if (v.bn && legacy.indexOf(v.bn) < 0) STR[key][0] = vbScrubFixedDeliveryText(v.bn, true, STR[key][0]);
          if (v.en && legacy.indexOf(v.en) < 0) STR[key][1] = vbScrubFixedDeliveryText(v.en, false, STR[key][1]);
        }
        strPair("hero_offer", t.hero_offer);
        strPair("shop_now", t.hero_cta);
        strPair("promo_title", t.promo_title);
        strPair("promo_text", t.promo_text);
        strPair("promo_btn", t.promo_btn);
        strPair("tb_hours", sh.hours);
        strPair("cod_note", sh.contact);
        /* Theme Customization texts: same STR keys the homepage
           renders from, so Publish updates the real homepage. */
        ["nav_home","nav_products","nav_categories","nav_tips","nav_about","my_orders","nav_track",
         "wa_order","hero_note","meta_districts","meta_products","meta_cod","tb_cod","search_ph",
         "cat_kicker","cat_title","feat_kicker","feat_title","view_all","shop_cat","items_count",
         "collection","viral_products","promo_kicker","testi_kicker","testi_title","team_kicker","team_title",
         "tips_kicker","tips_title","read_more","why","about_point2","about_point3t","about_point3",
         "quick_links","foot_cats","rights","foot_made",
         "svc1_t","svc1_d","svc2_t","svc2_d","svc3_t","svc3_d","svc4_t","svc4_d"
        ].forEach(function(k){ strPair(k, t[k]); });
        strPair("contact", t.contact_head);
        strPair("doc_title", sh.browser_title);
        if (sh.site_name && typeof sh.site_name === "object"){
          if (sh.site_name.bn) SETTINGS.site_name_bn = sh.site_name.bn;
          if (sh.site_name.en) SETTINGS.site_name_en = sh.site_name.en;
          SETTINGS.site_name = lang === "bn" ? (SETTINGS.site_name_bn || SETTINGS.site_name_en) : (SETTINGS.site_name_en || SETTINGS.site_name_bn);
        }
        if (sh.delivery_note && typeof sh.delivery_note === "object"){
          SETTINGS.delivery_note_bn = sh.delivery_note.bn || "";
          SETTINGS.delivery_note_en = sh.delivery_note.en || "";
          scrubDeliveryNoteSettings();
        }
        if (sh.credits && typeof sh.credits === "object"){
          var crd = sh.credits;
          SETTINGS.footer_creator_bn = (crd.creator && crd.creator.bn) || "";
          SETTINGS.footer_creator_en = (crd.creator && crd.creator.en) || "";
          SETTINGS.footer_ceo_bn = (crd.ceo && crd.ceo.bn) || "";
          SETTINGS.footer_ceo_en = (crd.ceo && crd.ceo.en) || "";
          SETTINGS.footer_extra_label_bn = (crd.extra_label && crd.extra_label.bn) || "";
          SETTINGS.footer_extra_label_en = (crd.extra_label && crd.extra_label.en) || "";
          SETTINGS.footer_extra_name_bn = (crd.extra_name && crd.extra_name.bn) || "";
          SETTINGS.footer_extra_name_en = (crd.extra_name && crd.extra_name.en) || "";
        }
        if (Array.isArray(cfg.tips_snapshot) && cfg.tips_snapshot.length){
          /* Drop the old embedded sample tips (fake product photos)
             if a previously published design still carries them. */
          var liveTips = cfg.tips_snapshot.filter(function(tp){
            return tp && !/assets\/(mop|blender|led|soap|ludo|uno|cube|football|moon|tree|globe|vase)\.jpg/.test(String(tp.img || ""));
          });
          TIPS.splice.apply(TIPS, [0, TIPS.length].concat(vbClone(liveTips)));
        }
        function scrubPair(v){
          if (!v || typeof v !== "object") return v;
          var legacy = ["Up to 30% OFF", "সর্বোচ্চ ৩০% ছাড়", "Special Offers", "স্পেশাল অফার"];
          var out = { bn: legacy.indexOf(v.bn) > -1 ? "" : (v.bn || ""), en: legacy.indexOf(v.en) > -1 ? "" : (v.en || "") };
          return (out.bn || out.en) ? out : null;
        }
        window.VB_TEXT_OVERRIDES = {
          promo1_t: scrubPair(t.promo1_t), promo1_d: t.promo1_d, promo2_t: scrubPair(t.promo2_t),
          promo2_d: t.promo2_d,
          discount_label: t.discount_label,
          trending_title: t.trending_title, view_all: t.view_all,
          search_btn: t.search_btn, chip_all: t.chip_all, chip_home: t.chip_home,
          chip_games: t.chip_games, chip_decor: t.chip_decor, chip_deals: t.chip_deals,
          dept_deals: t.dept_deals
        };
        if (sh.fb_pixel_id !== undefined) SETTINGS.fb_pixel_id = String(sh.fb_pixel_id || "").trim();
        if (sh.ga_measurement_id !== undefined) SETTINGS.ga_measurement_id = String(sh.ga_measurement_id || "").trim();
        if (sh.bkash_number !== undefined) SETTINGS.bkash_number = String(sh.bkash_number || "").trim();
        if (sh.nagad_number !== undefined) SETTINGS.nagad_number = String(sh.nagad_number || "").trim();
        vbGrowthSettingsApply();
        if (sh.whatsapp) dynApplyWhatsapp(sh.whatsapp);
        if (sh.facebook && dynSafeUrl(sh.facebook)) SETTINGS.facebook = dynSafeUrl(sh.facebook);
        if (sh.currency) SETTINGS.currency_symbol = String(sh.currency).slice(0, 4);
        dynApplyDelivery(sh.delivery_charge_home_district, sh.delivery_charge_other_district);
        document.body.classList.toggle("vb-cod-off", sh.cod === false);
        var ann = document.getElementById("vbAnnounce");
        if (ann){
          var annText = t.announcement ? (lang === "bn" ? (t.announcement.bn || t.announcement.en) : (t.announcement.en || t.announcement.bn)) : "";
          annText = vbScrubFixedDeliveryText(annText, lang === "bn", lang === "bn" ? "ক্যাশ অন ডেলিভারি" : "Cash on delivery");
          ann.textContent = annText || "";
          ann.classList.toggle("show", !!(t.show_announcement && annText));
        }
        var fc = document.getElementById("footContact");
        if (fc && sh.contact) fc.textContent = vbScrubFixedDeliveryText(
          lang === "bn" ? (sh.contact.bn || sh.contact.en || "") : (sh.contact.en || sh.contact.bn || ""),
          lang === "bn", lang === "bn" ? "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি" : "Cash on delivery all over Bangladesh");
        vbPaintFooterCredits();
        vbPaintDeliveryNote();
        vbApplySections(cfg);
      }
      function vbResetDesignVars(){
        var root = document.documentElement;
        ["--bg","--bg-soft","--bg-warm","--card","--border","--border-strong","--ink","--ink-soft","--text","--muted","--faint","--accent","--accent-hover","--accent-soft","--vb-red","--vb-red-bright","--vb-yellow","--header-bg","--vb-radius","--vb-radius-lg","--radius","--radius-lg","--font-display","--font-body","--vb-canvas","--vb-surface","--vb-soft","--vb-soft2","--vb-ink","--vb-muted","--vb-line","--vb-line2","--vb-primary","--vb-primary-hover","--vb-primary-soft","--vb-header","--vb-input"]
          .forEach(function(k){ root.style.removeProperty(k); });
        document.body.classList.remove("vb-side-compact", "vb-side-hidden", "vb-hero-centered", "vb-hero-minimal", "vb-hero-split", "vb-cod-off");
        window.VB_TEXT_OVERRIDES = null;
        VB_DESIGN = null;
        SETTINGS.footer_creator_bn = SETTINGS.footer_creator_en = "";
        SETTINGS.footer_ceo_bn = SETTINGS.footer_ceo_en = "";
        SETTINGS.footer_extra_label_bn = SETTINGS.footer_extra_label_en = "";
        SETTINGS.footer_extra_name_bn = SETTINGS.footer_extra_name_en = "";
        SETTINGS.site_name = SETTINGS.site_name_bn = SETTINGS.site_name_en = "Viral Bazar";
        TIPS.splice.apply(TIPS, [0, TIPS.length].concat(vbClone(VB_TIPS_BASE)));
        vbPaintFooterCredits();
        vbPaintDeliveryNote();
        SETTINGS.hero_photo = "";
        SETTINGS.hero_photos = [];
        vbPaintHeroPhoto();
        vbPaintThemeVars("#1a1a1a", "#faf8f5", "#1a1a1a");
        vbApplySections(vbDesignDefaults());
        document.querySelectorAll(".vb-logo-img").forEach(function(img){ img.src = "assets/img-1.png"; });
        var ann = document.getElementById("vbAnnounce");
        if (ann){
          /* Reset returns to the reference menubar bar, not to none. */
          var annDef = vbDesignDefaults().texts.announcement;
          ann.textContent = lang === "bn" ? annDef.bn : annDef.en;
          ann.classList.add("show");
        }
        var link = document.querySelector('link[rel="icon"]');
        if (link) link.href = "assets/img-1.png";
      }


      /* ---------- Visual Customizer (admin) ---------- */
      var czState = null;        /* working config being edited */
      var czTab = "design";
      var czStatus = { kind: "clean", msg: "" }; /* clean|unsaved|draft|published|error|busy */
      var czProducts = null, czCats = null, czTips = null, czProdEdit = null, czCatEdit = null;
      var czLoadedFor = "", czBaseSig = "", czDeletedSkus = [], czDeletedCats = [];
      function czCanUse(){ return hasPerm("content.manage") || hasPerm("settings.manage"); }
      function czSeedProducts(){
        var meta = (czState && czState.products_meta) || {};
        var snap = czState && czState.products_snapshot;
        if (Array.isArray(snap) && snap.length) return vbClone(snap);
        var src = admProducts.length ? admProducts : PRODUCTS.map(function(p){
          return { id: p.id, name_bn: p.name_bn, name_en: p.name_en, price: p.price, old_price: p.old_price, stock: p.in_stock ? 25 : 0, active: p.in_stock, cat: p.cat, img: p.img };
        });
        return src.map(function(p){
          var full = PRODUCTS.filter(function(x){ return String(x.id) === String(p.id); })[0] || {};
          var m = meta[String(p.id)] || meta[p.sku || ""] || {};
          return {
            id: p.id, sku: p.sku || full.sku || "", name_bn: p.name_bn, name_en: p.name_en,
            desc_bn: full.desc_bn || p.desc_bn || "", desc_en: full.desc_en || p.desc_en || "",
            price: p.price, old_price: p.old_price, stock: p.stock, cat: p.cat,
            img: p.img || full.img || "", badge: m.badge || p.badge || "",
            sizes: parseSizes(p.sizes || m.sizes || full.sizes),
            colours: (p.colours && p.colours.length) ? p.colours : (m.colours || []),
            rating: m.rating != null ? m.rating : (full.rating || 0),
            featured: m.featured != null ? !!m.featured : FEATURED_IDS.indexOf(p.id) > -1,
            trending: !!m.trending, active: p.active !== false
          };
        });
      }
      function czSeedCats(){
        var snap = czState && czState.categories_snapshot;
        if (Array.isArray(snap) && snap.length) return vbClone(snap);
        return Object.keys(CATS).map(function(k, i){
          return { slug: k, name_bn: CATS[k].bn, name_en: CATS[k].en, img: CATS[k].img || "", sort: i + 1, active: true };
        });
      }
      function czSeedTips(){
        var snap = czState && czState.tips_snapshot;
        if (Array.isArray(snap) && snap.length) return vbClone(snap);
        return vbClone(TIPS);
      }
      function czInit(force){
        var who = admPreview ? "preview" : (adminUser && adminUser.email) || "admin";
        var sig = VB_DESIGN ? JSON.stringify(VB_DESIGN) : "";
        if (czState && !force && czLoadedFor === who && !(czStatus.kind === "clean" && sig !== czBaseSig)) return;
        czLoadedFor = who; czBaseSig = sig; czDeletedSkus = []; czDeletedCats = [];
        czState = vbMergeDesign(vbDesignDefaults(), VB_DESIGN ? vbClone(VB_DESIGN) : null);
        czProducts = czSeedProducts();
        czCats = czSeedCats();
        czTips = czSeedTips();
        czProdEdit = null; czCatEdit = null;
        czStatus = { kind: "clean", msg: "" };
        if (!admPreview && adminToken){
          /* Pull the saved draft (if any) so editing resumes where it left off. */
          sbRest("GET", "site_content?select=key,value,draft_value,status&key=eq.vb_design").then(function(r){
            if (r.ok && Array.isArray(r.data) && r.data.length && r.data[0].draft_value){
              czState = vbMergeDesign(vbDesignDefaults(), vbClone(r.data[0].draft_value));
              czProducts = czSeedProducts(); czCats = czSeedCats(); czTips = czSeedTips();
              czStatus = { kind: "draft", msg: L("সেভ করা ড্রাফ্ট লোড হয়েছে — Publish না করা পর্যন্ত লাইভ সাইট বদলাবে না।", "Saved draft loaded — the live site does not change until you Publish.") };
              if (adminIsOpen() && (admView === "customizer" || admView === "theme")) renderAdmView();
            }
          }).catch(function(){});
        }
      }
      function czMarkUnsaved(){
        if (czStatus.kind !== "busy"){
          czStatus = { kind: "unsaved", msg: admPreview
            ? L("প্রিভিউ মোড — পরিবর্তন শুধু এই প্রিভিউতেই দেখা যাচ্ছে, কিছু সেভ হচ্ছে না।", "Preview mode — changes show in this preview only, nothing is saved.")
            : L("অসেভড পরিবর্তন আছে — Draft সেভ করুন অথবা Publish করুন।", "Unsaved changes — Save Draft or Publish.") };
        }
        czPaintStatus();
        if (typeof vbAutoSchedule === "function") vbAutoSchedule("design");
      }
      function czPaintStatus(){
        var el = document.getElementById("czStatus");
        if (!el) return;
        var labels = {
          clean: L("সব সেভ আছে", "All saved"), unsaved: L("অসেভড পরিবর্তন", "Unsaved changes"),
          draft: L("ড্রাফ্ট সেভ হয়েছে", "Draft saved"), published: L("লাইভ হয়েছে", "Published live"),
          error: L("সেভ হয়নি", "Not saved"), busy: L("কাজ চলছে…", "Working…")
        };
        el.className = "cz-status" + (czStatus.kind === "error" ? " err" : "");
        el.innerHTML = "<strong>" + esc(labels[czStatus.kind] || "") + "</strong>" + (czStatus.msg ? " — " + esc(czStatus.msg) : "");
      }
      function czGet(path){
        var cur = czState;
        path.split(".").forEach(function(k){ cur = cur == null ? cur : cur[k]; });
        return cur;
      }
      function czSet(path, val){
        var parts = path.split("."), cur = czState;
        for (var i = 0; i < parts.length - 1; i++){ if (!cur[parts[i]]) cur[parts[i]] = {}; cur = cur[parts[i]]; }
        cur[parts[parts.length - 1]] = val;
      }
      function czField(path, label, opts){
        opts = opts || {};
        var v = czGet(path);
        var id = "cz-" + path.replace(/\./g, "-");
        if (opts.type === "area")
          return '<div class="adm-field full"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="' + (opts.rows || 2) + '" data-cz="' + path + '">' + esc(v == null ? "" : v) + '</textarea></div>';
        if (opts.type === "select")
          return '<div class="adm-field"><label for="' + id + '">' + label + '</label><select id="' + id + '" data-cz="' + path + '">' +
            opts.options.map(function(o){ return '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? " selected" : "") + '>' + esc(o[1]) + '</option>'; }).join("") + '</select></div>';
        if (opts.type === "check")
          return '<label class="cz-check"><input type="checkbox" id="' + id + '" data-cz="' + path + '" data-cz-type="check" ' + (v ? "checked" : "") + ' /> ' + label + '</label>';
        return '<div class="adm-field"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (opts.type || "text") + '" data-cz="' + path + '"' + (opts.type === "number" ? ' data-cz-type="number" min="0"' : "") + ' value="' + esc(v == null ? "" : v) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "") + ' /></div>';
      }
      function czPairFields(path, labelBn, labelEn, area){
        return czField(path + ".bn", labelBn, area ? { type: "area" } : {}) +
               czField(path + ".en", labelEn, area ? { type: "area" } : {});
      }
      function czColorField(path, label){
        var v = czGet(path) || "#000000";
        var id = "cz-" + path.replace(/\./g, "-");
        return '<div class="adm-field"><label for="' + id + '">' + label + '</label><div class="cz-color">' +
          '<input type="color" id="' + id + '" data-cz="' + path + '" value="' + esc(vbHexOk(v) ? v : "#000000") + '" aria-label="' + esc(label) + '" />' +
          '<input type="text" data-cz="' + path + '" data-cz-mirror="' + id + '" value="' + esc(v) + '" aria-label="' + esc(label) + ' hex" /></div></div>';
      }
      function vCustomizer(){
        czInit(false);
        var tabs = [
          ["design", L("ডিজাইন", "Design")],
          ["sections", L("সেকশন ও লেখা", "Sections & Texts")],
          ["products", L("পণ্য ও ক্যাটাগরি", "Products & Categories")],
          ["shop", L("শপ অপশন", "Shop Options")]
        ];
        var h = admPageHead(L("ভিজ্যুয়াল কাস্টমাইজার", "Visual Customizer"),
          L("কোডিং ছাড়াই লাইভ ওয়েবসাইটের ডিজাইন, সেকশন, পণ্য আর সব অপশন বদলান। ডান পাশের প্রিভিউতে সাথে সাথে দেখা যাবে।", "Change the live website's design, sections, products and every option — no coding. The preview updates instantly."));
        h += '<div class="cz-bar"><div class="cz-bar-in"><div class="cz-status" id="czStatus"></div>' + vbAutoStatusHTML("design") +
          '<button type="button" class="adm-btn ghost sm" data-act="cz-reset">' + L("রিসেট", "Reset") + '</button>' +
          '<button type="button" class="adm-btn sm" data-act="cz-draft">' + L("Draft সেভ", "Save Draft") + '</button>' +
          '<button type="button" class="adm-btn red sm" data-act="cz-publish">' + L("Publish — লাইভ করুন", "Publish — go live") + '</button>' +
          '</div></div>' + vbRestoreBannerHTML("design");
        h += '<div class="cz-tabs" role="tablist">' + tabs.map(function(t){
          return '<button type="button" role="tab" data-act="cz-tab" data-tab="' + t[0] + '" class="' + (czTab === t[0] ? "on" : "") + '">' + t[1] + '</button>';
        }).join("") + '</div>';
        h += '<div class="cz-wrap"><div class="cz-main">' + czTabHTML() + '</div>' +
          '<div class="cz-preview"><div id="czPreview">' + czPreviewHTML() + '</div>' +
          '<p class="cz-pv-note">' + L("লাইভ প্রিভিউ — Publish করলেই আসল ওয়েবসাইটে এই রূপ দেখা যাবে।", "Live preview — Publish to make the real website look like this.") + '</p></div></div>';
        setTimeout(czPaintStatus, 0);
        return h;
      }
      function czTabHTML(){
        if (czTab === "sections") return czSectionsHTML();
        if (czTab === "products") return czProductsHTML();
        if (czTab === "shop") return czShopHTML();
        return czDesignHTML();
      }
      /* Hero photo list editor, shared by the Visual Customizer and
         Theme Customization. Edits design.hero_photos in czState, so
         draft auto-save / Save Draft / Publish carry it unchanged;
         design.hero_photo mirrors the first photo for older readers. */
      function czEnsureHeroPhotos(){
        if (!czState || !czState.design) return [];
        var d = czState.design;
        if (!Array.isArray(d.hero_photos)) d.hero_photos = [];
        d.hero_photos = vbHeroPhotoList({ hero_photos: d.hero_photos });
        if (!d.hero_photos.length && d.hero_photo) d.hero_photos = [String(d.hero_photo).trim()];
        d.hero_photo = d.hero_photos[0] || "";
        return d.hero_photos;
      }
      function czHeroPhotosHTML(){
        var list = czEnsureHeroPhotos();
        var h = '<img class="cz-hero-prev" id="czHeroPrev" src="' + esc(vbSafeUrl(list[0] || "assets/img-2.jpg")) + '" alt="Hero photo" />';
        if (list.length){
          h += '<div class="cz-hero-list">' + list.map(function(src, i){
            return '<div class="cz-hero-row"><img src="' + esc(vbSafeUrl(src)) + '" alt="" />' +
              '<span class="cz-hero-row-tx"><strong>' + L("ফটো ", "Photo ") + bnDigits(i + 1) + '</strong><span>' +
              (i === 0 ? L("প্রথমে দেখাবে", "Shows first") : L("অটো-স্লাইডে আসবে", "Comes in the auto-slide")) + '</span></span>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-hero-up" data-i="' + i + '" ' + (i === 0 ? "disabled" : "") + ' aria-label="' + esc(L("উপরে নিন", "Move up")) + '">↑</button>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-hero-down" data-i="' + i + '" ' + (i === list.length - 1 ? "disabled" : "") + ' aria-label="' + esc(L("নিচে নিন", "Move down")) + '">↓</button>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-hero-del" data-i="' + i + '" aria-label="' + esc(L("ফটো সরান", "Remove photo")) + '">×</button></div>';
          }).join("") + '</div>';
        } else {
          h += '<p class="cz-sub" style="margin-top:.6rem">' + L("এখনো কোনো ফটো যোগ করা হয়নি — ডিফল্ট ছবি দেখাচ্ছে। নিচে এক বা একাধিক ফটো যোগ করুন।", "No photo added yet — the default visual is showing. Add one or more photos below.") + '</p>';
        }
        h += '<div class="adm-form-grid" style="margin-top:.8rem">' +
          '<div class="adm-field"><label>' + L("ফটো আপলোড করে যোগ করুন (একসাথে একাধিকও পারবেন)", "Add photos by upload (multiple allowed)") + '</label>' +
          '<input type="file" class="cz-file" accept="image/*" multiple data-cz-hero-file="1" /></div>' +
          '<div class="adm-field"><label for="czHeroUrl">' + L("অথবা ফটোর URL যোগ করুন", "Or add a photo URL") + '</label>' +
          '<div class="cz-hero-urlrow"><input id="czHeroUrl" type="text" placeholder="https://…" />' +
          '<button type="button" class="adm-btn sm" data-act="cz-hero-add-url">' + L("যোগ করুন", "Add") + '</button></div></div>' +
          '</div>';
        if (list.length > 1)
          h += '<p class="cz-sub" style="margin-top:.6rem">' + L("লাইভ সাইটে এই ফটোগুলো প্রতি ৫–৬ সেকেন্ডে নিজে নিজে বদলাবে। তীর বাটনে ক্রম বদলান, × বাটনে ফটো সরান। Publish করলেই লাইভ হবে।", "On the live site these photos change automatically every 5–6 seconds. Use the arrows to reorder, × to remove. Publish to go live.") + '</p>';
        return h;
      }
      function czDesignHTML(){
        var d = czState.design;
        var h = '<div class="adm-card cz-card"><h3>' + L("রঙের থিম", "Colour theme") + '</h3>' +
          '<p class="cz-sub">' + L("এক ক্লিকে তৈরি থিম বেছে নিন, অথবা নিচে নিজের রঙ বসান।", "Pick a ready theme in one click, or set your own colours below.") + '</p>' +
          '<div class="cz-presets">' + VB_PRESETS.map(function(p, i){
            return '<button type="button" class="cz-preset" data-act="cz-preset" data-i="' + i + '"><span class="cz-swatches"><i style="background:' + p.primary + '"></i><i style="background:' + p.accent + '"></i><i style="background:' + p.bg + '"></i></span>' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</button>';
          }).join("") + '</div>' +
          '<div class="cz-color-row">' +
          czColorField("design.primary", L("প্রধান রঙ (Primary)", "Primary colour")) +
          czColorField("design.accent", L("অ্যাকসেন্ট রঙ (Accent)", "Accent colour")) +
          czColorField("design.bg", L("ব্যাকগ্রাউন্ড রঙ", "Background colour")) +
          czColorField("design.text", L("লেখার রঙ", "Text colour")) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("ফন্ট ও আকৃতি", "Fonts & shape") + '</h3><div class="adm-form-grid">' +
          czField("design.font_display_bn", L("বাংলা ডিসপ্লে ফন্ট (শিরোনাম)", "Bangla display font (headings)"), { type: "select", options: VB_FONT_BN_DISPLAY.map(function(f){ return [f, f]; }) }) +
          czField("design.font_ui_bn", L("বাংলা UI ফন্ট (সাধারণ লেখা)", "Bangla UI font (body text)"), { type: "select", options: VB_FONT_BN_UI.map(function(f){ return [f, f]; }) }) +
          czField("design.font_en", L("English ফন্ট", "English font"), { type: "select", options: VB_FONT_EN.map(function(f){ return [f, f]; }) }) +
          '<div class="adm-field"><label for="cz-radius">' + L("কোণার গোলভাব (Corner radius): ", "Corner radius: ") + '<span id="czRadiusVal">' + bnDigits(d.radius) + 'px</span></label>' +
          '<input type="range" id="cz-radius" min="0" max="28" step="1" data-cz="design.radius" data-cz-type="number" value="' + d.radius + '" style="width:100%;accent-color:#2563EB" /></div>' +
          czField("design.sidebar", L("সাইডবার স্টাইল", "Sidebar style"), { type: "select", options: [["full", L("পূর্ণ সাইডবার", "Full sidebar")], ["compact", L("ছোট (আইকন) সাইডবার", "Compact icon sidebar")], ["hidden", L("সাইডবার লুকানো", "Sidebar hidden")]] }) +
          czField("design.hero_layout", L("হিরো লেআউট", "Hero layout"), { type: "select", options: [["banner", L("ব্যানার (ডিফল্ট)", "Banner (default)")], ["split", L("পূর্ণ প্রস্থ ব্যানার", "Full-width banner")], ["centered", L("মাঝখানে লেখা", "Centered text")], ["minimal", L("মিনিমাল (শুধু লেখা)", "Minimal (text only)")]] }) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("লোগো ও ফ্যাভিকন", "Logo & favicon") + '</h3>' +
          '<p class="cz-sub">' + L("ছবি আপলোড করুন অথবা ছবির URL বসান। আপলোড করা ছবি ছোট করে কনটেন্টেই সেভ হবে।", "Upload an image or paste an image URL. Uploads are resized and stored in the content.") + '</p>' +
          '<div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start">' +
          '<img class="cz-img-prev" id="czLogoPrev" src="' + esc(vbSafeUrl(d.logo || "assets/img-1.png")) + '" alt="Logo" />' +
          '<div style="flex:1;min-width:14rem"><div class="adm-field"><label for="czLogoFile">' + L("লোগো আপলোড", "Upload logo") + '</label>' +
          '<input type="file" id="czLogoFile" class="cz-file" accept="image/*" data-cz-file="design.logo" /></div>' +
          czField("design.logo", L("অথবা লোগোর URL", "Or logo URL"), { ph: "https://…" }) + '</div></div>' +
          '<div class="adm-form-grid" style="margin-top:.4rem">' +
          czField("design.favicon", L("ফ্যাভিকন (ইমোজি / অক্ষর / URL)", "Favicon (emoji / letter / URL)"), { ph: "🛍️" }) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("হিরো ফটো (অটো-স্লাইড)", "Hero photos (auto-slide)") + '</h3>' +
          '<p class="cz-sub">' + L("হোমপেজের বড় ব্যানারের ব্যাকগ্রাউন্ড ফটো। একাধিক ফটো যোগ করলে লাইভ সাইটে প্রতি ৫–৬ সেকেন্ডে নিজে নিজে বদলাবে; একটা থাকলে স্থির থাকবে। চওড়া ছবি ভালো দেখায়, যেমন 1600×700। কোনো ফটো না থাকলে ডিফল্ট ছবি দেখাবে।", "Background photos of the wide homepage banner. Add several and they change automatically every 5–6 seconds on the live site; a single photo stays still. A wide image works best, e.g. 1600×700. With no photo, the default visual shows.") + '</p>' +
          czHeroPhotosHTML() +
          '</div>';
        return h;
      }
      function czSectionsHTML(){
        var h = '<div class="adm-card cz-card"><h3>' + L("হোমপেজ সেকশন", "Homepage sections") + '</h3>' +
          '<p class="cz-sub">' + L("চোখের বাটনে সেকশন দেখান/লুকান, তীর বাটনে উপরে-নিচে সাজান।", "Use the eye button to show/hide a section, arrows to reorder.") + '</p>' +
          czState.sections.map(function(s, i){
            var def = VB_SEC_DEFS.filter(function(x){ return x.id === s.id; })[0] || { bn: s.id, en: s.id, sub_bn: "", sub_en: "" };
            return '<div class="cz-sec-row"><span class="cz-sec-name">' + esc(lang === "bn" ? def.bn : def.en) + '<span>' + esc(lang === "bn" ? def.sub_bn : def.sub_en) + '</span></span>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-sec-up" data-i="' + i + '" ' + (i === 0 ? "disabled" : "") + ' aria-label="Move up">↑</button>' +
              '<button type="button" class="cz-icon-btn" data-act="cz-sec-down" data-i="' + i + '" ' + (i === czState.sections.length - 1 ? "disabled" : "") + ' aria-label="Move down">↓</button>' +
              '<button type="button" class="cz-icon-btn cz-eye' + (s.visible === false ? " off" : "") + '" data-act="cz-sec-eye" data-i="' + i + '">' + (s.visible === false ? L("লুকানো", "Hidden") : L("দেখাচ্ছে", "Visible")) + '</button></div>';
          }).join("") + '</div>';
        h += '<div class="adm-card cz-card"><h3>' + L("হিরো লেখা", "Hero texts") + '</h3><div class="adm-form-grid">' +
          czPairFields("texts.hero_title", L("শিরোনাম (বাংলা)", "Headline (Bangla)"), L("শিরোনাম (English)", "Headline (English)")) +
          czPairFields("texts.hero_subtitle", L("উপ-শিরোনাম (বাংলা)", "Subtitle (Bangla)"), L("উপ-শিরোনাম (English)", "Subtitle (English)"), true) +
          czPairFields("texts.tagline", L("ট্যাগলাইন (বাংলা)", "Tagline (Bangla)"), L("ট্যাগলাইন (English)", "Tagline (English)")) +
          czPairFields("texts.hero_offer", L("অফার লাইন (বাংলা)", "Offer line (Bangla)"), L("অফার লাইন (English)", "Offer line (English)")) +
          czPairFields("texts.hero_cta", L("বাটনের লেখা / CTA (বাংলা)", "Button text / CTA (Bangla)"), L("বাটনের লেখা / CTA (English)", "Button text / CTA (English)")) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("অ্যানাউন্সমেন্ট বার", "Announcement bar") + '</h3>' +
          czField("texts.show_announcement", L("সাইটের উপরে অ্যানাউন্সমেন্ট বার দেখান", "Show the announcement bar at the top"), { type: "check" }) +
          '<div class="adm-form-grid">' +
          czPairFields("texts.announcement", L("অ্যানাউন্সমেন্ট (বাংলা)", "Announcement (Bangla)"), L("অ্যানাউন্সমেন্ট (English)", "Announcement (English)")) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("অফার কার্ড ও ছাড়ের লেবেল", "Promo cards & discount label") + '</h3><div class="adm-form-grid">' +
          czPairFields("texts.promo1_t", L("কার্ড ১ শিরোনাম (বাংলা)", "Card 1 title (Bangla)"), L("কার্ড ১ শিরোনাম (English)", "Card 1 title (English)")) +
          czPairFields("texts.promo1_d", L("কার্ড ১ বিবরণ (বাংলা)", "Card 1 text (Bangla)"), L("কার্ড ১ বিবরণ (English)", "Card 1 text (English)")) +
          czPairFields("texts.promo2_t", L("কার্ড ২ শিরোনাম (বাংলা)", "Card 2 title (Bangla)"), L("কার্ড ২ শিরোনাম (English)", "Card 2 title (English)")) +
          czPairFields("texts.promo2_d", L("কার্ড ২ বিবরণ (বাংলা)", "Card 2 text (Bangla)"), L("কার্ড ২ বিবরণ (English)", "Card 2 text (English)")) +
          czPairFields("texts.discount_label", L("ছাড়ের লেবেল (বাংলা, খালি রাখলে অটো)", "Discount label (Bangla, blank = auto)"), L("ছাড়ের লেবেল (English, blank = auto)", "Discount label (English, blank = auto)")) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("প্রোমো ব্যানার", "Promo banner") + '</h3><div class="adm-form-grid">' +
          czPairFields("texts.promo_title", L("ব্যানার শিরোনাম (বাংলা)", "Banner title (Bangla)"), L("ব্যানার শিরোনাম (English)", "Banner title (English)")) +
          czPairFields("texts.promo_text", L("ব্যানার লেখা (বাংলা)", "Banner text (Bangla)"), L("ব্যানার লেখা (English)", "Banner text (English)"), true) +
          czPairFields("texts.promo_btn", L("ব্যানার বাটন (বাংলা)", "Banner button (Bangla)"), L("ব্যানার বাটন (English)", "Banner button (English)")) +
          '</div></div>';
        return h;
      }
      function czProductsHTML(){
        var h = '<div class="adm-card cz-card"><h3>' + L("পণ্য যোগ / এডিট", "Add / edit products") + '</h3>' +
          '<p class="cz-sub">' + L("নতুন পণ্য যোগ বা existing পণ্য এডিট করলে বড় product sub-page editor খুলবে। সেখানে ছবি, বিবরণ, দাম, পাইকারি মূল্য, স্টক ও variant বসালে homepage card আর sub-page নিজে নিজে তৈরি/আপডেট হবে।",
            "Adding a new product or editing an existing one opens the full product sub-page editor. Set the photo, description, prices, wholesale cost, stock and variants there — the homepage card and sub-page are created or updated automatically.") + '</p>' +
          '<button type="button" class="adm-btn" data-act="cz-prod-add">+ ' + L("নতুন পণ্য যোগ করুন", "Add product") + '</button></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("সব পণ্য", "All products") + ' (' + bnDigits(czProducts.length) + ')</h3>' +
          czProducts.map(function(p){
            return '<div class="cz-prod-row">' + (p.img ? '<img src="' + esc(vbSafeUrl(p.img)) + '" alt="' + esc(lang === "bn" ? (p.name_bn || p.name_en) : (p.name_en || p.name_bn)) + '" />' : '<img alt="" />') +
              '<span class="cz-pn"><strong>' + esc(lang === "bn" ? p.name_bn : p.name_en) + '</strong><span>' +
              taka(p.price) + (p.old_price ? ' · <s>' + taka(p.old_price) + '</s>' : "") + ' · ' + L("স্টক", "Stock") + ' ' + bnDigits(p.stock) + ' · ' + esc(p.cat) + (p.sizes && p.sizes.length ? ' · ' + L("সাইজ", "Sizes") + ': ' + esc(p.sizes.join(", ")) : '') + '</span>' +
              (p.featured ? '<span class="cz-tag">' + L("ফিচার্ড", "Featured") + '</span>' : "") +
              (p.trending ? '<span class="cz-tag trend">' + L("ট্রেন্ডিং", "Trending") + '</span>' : "") +
              (p.badge ? '<span class="cz-tag">' + esc(p.badge) + '</span>' : "") +
              (p.active === false ? '<span class="cz-tag off">' + L("বন্ধ", "Inactive") + '</span>' : "") +
              '</span>' +
              '<button type="button" class="adm-btn ghost sm" data-act="cz-prod-edit" data-id="' + esc(p.id) + '">' + L("এডিট", "Edit") + '</button>' +
              '<button type="button" class="adm-btn ghost sm" data-act="cz-prod-toggle" data-id="' + esc(p.id) + '">' + (p.active === false ? L("চালু", "Enable") : L("বন্ধ", "Disable")) + '</button>' +
              '<button type="button" class="adm-btn red sm" data-act="cz-prod-del" data-id="' + esc(p.id) + '">' + L("ডিলিট", "Delete") + '</button></div>';
          }).join("") + '</div>';
        var ec = czCatEdit != null ? czCats.filter(function(c){ return c.slug === czCatEdit; })[0] : null;
        h += '<div class="adm-card cz-card"><h3>' + L("ক্যাটাগরি", "Categories") + '</h3>' +
          '<div class="adm-form-grid">' +
          '<div class="adm-field"><label for="czcNameBn">' + L("নাম (বাংলা)", "Name (Bangla)") + '</label><input id="czcNameBn" value="' + esc(ec ? ec.name_bn : "") + '" /></div>' +
          '<div class="adm-field"><label for="czcNameEn">' + L("নাম (English)", "Name (English)") + '</label><input id="czcNameEn" value="' + esc(ec ? ec.name_en : "") + '" /></div>' +
          '<div class="adm-field"><label for="czcSlug">' + L("স্লাগ (ইংরেজি, ছোট হাতের)", "Slug (lowercase English)") + '</label><input id="czcSlug" value="' + esc(ec ? ec.slug : "") + '" placeholder="gift-items" /></div>' +
          '<div class="adm-field"><label for="czcImg">' + L("ছবির URL / পথ", "Image URL / path") + '</label><input id="czcImg" value="' + esc(ec ? ec.img || "" : "") + '" /></div>' +
          '</div><div style="display:flex;gap:.55rem;flex-wrap:wrap;margin-top:.7rem">' +
          '<button type="button" class="adm-btn" data-act="cz-cat-save">' + (ec ? L("ক্যাটাগরি আপডেট", "Update category") : L("ক্যাটাগরি যোগ করুন", "Add category")) + '</button>' +
          (ec ? '<button type="button" class="adm-btn ghost" data-act="cz-cat-cancel">' + L("বাতিল", "Cancel") + '</button>' : "") + '</div>' +
          czCats.map(function(c){
            return '<div class="cz-prod-row">' + (c.img ? '<img src="' + esc(vbSafeUrl(c.img)) + '" alt="' + esc(lang === "bn" ? (c.name_bn || c.name_en) : (c.name_en || c.name_bn)) + '" />' : '<img alt="" />') +
              '<span class="cz-pn"><strong>' + esc(lang === "bn" ? c.name_bn : c.name_en) + '</strong><span>' + esc(c.slug) + ' · ' + bnDigits(czProducts.filter(function(p){ return p.cat === c.slug; }).length) + ' ' + L("টি পণ্য", "products") + '</span></span>' +
              '<button type="button" class="adm-btn ghost sm" data-act="cz-cat-edit" data-id="' + esc(c.slug) + '">' + L("এডিট", "Edit") + '</button>' +
              '<button type="button" class="adm-btn red sm" data-act="cz-cat-del" data-id="' + esc(c.slug) + '">' + L("ডিলিট", "Delete") + '</button></div>';
          }).join("") + '</div>';
        return h;
      }
      function czShopHTML(){
        var h = '<div class="adm-card cz-card"><h3>' + L("যোগাযোগ ও ডেলিভারি", "Contact & delivery") + '</h3><div class="adm-form-grid">' +
          czField("shop.whatsapp", L("WhatsApp নম্বর", "WhatsApp number"), { ph: "01325-252615" }) +
          czField("shop.facebook", "Facebook URL", { ph: "https://www.facebook.com/…" }) +
          czPairFields("shop.address", L("শপের ঠিকানা (বাংলা) — ফুটারে দেখাবে", "Shop address (Bangla) — shown in footer"), L("শপের ঠিকানা (English) — ফুটারে দেখাবে", "Shop address (English) — shown in footer")) +
          czField("shop.delivery_charge_home_district", L("ডেলিভারি চার্জ — বরিশাল জেলা (৳)", "Delivery charge — Barishal district (৳)"), { type: "number" }) +
          czField("shop.delivery_charge_other_district", L("ডেলিভারি চার্জ — অন্য জেলা (৳)", "Delivery charge — other districts (৳)"), { type: "number" }) +
          czPairFields("shop.hours", L("দোকানের সময় (বাংলা)", "Shop hours (Bangla)"), L("দোকানের সময় (English)", "Shop hours (English)")) +
          czField("shop.currency", L("মুদ্রার চিহ্ন", "Currency symbol"), { ph: "৳" }) +
          '</div>' +
          czField("shop.cod", L("ক্যাশ অন ডেলিভারি (COD) চালু", "Cash on Delivery (COD) enabled"), { type: "check" }) +
          '</div>';
        h += '<div class="adm-card cz-card"><h3>' + L("অ্যানালিটিক্স ও অনলাইন পেমেন্ট", "Analytics & online payment") + '</h3>' +
          '<p class="cz-sub">' + L("Facebook Pixel / Google Analytics ID বসালে বিজ্ঞাপনের ফল মাপা যাবে (PageView, কার্ট, চেকআউট, অর্ডার ইভেন্ট)। খালি রাখলে কোনো ট্র্যাকিং চলবে না। bKash/Nagad মার্চেন্ট নম্বর সেভ করে রাখুন — চেকআউটে আপাতত “শীঘ্রই আসছে” দেখাবে।",
            "Add a Facebook Pixel / Google Analytics ID to measure ad results (PageView, cart, checkout and purchase events). Leave blank for no tracking. Save bKash/Nagad merchant numbers here — checkout shows them as “Coming soon” for now.") + '</p><div class="adm-form-grid">' +
          czField("shop.fb_pixel_id", "Facebook Pixel ID", { ph: "123456789012345" }) +
          czField("shop.ga_measurement_id", "Google Analytics ID", { ph: "G-XXXXXXXXXX" }) +
          czField("shop.bkash_number", L("bKash মার্চেন্ট নম্বর", "bKash merchant number"), { ph: "01XXXXXXXXX" }) +
          czField("shop.nagad_number", L("Nagad মার্চেন্ট নম্বর", "Nagad merchant number"), { ph: "01XXXXXXXXX" }) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("ওয়েবসাইটের নাম ও শিরোনাম", "Website name & title") + '</h3><div class="adm-form-grid">' +
          czPairFields("shop.site_name", L("ওয়েবসাইটের নাম (বাংলা)", "Website name (Bangla)"), L("ওয়েবসাইটের নাম (English)", "Website name (English)")) +
          czPairFields("shop.browser_title", L("ব্রাউজার শিরোনাম (বাংলা)", "Browser title (Bangla)"), L("ব্রাউজার শিরোনাম (English)", "Browser title (English)")) +
          czPairFields("shop.delivery_note", L("ডেলিভারি নোট (বাংলা) — ফুটারে দেখাবে", "Delivery note (Bangla) — shown in footer"), L("ডেলিভারি নোট (English) — ফুটারে দেখাবে", "Delivery note (English) — shown in footer")) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("ফুটার ক্রেডিট", "Footer credits") + '</h3>' +
          '<p class="cz-sub">' + L("হোমপেজের একদম নিচে দেখাবে। কোনো ঘর খালি রাখলে সেটি কাস্টমারদের দেখাবে না।", "Shown at the very bottom of the homepage footer. Leave a field empty and customers will not see it.") + '</p><div class="adm-form-grid">' +
          czPairFields("shop.credits.creator", L("Website তৈরি করেছেন — নাম (বাংলা)", "Website created by — name (Bangla)"), L("Website তৈরি করেছেন — নাম (English)", "Website created by — name (English)")) +
          czPairFields("shop.credits.ceo", L("CEO — নাম (বাংলা)", "CEO — name (Bangla)"), L("CEO — নাম (English)", "CEO — name (English)")) +
          czPairFields("shop.credits.extra_label", L("অতিরিক্ত ক্রেডিটের লেবেল (বাংলা), যেমন: ডেভেলপ করেছেন", "Extra credit label (Bangla), e.g. Developed by"), L("অতিরিক্ত ক্রেডিটের লেবেল (English)", "Extra credit label (English)")) +
          czPairFields("shop.credits.extra_name", L("অতিরিক্ত ক্রেডিটের নাম (বাংলা)", "Extra credit name (Bangla)"), L("অতিরিক্ত ক্রেডিটের নাম (English)", "Extra credit name (English)")) +
          '</div></div>';
        h += '<div class="adm-card cz-card"><h3>' + L("ফুটার, About ও যোগাযোগের লেখা", "Footer, about & contact texts") + '</h3><div class="adm-form-grid">' +
          czPairFields("shop.footer", L("ফুটার লেখা (বাংলা)", "Footer text (Bangla)"), L("ফুটার লেখা (English)", "Footer text (English)"), true) +
          czPairFields("shop.about", L("About লেখা (বাংলা)", "About text (Bangla)"), L("About লেখা (English)", "About text (English)"), true) +
          czPairFields("shop.contact", L("যোগাযোগের লেখা (বাংলা)", "Contact text (Bangla)"), L("যোগাযোগের লেখা (English)", "Contact text (English)")) +
          '</div></div>';
        return h;
      }
      function czPreviewHTML(){
        if (!czState) return "";
        var d = czState.design, t = czState.texts, sh = czState.shop;
        var bn = lang === "bn";
        function tx(v){ return v ? esc(bn ? (v.bn || v.en || "") : (v.en || v.bn || "")) : ""; }
        var pal = vbThemePalette(vbHexOk(d.primary) ? d.primary : "#1a1a1a",
          vbHexOk(d.bg) ? d.bg : "#faf8f5", vbHexOk(d.text) ? d.text : "#1a1a1a");
        var primary = pal.primary, bg = pal.canvas, text = pal.ink;
        var radius = Math.max(0, Math.min(28, Number(d.radius) || 0));
        var fontDisp = '"' + vbSafeFont(d.font_display_bn) + '","' + vbSafeFont(d.font_en) + '",sans-serif';
        var fontBody = bn ? '"' + vbSafeFont(d.font_ui_bn) + '","' + vbSafeFont(d.font_en) + '",sans-serif' : '"' + vbSafeFont(d.font_en) + '","' + vbSafeFont(d.font_ui_bn) + '",sans-serif';
        var feat = czProducts.filter(function(p){ return p.active !== false && p.featured; });
        if (!feat.length) feat = czProducts.filter(function(p){ return p.active !== false; }).slice(0, 4);
        var trend = czProducts.filter(function(p){ return p.active !== false && p.trending; });
        if (!trend.length) trend = czProducts.filter(function(p){ return p.active !== false && feat.indexOf(p) < 0; }).slice(0, 4);
        function card(p){
          var off = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
          return '<div class="cz-pv-card" style="border-radius:' + radius + 'px;background:' + vbShade(bg, vbLum(bg) < 0.5 ? 7 : -4) + '">' +
            (p.img ? '<img src="' + esc(vbSafeUrl(p.img)) + '" alt="' + esc(bn ? (p.name_bn || p.name_en) : (p.name_en || p.name_bn)) + '" />' : '<img alt="" />') +
            '<div class="cz-pv-cb">' +
            (p.badge ? '<span class="cz-pv-badge" style="background:' + primary + '">' + esc(p.badge) + '</span>' : (off ? '<span class="cz-pv-badge" style="background:' + primary + '">-' + bnDigits(off) + '%</span>' : "")) +
            '<strong>' + esc(bn ? (p.name_bn || p.name_en) : (p.name_en || p.name_bn)) + '</strong>' +
            (p.rating ? '<span style="font-size:.74rem;opacity:.75">★ ' + bnDigits(Number(p.rating).toFixed(1)) + '</span><br />' : "") +
            '<span class="cz-pv-price" style="color:' + primary + '">' + esc(sh.currency || "৳") + bnDigits(Number(p.price).toLocaleString("en-IN")) + '</span>' +
            (p.old_price ? '<span class="cz-pv-old">' + esc(sh.currency || "৳") + bnDigits(Number(p.old_price).toLocaleString("en-IN")) + '</span>' : "") +
            '</div></div>';
        }
        var secHTML = {
          hero: '<div class="cz-pv-photo"><img src="' + esc(vbSafeUrl(vbHeroPhotoList(d)[0] || "assets/img-2.jpg")) + '" alt="Viral Bazar hero photo" />' +
            '<span style="background:linear-gradient(to bottom,transparent 38%,' + bg + ' 97%)"></span></div>' +
            '<div class="cz-pv-hero" style="border-radius:' + radius + 'px;background:linear-gradient(110deg,' + bg + ',' + vbShade(primary, -38) + ' 55%,' + primary + ');font-family:' + fontDisp + (d.hero_layout === "centered" ? ";text-align:center" : "") + '">' +
            '<h4>' + tx(t.hero_title) + '</h4>' +
            '<p style="font-family:' + fontBody + '">' + tx(t.hero_subtitle) + '</p>' +
            '<span class="cz-pv-offer" style="display:block;margin:.35rem 0 .55rem">' + tx(t.hero_offer) + '</span>' +
            '<span class="cz-pv-cta">' + tx(t.hero_cta) + ' →</span></div>',
          promo: '<div class="cz-pv-promos">' +
            '<div class="cz-pv-promo" style="background:' + primary + ';border-radius:' + radius + 'px"><strong>' + tx(t.discount_label && (t.discount_label.bn || t.discount_label.en) ? t.discount_label : t.promo1_t) + '</strong>' + tx(t.promo1_d) + '</div>' +
            '<div class="cz-pv-promo" style="background:' + vbShade(bg, vbLum(bg) < 0.5 ? 14 : -10) + ';border-radius:' + radius + 'px"><strong>' + tx(t.promo2_t) + '</strong>' + tx(t.promo2_d) + '</div>' + '</div>',
          categories: '<div><p class="cz-pv-sec-t" style="font-family:' + fontDisp + '">' + tx(t.cat_title) + '</p><div class="cz-pv-pills">' +
            czCats.filter(function(c){ return c.active !== false; }).map(function(c){ return '<span>' + esc(bn ? (c.name_bn || c.name_en) : (c.name_en || c.name_bn)) + '</span>'; }).join("") + '</div></div>',
          featured: '<div><p class="cz-pv-sec-t" style="font-family:' + fontDisp + '">' + tx(t.feat_title) + '</p><div class="cz-pv-grid">' + feat.slice(0, 4).map(card).join("") + '</div></div>',
          trust: '<div class="cz-pv-strip"><span>' + L("দ্রুত ডেলিভারি — সারা বাংলাদেশে", "Fast delivery — across Bangladesh") + '</span><span>' + (sh.cod === false ? L("অগ্রিম পেমেন্ট", "Advance payment") : L("ক্যাশ অন ডেলিভারি", "Cash on delivery")) + '</span><span>WhatsApp: ' + esc(sh.whatsapp || "") + '</span><span>' + tx(sh.hours) + '</span></div>',
          trending: '<div><p class="cz-pv-sec-t" style="font-family:' + fontDisp + '">' + tx(t.trending_title) + '</p><div class="cz-pv-grid">' + trend.slice(0, 4).map(card).join("") + '</div></div>',
          testimonials: '<div><p class="cz-pv-sec-t" style="font-family:' + fontDisp + '">' + tx(t.testi_title) + '</p><p class="cz-pv-quote">' + esc(L("আসল কাস্টমার রিভিউ (নাম, নোট, স্টার রেটিং) পেজের একদম নিচে দেখায়।", "Real customer reviews (name, note, star rating) show at the very bottom of the page.")) + '</p></div>',
          tips: '<div><p class="cz-pv-sec-t" style="font-family:' + fontDisp + '">' + tx(t.tips_title) + '</p><div class="cz-pv-strip">' + (czTips || TIPS).slice(0, 2).map(function(x){ return '<span>' + esc(bn ? x.t_bn : x.t_en) + '</span>'; }).join("") + '</div></div>'
        };
        var body = czState.sections.filter(function(s){ return s.visible !== false; })
          .map(function(s){ return secHTML[s.id] || ""; }).join("");
        return '<div class="cz-phone" style="background:' + bg + ';color:' + text + ';font-family:' + fontBody + '">' +
          (t.show_announcement && t.announcement && (t.announcement.bn || t.announcement.en)
            ? '<div class="cz-pv-ann" style="background:' + primary + '">' + tx(t.announcement) + '</div>' : "") +
          '<div class="cz-pv-head"><img src="' + esc(vbSafeUrl(d.logo || "assets/img-1.png")) + '" alt="Viral Bazar logo" /><strong style="font-family:' + fontDisp + '">' + (tx(sh.site_name) || "Viral Bazar") + '</strong>' +
          '<span style="margin-left:auto;font-size:.74rem;opacity:.7">' + esc(sh.whatsapp || "") + '</span></div>' +
          '<div class="cz-pv-body">' + body +
          '<p style="font-size:.76rem;opacity:.65;line-height:1.6;margin:0">' + tx(sh.footer) + '</p>' +
          (vbCreditParts(sh.credits, bn ? "bn" : "en").length
            ? '<p style="font-size:.74rem;opacity:.65;line-height:1.6;margin:0">' + vbCreditParts(sh.credits, bn ? "bn" : "en").map(function(x){ return esc(x.label) + ': <strong>' + esc(x.name) + '</strong>'; }).join(" · ") + '</p>' : "") +
          '</div></div>';
      }
      function czPaintPreview(){
        var el = document.getElementById("czPreview");
        if (el) el.innerHTML = czPreviewHTML();
        if (typeof tcPaintPreview === "function") tcPaintPreview();
        var lp = document.getElementById("tcLogoPrev");
        if (lp && czState) lp.src = vbSafeUrl(czState.design.logo) || "assets/img-1.png";
        var hp = document.getElementById("czHeroPrev");
        if (hp && czState) hp.src = vbSafeUrl(czEnsureHeroPhotos()[0]) || "assets/img-2.jpg";
      }
