/* ============================================================
   Viral Bazar — 16-live-content-and-init.js
   LIVE dynamic layer: renders from Supabase so admin/AI edits go live without redeploy. Language, events, init.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ============================================================
         LIVE CONTENT LAYER — AI / API-editable storefront (Supabase)
         ------------------------------------------------------------
         The storefront renders from Supabase when rows exist, so an
         AI agent (Muse or any other) or the admin can change the
         LIVE site through the Supabase REST/SQL API with NO redeploy:
         edit a row, and open pages pick it up within ~3 minutes
         (or on tab focus). Public reads use the publishable key only;
         writes must go through an authenticated admin / service-role
         API — never put a secret key in this file.

         Tables read (public SELECT policy required; missing tables,
         RLS blocks and network failures fall back to the embedded
         defaults — which contain NO sample products or testimonials,
         so the shop shows an honest empty state instead):
           1. site_content  key text, value jsonb, is_published bool
              Keys: hero_title, hero_subtitle, tagline, hero_offer,
              announcement (top bar), about_text, footer_text,
              promo_kicker, promo_title, promo_text, promo_link,
              hero_image, hero_product_id, whatsapp, facebook,
              delivery_charge_home_district,
              delivery_charge_other_district, site_name, hours —
              plus any STR key (e.g. "promo_title"). A value may be a
              plain string, a number, or {"bn": "...", "en": "..."};
              "<key>_bn" / "<key>_en" rows also work, and nested
              objects expand (key "hero", value {"title_bn": ...}).
           2. products      active rows are the only products shown:
              name_bn/name_en, description_bn/description_en (or
              description), category (slug/name) or category_id,
              price, compare_at_price (or old_price), stock_quantity,
              image_url, is_active, is_featured, sort_order, rating.
           3. banners       first active row drives the promo banner
              (title/subtitle/link/button_text; image_url with
              placement "hero" becomes the hero image).
              categories    slug, name_bn/name_en, image_url, sort.
              shop_settings {"settings": {...}} or flat columns:
              shop_name, whatsapp, facebook, delivery_charge_home_district,
              delivery_charge_other_district, tagline.
         Priority: site_content > banners > shop_settings > embedded.
         The last good payload is cached in localStorage
         (vb_live_content_v1) so repeat visits render instantly,
         then refresh in the background.
         ============================================================ */
      var DYN_BASE = {
        settings: JSON.parse(JSON.stringify(SETTINGS)),
        cats: JSON.parse(JSON.stringify(CATS)),
        products: JSON.parse(JSON.stringify(PRODUCTS)),
        testis: JSON.parse(JSON.stringify(TESTIS)),
        str: JSON.parse(JSON.stringify(STR)),
        featured: FEATURED_IDS.slice()
      };
      var dynHeroId = null, dynPromoLink = "";
      var dynLastPayload = null, dynLastStr = "", dynInFlight = false, dynLastFetch = 0, dynPendingRender = false;
      var DYN_CACHE_KEY = "vb_live_content_v6"; /* v6: drops payloads cached before local known-SKU image preference */
      var dynRetryCount = 0, dynRetryTimer = null;
      var DYN_TABLES = [
        ["site_content", "site_content?select=*&limit=500"],
        ["products", "products?select=*&limit=500"],
        ["banners", "banners?select=*&limit=100"],
        ["categories", "categories?select=*&limit=200"],
        ["shop_settings", "shop_settings?select=*&limit=20"],
        ["team_members", "team_members?select=*&order=sort_order.asc,created_at.asc&limit=200"]
      ];

      function dynClone(v){ return JSON.parse(JSON.stringify(v)); }
      function dynText(v){
        if (v === null || v === undefined) return "";
        if (typeof v === "object"){
          var nested = dynPick(v, ["text", "value", "title", "label", "bn", "en"]);
          return nested === undefined ? "" : dynText(nested);
        }
        return String(v).replace(/<[^>]*>/g, "").trim();
      }
      function dynNum(v){
        if (v === null || v === undefined || v === "") return null;
        var n = Number(String(v).replace(/[^0-9.\-]/g, ""));
        return isFinite(n) ? n : null;
      }
      function dynPick(row, keys){
        if (!row || typeof row !== "object") return undefined;
        for (var i = 0; i < keys.length; i++){
          if (row[keys[i]] !== undefined && row[keys[i]] !== null && row[keys[i]] !== "") return row[keys[i]];
        }
        return undefined;
      }
      function dynRowLive(row){
        if (!row || typeof row !== "object") return false;
        if (row.deleted_at) return false; /* soft-deleted: hidden from shop */
        if (row.is_published === false || row.published === false) return false;
        if (row.is_active === false || row.active === false) return false;
        var st = String(row.status || row.state || "").toLowerCase();
        if (st === "draft" || st === "unpublished" || st === "archived" || st === "inactive" || st === "hidden") return false;
        return true;
      }
      function dynSlug(v){
        var s = dynText(v).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        return s || "";
      }
      function dynBnDigits(v){
        var d = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
        return String(v).replace(/[0-9]/g, function(c){ return d[+c]; });
      }
      function dynSafeUrl(v){
        var u = dynText(v);
        if (!u) return "";
        if (/^(https?:\/\/|\/|\.\/|\.\.\/|assets\/|#)/i.test(u)) return u;
        if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
        return "";
      }
      /* A content value -> {bn, en} (either may be undefined).
         Plain strings go to the language they are written in, so a
         Bangla-only edit never clobbers the English text and vice versa. */
      function dynPair(v){
        if (v === null || v === undefined) return null;
        if (typeof v === "object"){
          var bn = dynPick(v, ["bn", "text_bn", "value_bn", "bangla", "bn_text"]);
          var en = dynPick(v, ["en", "text_en", "value_en", "english", "en_text"]);
          if (bn === undefined && en === undefined){
            var t = dynPick(v, ["text", "value", "title", "label"]);
            return t === undefined ? null : dynPair(t);
          }
          return { bn: bn === undefined ? undefined : dynText(bn), en: en === undefined ? undefined : dynText(en) };
        }
        var str = dynText(v);
        if (!str) return null;
        return /[ঀ-৿]/.test(str) ? { bn: str } : { en: str };
      }
      function dynSetPair(obj, bnKey, enKey, v){
        var p = dynPair(v);
        if (!p) return false;
        if (p.bn) obj[bnKey] = p.bn;
        if (p.en) obj[enKey] = p.en;
        return !!(p.bn || p.en);
      }
      function dynSetStr(key, v){
        if (!STR[key]) STR[key] = ["", ""];
        var p = dynPair(v);
        if (!p) return;
        /* Live content must never reintroduce a fixed delivery
           charge claim (footer/hero/announcement/pages). */
        if (p.bn) STR[key][0] = vbScrubFixedDeliveryText(p.bn, true, STR[key][0]);
        if (p.en) STR[key][1] = vbScrubFixedDeliveryText(p.en, false, STR[key][1]);
      }
      function dynNormKey(k){
        return String(k || "").trim().toLowerCase().replace(/[\s\-]+/g, "_");
      }
      /* site_content rows -> flat key/value map (nested objects expand). */
      function dynContentMap(rows){
        var map = {};
        (rows || []).forEach(function(row){
          /* site_content: value = published, draft_value = pending edit.
             A row being edited (status "draft") still serves its last
             published value; only brand-new drafts stay hidden. */
          var hasPublished = row && row.value !== undefined && row.value !== null &&
            !(typeof row.value === "object" && !Array.isArray(row.value) && !Object.keys(row.value).length);
          if (!dynRowLive(row) && !hasPublished) return;
          if (row && (row.is_published === false || row.published === false)) return;
          var key = dynNormKey(dynPick(row, ["key", "content_key", "name", "slug"]));
          if (!key) return;
          var value = dynPick(row, ["value", "content", "data", "payload", "settings"]);
          if (value === undefined){
            var bn = dynPick(row, ["value_bn", "text_bn", "bn"]);
            var en = dynPick(row, ["value_en", "text_en", "en"]);
            if (bn !== undefined || en !== undefined) value = { bn: bn, en: en };
            else value = dynPick(row, ["body", "text"]);
          }
          if (value === undefined) return;
          var loc = dynNormKey(dynPick(row, ["locale", "lang", "language"]) || "");
          if ((loc === "bn" || loc === "en") && typeof value !== "object") key = key + "_" + loc;
          map[key] = value;
          if (value && typeof value === "object" && !Array.isArray(value)){
            var isPair = value.bn !== undefined || value.en !== undefined;
            if (!isPair){
              Object.keys(value).forEach(function(sub){
                map[key + "_" + dynNormKey(sub)] = value[sub];
                if (["settings", "site", "shop", "general", "store"].indexOf(key) > -1 && map[dynNormKey(sub)] === undefined){
                  map[dynNormKey(sub)] = value[sub];
                }
              });
            }
          }
        });
        return map;
      }
      function dynGet(map, aliases){
        for (var i = 0; i < aliases.length; i++){
          if (map[aliases[i]] !== undefined) return map[aliases[i]];
        }
        return undefined;
      }
      function dynApplyWhatsapp(v){
        var raw = dynText(v);
        var digits = raw.replace(/[^0-9]/g, "");
        if (digits.length < 10) return;
        var intl, local;
        if (digits.indexOf("880") === 0 && digits.length === 13){ intl = "+" + digits; local = "0" + digits.slice(3); }
        else if (digits.indexOf("01") === 0 && digits.length === 11){ intl = "+880" + digits.slice(1); local = digits; }
        else { intl = "+" + digits; local = ""; }
        SETTINGS.whatsapp = intl;
        SETTINGS.whatsapp_display = local ? (local.slice(0, 5) + "-" + local.slice(5)) : raw;
      }
      /* Zone rates only. Legacy flat-charge keys from the backend
         (delivery_charge_flat etc.) are deliberately ignored so a
         fixed charge can never come back onto the site. */
      function dynApplyDelivery(home, other){
        var h = dynNum(home), o = dynNum(other);
        if (h !== null && h >= 0) SETTINGS.delivery_charge_home_district = h;
        if (o !== null && o >= 0) SETTINGS.delivery_charge_other_district = o;
        STR.delivery_flat = ["ডেলিভারি চার্জ এলাকা অনুযায়ী", "Delivery charge depends on your area"];
        STR.delivery_flat_amt = ["ডেলিভারি চার্জ এলাকা অনুযায়ী", "Delivery charge depends on your area"];
        STR.delivery_by_district = ["এলাকা অনুযায়ী চার্জ", "charge depends on your area"];
        STR.delivery_pick_district = ["জেলা বেছে নিলে ডেলিভারি চার্জ দেখাবে", "Pick your district to see the delivery charge"];
        STR.delivery_estimate = ["এলাকা অনুযায়ী", "depends on your area"];
        STR.delivery_inside = ["বরিশাল জেলা", "Barishal district"];
        STR.delivery_outside = ["অন্য জেলা", "Other districts"];
        if (STR.tb_cod && vbHasFixedDeliveryClaim(STR.tb_cod.join(" ")))
          STR.tb_cod = ["ক্যাশ অন ডেলিভারি", "Cash on delivery"];
        scrubDeliveryNoteSettings();
        if (typeof paintDeliveryUI === "function") paintDeliveryUI();
        if (typeof updateTotals === "function") updateTotals();
      }
      /* Shared settings shape: shop_settings object or site_content map. */
      function dynApplySettings(src, isContent){
        if (!src || typeof src !== "object") return;
        function g(aliases){ return isContent ? dynGet(src, aliases) : dynPick(src, aliases); }
        var v;
        v = g(["site_name", "shop_name", "store_name", "name"]);
        if (v !== undefined && dynText(v)) SETTINGS.site_name = dynText(v);
        v = g(["tagline"]);
        if (v !== undefined) dynSetPair(SETTINGS, "tagline_bn", "tagline_en", v);
        dynSetPair(SETTINGS, "tagline_bn", "tagline_en", { bn: g(["tagline_bn"]), en: g(["tagline_en"]) });
        v = g(["whatsapp", "whatsapp_number", "shop_whatsapp", "phone", "mobile", "contact_number"]);
        if (v !== undefined) dynApplyWhatsapp(v);
        v = g(["whatsapp_display", "phone_display"]);
        if (v !== undefined && dynText(v)) SETTINGS.whatsapp_display = dynText(v);
        v = g(["facebook", "facebook_url", "facebook_page", "shop_facebook", "fb_url"]);
        if (v !== undefined && dynSafeUrl(v)) SETTINGS.facebook = dynSafeUrl(v);
        dynApplyDelivery(
          g(["delivery_charge_home_district", "delivery_home_district", "home_district_charge"]),
          g(["delivery_charge_other_district", "delivery_other_district", "other_district_charge"])
        );
        v = g(["site_title", "doc_title", "title"]);
        if (v !== undefined && isContent) dynSetStr("doc_title", v);
        v = g(["hours", "opening_hours", "business_hours"]);
        if (v !== undefined) dynSetStr("tb_hours", v);
        v = g(["fb_pixel_id", "facebook_pixel_id", "meta_pixel_id", "pixel_id"]);
        if (v !== undefined) SETTINGS.fb_pixel_id = dynText(v);
        v = g(["ga_measurement_id", "google_analytics_id", "ga_id", "gtag_id", "analytics_id"]);
        if (v !== undefined) SETTINGS.ga_measurement_id = dynText(v);
        v = g(["bkash_number", "bkash_merchant", "bkash"]);
        if (v !== undefined) SETTINGS.bkash_number = dynText(v);
        v = g(["nagad_number", "nagad_merchant", "nagad"]);
        if (v !== undefined) SETTINGS.nagad_number = dynText(v);
        dynSetPair(SETTINGS, "site_name_bn", "site_name_en", { bn: g(["site_name_bn"]), en: g(["site_name_en"]) });
        dynSetPair(SETTINGS, "browser_title_bn", "browser_title_en", g(["browser_title"]));
        dynSetPair(SETTINGS, "delivery_note_bn", "delivery_note_en", g(["delivery_note"]));
        scrubDeliveryNoteSettings();
        dynSetPair(SETTINGS, "footer_creator_bn", "footer_creator_en", g(["footer_creator", "website_creator", "created_by"]));
        dynSetPair(SETTINGS, "footer_ceo_bn", "footer_ceo_en", g(["footer_ceo", "ceo"]));
        dynSetPair(SETTINGS, "footer_extra_label_bn", "footer_extra_label_en", g(["footer_extra_label"]));
        dynSetPair(SETTINGS, "footer_extra_name_bn", "footer_extra_name_en", g(["footer_extra_name"]));
        /* Shop address (footer Contact column). An explicit empty pair
           is honoured too, so clearing it in admin really hides it. */
        var addrV = g(["shop_address"]);
        if (addrV !== undefined && addrV !== null){
          if (typeof addrV === "object"){
            SETTINGS.shop_address_bn = dynText(addrV.bn || "");
            SETTINGS.shop_address_en = dynText(addrV.en || "");
            dynAddrFromSettings = true;
          } else if (dynSetPair(SETTINGS, "shop_address_bn", "shop_address_en", addrV)){
            dynAddrFromSettings = true;
          }
        }
        var addrBn = g(["shop_address_bn"]), addrEn = g(["shop_address_en"]);
        if (addrBn !== undefined || addrEn !== undefined){
          if (addrBn !== undefined) SETTINGS.shop_address_bn = dynText(addrBn);
          if (addrEn !== undefined) SETTINGS.shop_address_en = dynText(addrEn);
          dynAddrFromSettings = true;
        }
        vbGrowthSettingsApply();
      }
      function dynApplyContent(map){
        if (!map || !Object.keys(map).length) return;
        dynApplySettings(map, true);
        dynSetPair(SETTINGS, "hero_title_bn", "hero_title_en", dynGet(map, ["hero_title", "hero_heading", "headline"]));
        dynSetPair(SETTINGS, "hero_title_bn", "hero_title_en", { bn: map.hero_title_bn, en: map.hero_title_en });
        dynSetPair(SETTINGS, "hero_subtitle_bn", "hero_subtitle_en", dynGet(map, ["hero_subtitle", "hero_sub", "hero_description", "hero_text"]));
        dynSetPair(SETTINGS, "hero_subtitle_bn", "hero_subtitle_en", { bn: map.hero_subtitle_bn, en: map.hero_subtitle_en });
        dynSetPair(SETTINGS, "about_text_bn", "about_text_en", dynGet(map, ["about_text", "about", "about_us"]));
        dynSetPair(SETTINGS, "about_text_bn", "about_text_en", { bn: map.about_text_bn, en: map.about_text_en });
        dynSetPair(SETTINGS, "footer_text_bn", "footer_text_en", dynGet(map, ["footer_text", "footer"]));
        dynSetPair(SETTINGS, "footer_text_bn", "footer_text_en", { bn: map.footer_text_bn, en: map.footer_text_en });
        SETTINGS.footer_text_bn = vbScrubFixedDeliveryText(SETTINGS.footer_text_bn, true, "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।");
        SETTINGS.footer_text_en = vbScrubFixedDeliveryText(SETTINGS.footer_text_en, false, "Cash on delivery all over Bangladesh.");
        var offer = dynGet(map, ["hero_offer", "offer", "offer_text"]);
        if (offer !== undefined) dynSetStr("hero_offer", offer);
        var ann = dynGet(map, ["announcement", "announcement_bar", "announcement_text", "topbar", "top_bar", "notice"]);
        if (ann !== undefined) dynSetStr("tb_cod", ann);
        var pk = dynGet(map, ["promo_kicker", "promo_label"]);
        if (pk !== undefined) dynSetStr("promo_kicker", pk);
        var pt = dynGet(map, ["promo_title", "promo_heading"]);
        if (pt !== undefined) dynSetStr("promo_title", pt);
        var px = dynGet(map, ["promo_text", "promo_subtitle", "promo_description"]);
        if (px !== undefined) dynSetStr("promo_text", px);
        var pb = dynGet(map, ["promo_btn", "promo_button", "promo_cta"]);
        if (pb !== undefined) dynSetStr("promo_btn", pb);
        var pl = dynGet(map, ["promo_link", "promo_url"]);
        if (pl !== undefined && dynSafeUrl(pl)) dynPromoLink = dynSafeUrl(pl);
        var hi = dynGet(map, ["hero_image", "hero_img", "hero_banner"]);
        if (hi !== undefined && dynSafeUrl(hi)) SETTINGS.hero_image = preferLocalProductImage(dynSafeUrl(hi), false);
        var hph = dynGet(map, ["hero_photo", "hero_photo_url"]);
        if (hph !== undefined && dynSafeUrl(hph)) SETTINGS.hero_photo = preferLocalProductImage(dynSafeUrl(hph), true);
        var hphs = dynGet(map, ["hero_photos", "hero_photo_list"]);
        if (Array.isArray(hphs)){
          SETTINGS.hero_photos = vbHeroPhotoList({ hero_photos: hphs.filter(function(u){ return !!dynSafeUrl(u); }) });
          if (SETTINGS.hero_photos.length) SETTINGS.hero_photo = SETTINGS.hero_photos[0];
        }
        var hp = dynGet(map, ["hero_product_id", "featured_product_id"]);
        if (hp !== undefined && hp !== null && hp !== "") dynHeroId = hp;
        /* Any other STR key is directly editable too:
           {"key":"promo_title","value":{"bn":"...","en":"..."}} */
        Object.keys(DYN_BASE.str).forEach(function(k){
          if (map[k] !== undefined) dynSetStr(k, map[k]);
          if (map[k + "_bn"] !== undefined || map[k + "_en"] !== undefined){
            dynSetStr(k, { bn: map[k + "_bn"], en: map[k + "_en"] });
          }
        });
        /* Delivery labels win over generic STR edits: a fixed
           charge claim can never be reintroduced from content. */
        dynApplyDelivery(SETTINGS.delivery_charge_home_district, SETTINGS.delivery_charge_other_district);
        /* Visual Customizer config: design, sections, texts, shop. */
        if (map.vb_design && typeof map.vb_design === "object"){
          vbApplyDesignToStorefront(vbMergeDesign(vbDesignDefaults(), vbClone(map.vb_design)));
          /* Address fallback: shop_settings shop_address wins; the
             published design copy only fills in when that row is absent. */
          var dAddr = map.vb_design.shop && map.vb_design.shop.address;
          if (!dynAddrFromSettings && dAddr && typeof dAddr === "object" &&
              (dAddr.bn !== undefined || dAddr.en !== undefined)){
            SETTINGS.shop_address_bn = dynText(dAddr.bn || "");
            SETTINGS.shop_address_en = dynText(dAddr.en || "");
          }
        }
      }
      function dynSortRows(rows){
        return rows.slice().sort(function(a, b){
          var sa = dynNum(dynPick(a, ["sort_order", "sort", "position", "display_order"]));
          var sb = dynNum(dynPick(b, ["sort_order", "sort", "position", "display_order"]));
          if (sa !== null || sb !== null) return (sa === null ? 9999 : sa) - (sb === null ? 9999 : sb);
          return 0;
        });
      }
      var DYN_CAT_ALIASES = {
        household: "home", home: "home", kitchen: "home",
        showpiece: "decor", showpieces: "decor", decor: "decor", decoration: "decor",
        game: "games", games: "games", toy: "games", toys: "games"
      };
      function dynCatBase(key){
        var alias = DYN_CAT_ALIASES[key];
        return DYN_BASE.cats[key] || (alias ? DYN_BASE.cats[alias] : null);
      }
      /* Live rows often have no image_url yet: reuse the embedded
         photo that matches the product name instead of a blank. */
      function dynFallbackImg(p){
        /* No sample-photo fallback: a live product without a photo
           shows its category placeholder, never a fake product image. */
        var base = dynCatBase(p.cat);
        return base ? (base.img || "") : "";
      }
      function dynMapCategories(rows){
        var cats = {}, byId = {};
        dynSortRows((rows || []).filter(dynRowLive)).forEach(function(row){
          var nameBn = dynText(dynPick(row, ["name_bn", "title_bn", "label_bn"]));
          var nameEn = dynText(dynPick(row, ["name_en", "title_en", "label_en"]));
          var namePlain = dynText(dynPick(row, ["name", "title", "label"]));
          if (namePlain){ if (/[\u0980-\u09FF]/.test(namePlain)) nameBn = nameBn || namePlain; else nameEn = nameEn || namePlain; }
          var rawKey = dynSlug(dynPick(row, ["slug", "key", "code"])) || dynSlug(nameEn) || dynSlug(nameBn);
          if (!rawKey) return;
          /* Canonical keys (household -> home, showpiece -> decor)
             so live categories match the hero chips, filters and
             embedded defaults; the raw slug still resolves via byId. */
          var key = DYN_CAT_ALIASES[rawKey] || rawKey;
          var base = dynCatBase(key);
          cats[key] = {
            bn: nameBn || nameEn || (base ? base.bn : key),
            en: nameEn || nameBn || (base ? base.en : key),
            img: preferLocalProductImage(dynSafeUrl(dynPick(row, ["image_url", "image", "img", "photo_url", "icon_url"])), false) || (base ? base.img : "")
          };
          if (row.id !== undefined && row.id !== null) byId[String(row.id)] = key;
          byId[key] = key;
          byId[rawKey] = key;
          if (nameEn) byId[nameEn.toLowerCase()] = key;
          if (nameBn) byId[nameBn] = key;
        });
        return { cats: cats, byId: byId };
      }
      function dynMapProducts(rows, catInfo){
        var out = [];
        dynSortRows((rows || []).filter(dynRowLive)).forEach(function(row, idx){
          var nameBn = dynText(dynPick(row, ["name_bn", "title_bn"]));
          var nameEn = dynText(dynPick(row, ["name_en", "title_en"]));
          var namePlain = dynText(dynPick(row, ["name", "title"]));
          if (namePlain){ if (/[\u0980-\u09FF]/.test(namePlain)) nameBn = nameBn || namePlain; else nameEn = nameEn || namePlain; }
          var price = dynNum(dynPick(row, ["price", "sale_price", "amount"]));
          if ((!nameBn && !nameEn) || price === null || price < 0) return;
          var descBn = dynText(dynPick(row, ["description_bn", "desc_bn", "details_bn"]));
          var descEn = dynText(dynPick(row, ["description_en", "desc_en", "details_en"]));
          var descPlain = dynText(dynPick(row, ["description", "desc", "details"]));
          if (descPlain){ if (/[\u0980-\u09FF]/.test(descPlain)) descBn = descBn || descPlain; else descEn = descEn || descPlain; }
          var img = dynSafeUrl(dynPick(row, ["image_url", "image", "img", "photo_url", "thumbnail_url"]));
          if (!img && Array.isArray(row.images) && row.images.length){
            var first = row.images[0];
            img = dynSafeUrl(typeof first === "object" ? dynPick(first, ["url", "image_url", "src"]) : first);
          }
          var catRaw = dynPick(row, ["category_slug", "category", "category_name", "cat", "category_id"]);
          var catKey = "";
          if (catRaw !== undefined && catRaw !== null && catRaw !== ""){
            catKey = catInfo.byId[String(catRaw)] || catInfo.byId[String(catRaw).toLowerCase()] || dynSlug(catRaw);
            if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(catRaw)) && !catInfo.byId[String(catRaw)]) catKey = "";
          }
          catKey = DYN_CAT_ALIASES[catKey] || catKey;
          if (!catKey) catKey = "home";
          var oldPrice = dynNum(dynPick(row, ["compare_at_price", "old_price", "compare_price", "regular_price", "mrp"]));
          var stock = dynNum(dynPick(row, ["stock_quantity", "stock", "inventory", "quantity", "qty"]));
          var inStock = stock !== null ? stock > 0
            : (row.in_stock !== undefined ? !!row.in_stock
            : (row.is_available !== undefined ? !!row.is_available : true));
          var id = (row.id !== undefined && row.id !== null && row.id !== "") ? row.id : ("live-" + (idx + 1));
          var variantData = row.variants !== undefined ? row.variants : null;
          var colours = parseColours(dynPick(row, ["colours", "colors", "swatches"]));
          if (!colours.length && variantData && !Array.isArray(variantData) && typeof variantData === "object")
            colours = parseColours(variantData.colours || variantData.colors || variantData.swatches);
          if (!colours.length && Array.isArray(variantData))
            colours = parseColours(variantData.map(function(x){ return x && typeof x === "object" ? (x.colour || x.color || x.hex || "") : ""; }).filter(Boolean));
          var sizeOpts = parseSizes(dynPick(row, ["sizes", "size_options", "available_sizes"]));
          if (!sizeOpts.length && variantData && !Array.isArray(variantData) && typeof variantData === "object")
            sizeOpts = parseSizes(variantData.sizes || variantData.size_options);
          if (!sizeOpts.length && Array.isArray(variantData)){
            var seenSz = [];
            variantData.forEach(function(x){
              var sz = x && typeof x === "object" ? String(x.size || "").trim() : "";
              if (sz && seenSz.indexOf(sz) < 0){ seenSz.push(sz); sizeOpts.push(sz); }
            });
          }
          var reviewCount = dynNum(dynPick(row, ["reviews", "review_count", "reviews_count"])) || 0;
          var gallery = [];
          if (Array.isArray(row.images)) row.images.forEach(function(im){
            var u = dynSafeUrl(typeof im === "object" && im ? dynPick(im, ["url", "image_url", "src"]) : im);
            if (u && gallery.indexOf(u) < 0) gallery.push(u);
          });
          out.push({
            id: id, sku: dynText(dynPick(row, ["sku", "code"])) || "", cat: catKey, img: img, images: gallery, price: price,
            old_price: (oldPrice !== null && oldPrice > price) ? oldPrice : null,
            in_stock: inStock, stock: stock,
            sizes: sizeOpts, colours: colours, variants: variantData,
            created_at: dynText(dynPick(row, ["created_at", "createdAt", "inserted_at"])) || "",
            pop: dynNum(dynPick(row, ["sort_order", "sort", "popularity", "pop"])) || 99,
            rating: reviewCount > 0 ? (dynNum(dynPick(row, ["rating", "avg_rating"])) || 0) : 0,
            reviews: reviewCount,
            featured: !!(row.is_featured || row.featured || (variantData && !Array.isArray(variantData) && variantData.featured)),
            trending: !!(row.is_trending || row.trending || (variantData && !Array.isArray(variantData) && variantData.trending)),
            badge: dynText(dynPick(row, ["badge", "label"])) || (variantData && !Array.isArray(variantData) ? dynText(variantData.badge) : ""),
            brand: dynText(dynPick(row, ["brand"])),
            active: row.is_active !== false && row.active !== false,
            name_bn: nameBn || nameEn, name_en: nameEn || nameBn,
            desc_bn: descBn || descEn, desc_en: descEn || descBn
          });
        });
        return out;
      }
      function dynMapTestis(rows){
        var out = [];
        dynSortRows((rows || []).filter(dynRowLive)).forEach(function(row){
          var qBn = dynText(dynPick(row, ["quote_bn", "text_bn", "review_bn", "message_bn"]));
          var qEn = dynText(dynPick(row, ["quote_en", "text_en", "review_en", "message_en"]));
          var qPlain = dynText(dynPick(row, ["quote", "text", "review", "message"]));
          if (qPlain){ if (/[\u0980-\u09FF]/.test(qPlain)) qBn = qBn || qPlain; else qEn = qEn || qPlain; }
          if (!qBn && !qEn) return;
          var nBn = dynText(dynPick(row, ["name_bn", "author_bn", "customer_name_bn"]));
          var nEn = dynText(dynPick(row, ["name_en", "author_en", "customer_name_en"]));
          var nPlain = dynText(dynPick(row, ["name", "author", "customer_name"]));
          if (nPlain){ if (/[\u0980-\u09FF]/.test(nPlain)) nBn = nBn || nPlain; else nEn = nEn || nPlain; }
          var mBn = dynText(dynPick(row, ["meta_bn", "location_bn", "city_bn"]));
          var mEn = dynText(dynPick(row, ["meta_en", "location_en", "city_en"]));
          var mPlain = dynText(dynPick(row, ["meta", "location", "city"]));
          if (mPlain){ if (/[\u0980-\u09FF]/.test(mPlain)) mBn = mBn || mPlain; else mEn = mEn || mPlain; }
          out.push({
            q_bn: qBn || qEn, q_en: qEn || qBn,
            n_bn: nBn || nEn, n_en: nEn || nBn,
            m_bn: mBn || mEn, m_en: mEn || mBn
          });
        });
        return out;
      }
      function dynMapTeam(rows){
        return dynSortRows((rows || []).filter(dynRowLive)).map(function(row){
          return {
            id: row.id,
            name_bn: dynText(row.name_bn), name_en: dynText(row.name || row.name_en),
            role_bn: dynText(row.role_bn), role_en: dynText(row.role || row.role_en),
            desig_bn: dynText(row.designation_bn), desig_en: dynText(row.designation || row.designation_en),
            bio_bn: dynText(row.bio_bn), bio_en: dynText(row.bio || row.bio_en),
            photo: dynSafeUrl(row.photo_url || row.photo),
            facebook: dynSafeUrl(row.facebook_url || row.facebook),
            whatsapp: dynText(row.whatsapp), email: dynText(row.email),
            sort_order: dynNum(row.sort_order) || 0
          };
        }).filter(function(m){ return m.name_bn || m.name_en; });
      }
      function dynApplyBanners(rows){
        var live = dynSortRows((rows || []).filter(dynRowLive));
        if (!live.length) return;
        var b = live[0];
        var title = dynPick(b, ["title", "heading", "name"]);
        if (title !== undefined) dynSetStr("promo_title", { bn: dynPick(b, ["title_bn", "heading_bn"]) || (typeof title === "string" && /[\u0980-\u09FF]/.test(title) ? title : undefined), en: dynPick(b, ["title_en", "heading_en"]) || (typeof title === "string" && !/[\u0980-\u09FF]/.test(title) ? title : undefined) });
        if (title !== undefined && typeof title === "object") dynSetStr("promo_title", title);
        var sub = dynPick(b, ["subtitle", "description", "text", "body"]);
        if (sub !== undefined) dynSetStr("promo_text", { bn: dynPick(b, ["subtitle_bn", "description_bn", "text_bn"]) || (typeof sub === "string" && /[\u0980-\u09FF]/.test(sub) ? sub : undefined), en: dynPick(b, ["subtitle_en", "description_en", "text_en"]) || (typeof sub === "string" && !/[\u0980-\u09FF]/.test(sub) ? sub : undefined) });
        if (sub !== undefined && typeof sub === "object") dynSetStr("promo_text", sub);
        var kick = dynPick(b, ["kicker", "label", "badge"]);
        if (kick !== undefined) dynSetStr("promo_kicker", kick);
        var btn = dynPick(b, ["button_text", "cta_text", "button_label", "cta"]);
        if (btn !== undefined) dynSetStr("promo_btn", btn);
        var link = dynSafeUrl(dynPick(b, ["link", "link_url", "url", "href", "target_url"]));
        if (link) dynPromoLink = link;
        var place = String(dynPick(b, ["placement", "position", "type", "slot"]) || "").toLowerCase();
        var img = dynSafeUrl(dynPick(b, ["image_url", "image", "img", "photo_url"]));
        if (img && (place.indexOf("hero") > -1 || place.indexOf("slider") > -1 || place.indexOf("home") > -1)){
          SETTINGS.hero_image = preferLocalProductImage(img, false);
        }
      }
      function dynShopSettingsObject(rows){
        var live = (rows || []).filter(function(r){ return r && typeof r === "object"; });
        if (!live.length) return null;
        /* key/value shaped rows */
        if (live[0].key !== undefined && live[0].value !== undefined){
          var obj = {};
          live.forEach(function(r){ if (r.is_public !== false) obj[dynNormKey(r.key)] = r.value; });
          return obj;
        }
        var row = live[0];
        if (row.settings && typeof row.settings === "object") return row.settings;
        if (row.value && typeof row.value === "object") return row.value;
        return row;
      }
      function dynResetBase(){
        SETTINGS = dynClone(DYN_BASE.settings);
        CATS = dynClone(DYN_BASE.cats);
        PRODUCTS = dynClone(DYN_BASE.products);
        TESTIS = dynClone(DYN_BASE.testis);
        STR = dynClone(DYN_BASE.str);
        FEATURED_IDS = DYN_BASE.featured.slice();
        dynHeroId = null;
        dynPromoLink = "";
        TEAM = [];
        TEAM_LIVE = false;
        dynAddrFromSettings = false;
        vbResetDesignVars();
      }
      /* Apply one payload from scratch (embedded base + live rows),
         so edits AND deletions in Supabase both show on the site. */
      function dynApplyPayload(payload){
        dynResetBase();
        TESTIS_LIVE = false;
        if (!payload) return;
        /* 3rd priority first, so higher priorities override it. */
        dynApplySettings(dynShopSettingsObject(payload.shop_settings), false);
        dynApplyBanners(payload.banners);
        /* Testimonials never render on the storefront: real reviews
           are the approved customer reviews at the page bottom. */
        TESTIS = []; TESTIS_LIVE = false;
        TEAM = dynMapTeam(payload.team_members);
        TEAM_LIVE = TEAM.length > 0;
        var catInfo = dynMapCategories(payload.categories);
        /* Merge live rows over the embedded catalogue by SKU.
           payload.products is null when the products table could not
           be reached (keep the embedded 23 on screen) and an array
           when Supabase answered — then the live set is authoritative:
           live price / stock / active win, so a deactivated product
           disappears and admin price edits apply. An empty array
           (no rows at all) keeps the embedded catalogue as fallback.
           Known SKUs keep their local assets/ card + full photos so
           storefront image traffic stays on Cloudflare and does not
           consume Supabase Storage egress. Unknown/admin-uploaded
           products keep their Supabase image_url. */
        var rawProducts = Array.isArray(payload.products) ? payload.products : null;
        var products = dynMapProducts(rawProducts, catInfo);
        if (rawProducts && rawProducts.length && products.length){ /* rows arrived but none mapped live (all inactive/malformed): keep the embedded catalogue on screen instead of an empty shop */
          var embeddedBySku = {};
          DYN_BASE.products.forEach(function(ep){ if (ep.sku) embeddedBySku[String(ep.sku)] = ep; });
          products.forEach(function(p){
            var e = p.sku ? embeddedBySku[String(p.sku)] : null;
            if (!e) return;
            /* Known SKU: Cloudflare card/full copies win over the
               Supabase Storage image_url. Genuine extra gallery
               photos stay; the Storage copy of the main photo and
               the card copy are dropped from the gallery so product
               detail never downloads the same poster three times. */
            delete p.img_remote;
            if (vbIsUploadedProductImage(p.img)){
              /* Hasan replaced this known product's photo with an
                 auto-optimized upload — the new photo wins over the
                 embedded Cloudflare copy. */
              p.img_full = vbProductFullUrl(p.img);
              var upExtras = (p.images || []).filter(function(u){
                return u && u !== p.img && u !== p.img_full &&
                  !(vbIsUploadedProductImage(u) && vbProductFullUrl(u) === p.img_full) &&
                  localProductImageForUrl(u, true) !== e.img_full;
              });
              p.images = [p.img_full].concat(upExtras);
            } else {
              if (e.img) p.img = e.img;
              if (e.img_full) p.img_full = e.img_full;
              var extras = (p.images || []).filter(function(u){
                return u && u !== e.img && u !== e.img_full &&
                  localProductImageForUrl(u, true) !== e.img_full;
              });
              p.images = [e.img_full || e.img].concat(extras);
            }
            if (!p.desc_bn && e.desc_bn) p.desc_bn = e.desc_bn;
            if (!p.desc_en && e.desc_en) p.desc_en = e.desc_en;
            if (p.pop === 99) p.pop = e.pop;
          });
          products.sort(function(a, b){ return (a.pop || 99) - (b.pop || 99); });
          PRODUCTS = products;
          if (Object.keys(catInfo.cats).length){
            CATS = catInfo.cats;
          } else if (products.length) {
            CATS = {};
          }
          /* Every product category must exist in CATS (label + image). */
          PRODUCTS.forEach(function(p){
            if (!p.img) p.img = dynFallbackImg(p);
            if (!CATS[p.cat]){
              var base = dynCatBase(p.cat);
              CATS[p.cat] = base ? dynClone(base)
                : { bn: p.cat.replace(/-/g, " "), en: p.cat.replace(/-/g, " "), img: productCardImage(p) || "" };
            }
            if (!CATS[p.cat].img && p.img) CATS[p.cat].img = productCardImage(p);
          });
          var feat = PRODUCTS.filter(function(p){ return p.featured; });
          var rest = PRODUCTS.filter(function(p){ return !p.featured; });
          FEATURED_IDS = feat.concat(rest).slice(0, 4).map(function(p){ return p.id; });
        } else if (Object.keys(catInfo.cats).length){
          /* Categories live but no active products yet: keep the
             default category labels, add the live ones. */
          Object.keys(catInfo.cats).forEach(function(k){ CATS[k] = catInfo.cats[k]; });
        }
        /* 1st priority: site_content overrides everything above. */
        dynApplyContent(dynContentMap(payload.site_content));
        /* Customizer product meta: featured / trending / badge / rating
           (products table has no columns for these). */
        if (VB_DESIGN && VB_DESIGN.products_meta){
          var meta = VB_DESIGN.products_meta, anyFeat = false;
          PRODUCTS.forEach(function(pr){
            var m = meta[String(pr.sku || "")] || meta[String(pr.id)];
            if (!m) return;
            if (m.featured != null) pr.featured = !!m.featured;
            if (m.trending) pr.trending = true;
            if (m.badge) pr.badge = m.badge;
            if (m.sizes && parseSizes(m.sizes).length) pr.sizes = parseSizes(m.sizes);
            if (Array.isArray(m.colours) && m.colours.length) pr.colours = parseColours(m.colours);
            if (pr.featured) anyFeat = true;
          });
          if (anyFeat){
            var f2 = PRODUCTS.filter(function(pr){ return pr.featured; });
            var r2 = PRODUCTS.filter(function(pr){ return !pr.featured; });
            FEATURED_IDS = f2.concat(r2).slice(0, 4).map(function(pr){ return pr.id; });
          }
        }
        if (!prodById(dynHeroId)){
          dynHeroId = FEATURED_IDS.length ? FEATURED_IDS[0] : (PRODUCTS[0] ? PRODUCTS[0].id : null);
        }
        if (activeCat !== "all" && !CATS[activeCat]) activeCat = "all";
        dynReconcileCart();
        /* A shared #product/<sku> link may only resolve once the live
           catalogue lands — open it then (never over the admin panel). */
        if ((window.location.hash || "").indexOf("#product/") === 0 &&
            !document.getElementById("adminDrawer").classList.contains("show")) pdRoute();
      }
      /* Cart/wishlist may reference live product ids: re-read them
         against the current catalogue instead of the embedded one. */
      function dynReconcileCart(){
        var saved = lsGet("vb_cart_v2", []);
        if (Array.isArray(saved)){
          cartItems = saved.map(function(it){
            var pr = it && prodById(it.id);
            if (!pr || !pr.in_stock || !(it.qty > 0)) return null;
            return sanitizeItem(it);
          }).filter(Boolean);
          /* clamp totals per product to known stock */
          var used = {};
          cartItems = cartItems.filter(function(it){
            var pr = prodById(it.id), stock = pr ? productStock(pr) : null;
            if (stock === null) return true;
            var already = used[it.id] || 0;
            if (already >= stock) return false;
            if (already + it.qty > stock) it.qty = stock - already;
            used[it.id] = already + it.qty;
            return it.qty > 0;
          });
          lsSet("vb_cart_v2", cartItems);
        }
        Object.keys(wishlist).forEach(function(id){
          if (!prodById(id)) delete wishlist[id];
        });
      }
      function dynRenderBlocked(){
        var pdPage = document.getElementById("productPage");
        if (pdPage && !pdPage.hidden) return true;
        var ids = ["adminDrawer", "confirmWrap", "invoiceWrap"];
        for (var i = 0; i < ids.length; i++){
          var el = document.getElementById(ids[i]);
          if (el && el.classList.contains("show")) return true;
        }
        return false;
      }
      function dynMaybeRender(){
        if (dynRenderBlocked()){ dynPendingRender = true; return; }
        dynPendingRender = false;
        renderAll();
      }
      /* Public read with the publishable key only (never the admin
         session), via sbFetchCore with the same query-key retry. */
      function dynRest(path){
        var url = sbBase() + "/rest/v1/" + path;
        var key = SETTINGS.order_system.supabaseAnonKey;
        function good(r){ return !!(r && r.ok && Array.isArray(r.data)); }
        function attempt(u, headers){
          return sbFetchCore(u, { method: "GET", headers: headers }).then(sbParse).catch(function(){ return null; });
        }
        /* 1) standard headers; 2) apikey in the query string;
           3) apikey in the query string and NO custom headers at
           all — a CORS "simple request" with no preflight, which
           still gets through in webviews/frames that block the
           preflight (verified live: PostgREST answers 200 with the
           publishable key in the query string alone). Each shape is
           tried when the previous one fails OR answers non-OK. */
        return attempt(url, { "apikey": key, "Authorization": "Bearer " + key })
          .then(function(r){ return good(r) ? r : attempt(sbWithKey(url), { "Authorization": "Bearer " + key }); })
          .then(function(r){ return good(r) ? r : attempt(sbWithKey(url), {}); })
          .then(function(r){
            return { ok: good(r), rows: (r && Array.isArray(r.data)) ? r.data : null };
          })
          .catch(function(){ return { ok: false, rows: null }; });
      }
      /* The catalogue could not be reached and nothing is on screen
         yet: say so honestly and retry a few times on its own. */
      function dynLoadFailed(){
        /* Embedded catalogue stays on screen; only an empty shop
           shows the load-failed note. Either way retry a few times
           so live prices land once the network is reachable. */
        if (PRODUCTS.length){ dynLoadState = "done"; }
        else { dynLoadState = "failed"; dynMaybeRender(); }
        if (dynRetryCount < 4 && !dynRetryTimer){
          dynRetryCount++;
          dynRetryTimer = setTimeout(function(){
            dynRetryTimer = null;
            dynRefresh(true);
          }, [3000, 8000, 20000, 45000][dynRetryCount - 1] || 45000);
        }
      }
      function dynRefresh(force){
        if (!osConfigured() || dynInFlight) return Promise.resolve(false);
        var now = Date.now();
        if (!force && document.hidden) return Promise.resolve(false);
        if (!force && dynLastFetch && now - dynLastFetch < 60000) return Promise.resolve(false);
        dynLastFetch = now;
        dynInFlight = true;
        var jobs = DYN_TABLES.map(function(t){
          return dynRest(t[1]).then(function(r){ return { name: t[0], ok: r.ok, rows: r.rows }; });
        });
        return Promise.all(jobs).then(function(results){
          dynInFlight = false;
          var anyOk = results.some(function(r){ return r.ok; });
          if (!anyOk){ dynLoadFailed(); return false; } /* offline / blocked: keep current render, retry */
          var productsOk = results.some(function(r){ return r.name === "products" && r.ok; });
          var merged = {};
          results.forEach(function(r){
            /* Failed table keeps its last good rows; a successful
               empty result is honoured (content was removed). */
            merged[r.name] = r.ok ? r.rows : (dynLastPayload ? dynLastPayload[r.name] : null);
          });
          var str = JSON.stringify(merged);
          dynLastPayload = merged;
          /* Never cache a payload whose products table failed with no
             last-good rows: that empty catalogue would mask the real
             products on the next visit. */
          if (productsOk || (merged.products && merged.products.length)){
            lsSet(DYN_CACHE_KEY, { t: Date.now(), payload: merged });
          }
          if (window.ViralBazarLive) window.ViralBazarLive.lastUpdated = new Date().toISOString();
          if (str === dynLastStr){
            if (productsOk){ dynLoadState = "done"; dynRetryCount = 0; dynMaybeRender(); }
            else dynLoadFailed();
            return false;
          }
          dynLastStr = str;
          try { dynApplyPayload(merged); } catch(e){ dynResetBase(); dynLoadFailed(); return false; }
          if (productsOk){ dynLoadState = "done"; dynRetryCount = 0; }
          dynMaybeRender();
          if (!productsOk) dynLoadFailed();
          return true;
        }).catch(function(){ dynInFlight = false; dynLoadFailed(); return false; });
      }
      function dynInit(){
        /* Instant render from the last good payload, then refresh. */
        try {
          var cache = lsGet(DYN_CACHE_KEY, null);
          var cacheFresh = cache && cache.t && (Date.now() - cache.t < 6 * 60 * 60 * 1000);
          if (!cacheFresh && cache){ try { localStorage.removeItem(DYN_CACHE_KEY); } catch(e){} cache = null; }
          if (cache && cache.payload && typeof cache.payload === "object"){
            dynLastPayload = cache.payload;
            dynLastStr = JSON.stringify(cache.payload);
            dynApplyPayload(cache.payload);
            if (PRODUCTS.length) dynLoadState = "done";
          }
        } catch(e){ try { dynResetBase(); } catch(e2){} }
        window.ViralBazarLive = {
          refresh: function(){ return dynRefresh(true); },
          lastUpdated: null
        };
        dynRefresh(true);
        setInterval(function(){ dynRefresh(false); }, 180000);
        setInterval(function(){
          if (dynPendingRender && !dynRenderBlocked()) dynMaybeRender();
        }, 4000);
        window.addEventListener("focus", function(){ dynRefresh(false); });
        document.addEventListener("visibilitychange", function(){
          if (!document.hidden) dynRefresh(false);
        });
      }

      /* ---------- language ---------- */
      function applyStatic(){
        if (VB_DESIGN) vbApplyDesignToStorefront(VB_DESIGN);
        vbPaintHeroPhoto();
        vbPaintThemeToggles();
        document.querySelectorAll("[data-i18n]").forEach(function(el){
          el.textContent = s(el.getAttribute("data-i18n"));
        });
        document.querySelectorAll("[data-i18n-opt]").forEach(function(el){ el.textContent = s(el.getAttribute("data-i18n-opt")); });
        document.querySelectorAll("[data-search]").forEach(function(inp){ inp.placeholder = s("search_ph"); inp.setAttribute("aria-label", s("search_ph")); });
        var ho = document.getElementById("heroOffer"); if (ho){ ho.textContent = s("hero_offer"); ho.style.display = s("hero_offer") ? "" : "none"; }
        var pt=document.getElementById("promoTitle"); if(pt) pt.textContent = s("promo_title");
        var tg=document.getElementById("tagline"); if(tg) tg.textContent = lang === "bn" ? (SETTINGS.tagline_bn || SETTINGS.tagline_en) : (SETTINGS.tagline_en || SETTINGS.tagline_bn);
        var ht=document.getElementById("heroTitle"); if(ht) ht.textContent = lang === "bn" ? (SETTINGS.hero_title_bn || SETTINGS.hero_title_en) : (SETTINGS.hero_title_en || SETTINGS.hero_title_bn);
        var hs=document.getElementById("heroSub"); if(hs) hs.textContent = lang === "bn" ? (SETTINGS.hero_subtitle_bn || SETTINGS.hero_subtitle_en) : (SETTINGS.hero_subtitle_en || SETTINGS.hero_subtitle_bn);
        var ha=document.getElementById("heroAdd"); if(ha) ha.textContent = s("add_to_cart");
        var hor=document.getElementById("heroOrder"); if(hor) hor.textContent = s("buy_now");
        var pBtn = document.getElementById("promoBtn");
        if (pBtn) pBtn.href = dynPromoLink || "#products";
        var siteNameNow = lang === "bn" ? (SETTINGS.site_name_bn || SETTINGS.site_name_en || SETTINGS.site_name) : (SETTINGS.site_name_en || SETTINGS.site_name_bn || SETTINGS.site_name);
        document.querySelectorAll(".logo-main").forEach(function(el){
          if (siteNameNow && siteNameNow !== "Viral Bazar") el.textContent = siteNameNow;
          else el.innerHTML = "Viral <em>Bazar</em>";
        });
        var fsn = document.getElementById("footSiteName");
        if (fsn) fsn.textContent = siteNameNow || "Viral Bazar";
        vbPaintFooterCredits();
        vbPaintShopAddress();
        vbPaintDeliveryNote();
        paintDeliveryUI();
        var md=document.getElementById("metaDistricts"); if(md) md.textContent = bnDigits(64);
        var mp=document.getElementById("metaProducts"); if(mp) mp.textContent = bnDigits(PRODUCTS.length);
        var as1=document.getElementById("aboutStat1"); if(as1) as1.textContent = bnDigits(64);
        var as2=document.getElementById("aboutStat2"); if(as2) as2.textContent = bnDigits(100) + "%";
        var ft = lang === "bn" ? (SETTINGS.footer_text_bn || SETTINGS.footer_text_en) : (SETTINGS.footer_text_en || SETTINGS.footer_text_bn);
        document.getElementById("footText").textContent = ft;
        var abt = lang === "bn" ? (SETTINGS.about_text_bn || SETTINGS.about_text_en) : (SETTINGS.about_text_en || SETTINGS.about_text_bn);
        var at=document.getElementById("aboutText"); if(at) at.textContent = abt ? abt : (ft + " " + s("about_extra"));
        var wn=document.getElementById("waNumber"); if(wn) wn.textContent = SETTINGS.whatsapp_display;
        var tp=document.getElementById("tbPhoneNum"); if(tp) tp.textContent = SETTINGS.whatsapp_display;
        document.querySelectorAll(".wa-num").forEach(function(el){ el.textContent = SETTINGS.whatsapp_display; });
        var wa = waLink(SETTINGS.whatsapp);
        ["heroWa","aboutWa","floatWa","footWa","footWaIcon","tbPhone"].forEach(function(id){ var el=document.getElementById(id); if(el) el.href = wa; });
        ["fbBtn","footFb","footFb2","tbFb"].forEach(function(id){ var el=document.getElementById(id); if(el) el.href = SETTINGS.facebook; });
        document.getElementById("drawerLangBn").classList.toggle("on", lang === "bn");
        document.getElementById("drawerLangEn").classList.toggle("on", lang === "en");
        document.getElementById("drawerLangBn").setAttribute("aria-pressed", lang === "bn" ? "true" : "false");
        document.getElementById("drawerLangEn").setAttribute("aria-pressed", lang === "en" ? "true" : "false");
        document.getElementById("langBn").classList.toggle("on", lang === "bn");
        document.getElementById("langEn").classList.toggle("on", lang === "en");
        document.getElementById("langBn").setAttribute("aria-pressed", lang === "bn" ? "true" : "false");
        document.getElementById("langEn").setAttribute("aria-pressed", lang === "en" ? "true" : "false");
        document.documentElement.lang = lang === "bn" ? "bn" : "en";
        var pdOpen = pdId !== null && !document.getElementById("productPage").hidden;
        if (pdOpen && prodById(pdId)) seoSetProduct(prodById(pdId)); else seoSetHome();
        paintPaymentOptions();
        document.getElementById("year").textContent = bnDigits(new Date().getFullYear());
        document.getElementById("cartBtn").setAttribute("aria-label", s("cart_label"));
        document.getElementById("wishBtn").setAttribute("aria-label", s("wish_label"));
        document.getElementById("closeCartBtn").setAttribute("aria-label", s("close_label"));
        document.getElementById("closeWishBtn").setAttribute("aria-label", s("close_label"));
        document.getElementById("drawer").setAttribute("aria-label", s("your_cart"));
        document.getElementById("wishDrawer").setAttribute("aria-label", s("your_wishlist"));
        document.getElementById("floatWa").setAttribute("aria-label", s("wa_chat"));
        document.getElementById("cName").placeholder = s("ph_name");
        document.getElementById("cPhone").placeholder = s("ph_phone");
        document.getElementById("cEmail").placeholder = s("ph_email");
        document.getElementById("cAddr").placeholder = s("ph_addr");
        syncLocDisplay();
        document.getElementById("cLandmark").placeholder = s("ph_landmark");
        document.getElementById("cNote").placeholder = s("ph_note");
        /* district/thana search fields are synced by syncLocDisplay() above */
        var ob=document.getElementById("ordersBtn"); if(ob) ob.setAttribute("aria-label", s("my_orders"));
        document.getElementById("ordersDrawer").setAttribute("aria-label", s("my_orders"));
        document.getElementById("closeOrdersBtn").setAttribute("aria-label", s("close_label"));
        document.getElementById("confirmClose").setAttribute("aria-label", s("close_label"));
        document.getElementById("closeTrackBtn").setAttribute("aria-label", s("close_label"));
        document.getElementById("trackDrawer").setAttribute("aria-label", s("track_title"));
        document.getElementById("tOrderId").placeholder = s("track_id_ph");
        document.getElementById("tPhone").placeholder = s("ph_phone");
        document.getElementById("closeAdminBtn").setAttribute("aria-label", s("close_label"));
        document.getElementById("adminDrawer").setAttribute("aria-label", s("admin_title"));
        document.getElementById("invoiceClose").setAttribute("aria-label", s("close_label"));
      }
      function renderAll(){
        applyStatic(); renderServices(); renderCats(); renderFilters(); renderProducts(); renderFeatured(); renderTips(); renderTesti(); renderTeam(); renderRealReviews(); renderCart(); renderWish(); renderOrders(); updateCartBadge(); updateWishBadge(); updateOrdersBadge();
        showStep(checkoutStep);
        if (lastOrder && document.getElementById("confirmWrap").classList.contains("show")) showConfirmation(lastOrder);
        if (document.getElementById("trackDrawer").classList.contains("show")) renderTrackResult();
        if (document.getElementById("adminDrawer").classList.contains("show")) renderAdmin();
        if (document.getElementById("accountDrawer").classList.contains("show")) renderAccount();
        paintSavedAddrPicker();
        if (invoiceOrder && document.getElementById("invoiceWrap").classList.contains("show")) document.getElementById("invoiceBody").innerHTML = invoiceHTML(invoiceOrder);
        if (pdId !== null && !document.getElementById("productPage").hidden) renderProductPage(true);
      }
      function setLang(l){ lang = (l === "bn" ? "bn" : "en"); try { localStorage.setItem("vb_lang", JSON.stringify(lang)); } catch(e){} renderAll(); }

      /* ---------- events ---------- */
      function bindControls(){
        bindRealReviews();
        document.getElementById("drawerLangBn").addEventListener("click", function(){ setLang("bn"); });
        document.getElementById("drawerLangEn").addEventListener("click", function(){ setLang("en"); });
        document.getElementById("langBn").addEventListener("click", function(){ setLang("bn"); });
        document.getElementById("langEn").addEventListener("click", function(){ setLang("en"); });
        document.getElementById("cartBtn").addEventListener("click", function(){ if (checkoutItems) exitBuyNow(); renderCart(); openCart(); showStep(1); });
        document.getElementById("wishBtn").addEventListener("click", openWish);
        var ob2=document.getElementById("ordersBtn"); if(ob2) ob2.addEventListener("click", openOrders);
        var noEl=document.getElementById("navOrders"); if(noEl) noEl.addEventListener("click", function(e){ e.preventDefault(); openOrders(); });
        var foEl=document.getElementById("footOrders"); if(foEl) foEl.addEventListener("click", openOrders);
        var ntEl=document.getElementById("navTrack"); if(ntEl) ntEl.addEventListener("click", function(e){ e.preventDefault(); openTrack(); });
        var ftEl=document.getElementById("footTrack"); if(ftEl) ftEl.addEventListener("click", openTrack);
        document.getElementById("closeTrackBtn").addEventListener("click", closeTrack);
        document.getElementById("closeAdminBtn").addEventListener("click", closeAdmin);
        document.getElementById("trackBtn").addEventListener("click", doTrack);
        document.getElementById("invoiceClose").addEventListener("click", closeInvoice);
        document.getElementById("invoiceBack").addEventListener("click", closeInvoice);
        document.getElementById("invoiceDone").addEventListener("click", closeInvoice);
        document.getElementById("invoicePrint").addEventListener("click", function(){ downloadInvoice(this); });
        bindAdminEvents();
        bindGrowthControls();
        handleOAuthReturn();
        if (!adminToken && !admPendingMsg) restoreAdminSession();
        /* Admin entry is hidden from the storefront (2026-12-24,
           Hasan): no Admin Panel / Admin Preview links anywhere a
           customer can see. The only way in is typing #admin after
           the domain, which lands on the admin login screen; the
           no-login Design Preview is reachable only from a button
           on that login screen. #admin-preview therefore also
           lands on the login screen, never straight in the panel.
           Leaving the hash returns to the storefront. */
        function admHashRoute(initial){
          var h = window.location.hash || "";
          if (h === "#admin" || h === "#admin-preview") openAdmin();
          /* On the FIRST call never close the panel: a Google /
             password-reset return has just opened it above
             (handleOAuthReturn strips the token hash), and closing
             here dumped the admin straight back on the storefront
             after a successful login. Only a later hashchange away
             from #admin leaves the panel. */
          else { if (!initial && adminIsOpen()) closeAdmin(); pdRoute(); }
        }
        admHashRoute(true);
        window.addEventListener("hashchange", function(){
          if (admHashGuard){ admHashGuard = false; return; }
          admHashRoute(false);
        });
        document.getElementById("closeCartBtn").addEventListener("click", closeCart);
        document.getElementById("closeWishBtn").addEventListener("click", closeWish);
        document.getElementById("closeOrdersBtn").addEventListener("click", closeOrders);
        document.getElementById("overlay").addEventListener("click", function(){ closeCart(); closeWish(); closeOrders(); closeTrack(); closeAdmin(); closeAccount(); });
        document.getElementById("checkoutBtn").addEventListener("click", placeOrder);
        document.getElementById("toDetailsBtn").addEventListener("click", function(){ if (cartItems.length) showStep(2); });
        document.getElementById("backToCartBtn").addEventListener("click", function(){ if (checkoutItems) exitBuyNow(); renderCart(); showStep(1); });
        document.getElementById("toReviewBtn").addEventListener("click", function(){ if (validateDetails(true)) showStep(3); });
        document.getElementById("backToDetailsBtn").addEventListener("click", function(){ showStep(2); });
        document.getElementById("clearCartBtn").addEventListener("click", function(){ clearCart(); showStep(1); });
        document.getElementById("confirmClose").addEventListener("click", closeConfirm);
        document.getElementById("confirmBack").addEventListener("click", closeConfirm);
        ["cName","cPhone","cEmail","cDistrictSearch","cArea","cAddr"].forEach(function(fid){
          var el = document.getElementById(fid);
          el.addEventListener("input", function(){ el.classList.remove("invalid"); var wrap = el.closest ? el.closest(".field") : el.parentElement; var er = wrap ? wrap.querySelector(".field-err") : null; if (er) er.classList.remove("show"); });
          el.addEventListener("change", function(){ el.classList.remove("invalid"); });
        });
        bindLocSearch();
        document.getElementById("cDistrict").addEventListener("change", function(){ paintDeliveryUI(); updateTotals(); if (checkoutStep === 3) buildReview(); });
        document.getElementById("cDistrictSearch").addEventListener("input", function(){ selectedAddressId = null; });
        document.querySelectorAll("[data-search]").forEach(function(inp){
          inp.addEventListener("input", function(){ setSearch(inp.value); });
        });
        document.getElementById("sortSel").addEventListener("change", function(){ sortMode = this.value; renderProducts(); });
        document.getElementById("filters").addEventListener("click", function(e){
          var b = e.target.closest ? e.target.closest("button[data-cat]") : null;
          if (b) setCat(b.getAttribute("data-cat"));
        });
        var testiPrevEl = document.getElementById("testiPrev");
        if (testiPrevEl) testiPrevEl.addEventListener("click", function(){ testiGo(testiIdx - 1); });
        var testiNextEl = document.getElementById("testiNext");
        if (testiNextEl) testiNextEl.addEventListener("click", function(){ testiGo(testiIdx + 1); });
        var testiDotsEl = document.getElementById("testiDots");
        if (testiDotsEl) testiDotsEl.addEventListener("click", function(e){
          var b = e.target.closest ? e.target.closest("button[data-testi]") : null;
          if (b) testiGo(parseInt(b.getAttribute("data-testi"), 10));
        });
        /* delegated card actions (grid + featured) */
        function cardClick(e){
          if (!e.target.closest) return;
          var swb = e.target.closest("button[data-swatch]");
          if (swb){ swatchSel[swb.getAttribute("data-swatch")] = parseInt(swb.getAttribute("data-swatch-idx"), 10); renderProducts(); renderFeatured(); return; }
          var sh = e.target.closest("button[data-share]");
          if (sh){ shareProduct(prodById(sh.getAttribute("data-share"))); return; }
          var bn = e.target.closest("button[data-buynow]");
          if (bn && !bn.disabled) { buyNow(bn.getAttribute("data-buynow"), 1); return; }
          var w = e.target.closest("button[data-wish]");
          var q = e.target.closest("[data-qv]");
          var a = e.target.closest("button[data-add]");
          if (w) toggleWish(w.getAttribute("data-wish"));
          else if (a && !a.disabled) addToCart(a.getAttribute("data-add"));
          else if (q) openQV(q.getAttribute("data-qv"));
        }
        document.getElementById("grid").addEventListener("click", cardClick);
        var fg=document.getElementById("trendGrid")||document.getElementById("featGrid"); if(fg) fg.addEventListener("click", cardClick);
        document.getElementById("catGrid").addEventListener("click", function(e){
          var b = e.target.closest ? e.target.closest("button[data-goto-cat]") : null;
          if (b){ setCat(b.getAttribute("data-goto-cat")); document.getElementById("products").scrollIntoView({ behavior: "smooth" }); }
        });
        document.querySelector("footer").addEventListener("click", function(e){
          var b = e.target.closest ? e.target.closest("button[data-goto-cat]") : null;
          if (b){ setCat(b.getAttribute("data-goto-cat")); document.getElementById("products").scrollIntoView({ behavior: "smooth" }); }
        });
        var tgEl=document.getElementById("tipsGrid"); if(tgEl) tgEl.addEventListener("click", function(e){
          var a = e.target.closest ? e.target.closest("a[data-tip-cat]") : null;
          if (a){ setCat(a.getAttribute("data-tip-cat")); }
        });
        document.getElementById("cartView").addEventListener("click", function(e){
          if (!e.target.closest) return;
          var dec = e.target.closest("button[data-dec]");
          var inc = e.target.closest("button[data-inc]");
          var rm  = e.target.closest("button[data-rm]");
          if (dec){ var di = parseInt(dec.getAttribute("data-dec"), 10); if (cartItems[di]) setQtyAt(di, cartItems[di].qty - 1); if (!cartItems.length) showStep(1); }
          else if (inc){ var ii = parseInt(inc.getAttribute("data-inc"), 10); if (cartItems[ii]) setQtyAt(ii, cartItems[ii].qty + 1); }
          else if (rm){ setQtyAt(parseInt(rm.getAttribute("data-rm"), 10), 0); if (!cartItems.length) showStep(1); }
        });
        document.getElementById("wishBody").addEventListener("click", function(e){
          if (!e.target.closest) return;
          var add = e.target.closest("button[data-wadd]");
          var buy = e.target.closest("button[data-wbuy]");
          var rm  = e.target.closest("button[data-wrm]");
          if (buy && !buy.disabled) buyNow(buy.getAttribute("data-wbuy"), 1);
          else if (add && !add.disabled) addToCart(add.getAttribute("data-wadd"));
          else if (rm) toggleWish(rm.getAttribute("data-wrm"));
        });
        document.getElementById("ordersBody").addEventListener("click", function(e){
          if (!e.target.closest) return;
          var ro = e.target.closest("button[data-reorder]");
          var ak = e.target.closest("button[data-ask]");
          var iv = e.target.closest("button[data-invoice]");
          var ivp = e.target.closest("button[data-invoice-pdf]");
          if (ro){
            var o1 = orders.filter(function(x){ return x.id === ro.getAttribute("data-reorder"); })[0];
            if (o1){ o1.items.forEach(function(it){ addToCart(it.id, it.qty, it.v, true, it.size || "", { colour: it.colour_en || it.colour || "", colour_hex: it.colour_hex || "" }); }); showToast(s("reordered")); closeOrders(); openCart(); showStep(1); }
          } else if (ak){
            var oid = ak.getAttribute("data-ask");
            window.open(waLink(SETTINGS.whatsapp, s("ask_msg") + oid), "_blank");
          } else if (ivp){
            var o3 = orders.filter(function(x){ return x.id === ivp.getAttribute("data-invoice-pdf"); })[0];
            if (o3) downloadInvoicePDF(o3, ivp);
          } else if (iv){
            var o2 = orders.filter(function(x){ return x.id === iv.getAttribute("data-invoice"); })[0];
            if (o2) openInvoice(o2);
          }
        });
        document.addEventListener("keydown", function(e){ if (e.key === "Escape"){ var hadDrawer = anyDrawerOpen(); closeCart(); closeWish(); closeOrders(); closeTrack(); closeAdmin(); closeAccount(); closeQV(); closeConfirm(); closeInvoice(); if (!hadDrawer) closeProductPage(false); } });

        document.addEventListener("error", function(e){
          var el = e.target;
          if (el && el.tagName === "IMG" && el.getAttribute("data-fallback")){
            var fb = el.getAttribute("data-fallback");
            el.removeAttribute("data-fallback");
            if (fb && el.getAttribute("src") !== fb){ el.setAttribute("src", fb); return; }
          }
          /* Auto-optimized upload: if the 600px card file is ever
             missing, fall back to the full photo instead of a
             placeholder (covers cart/hero/search thumbs too). */
          if (el && el.tagName === "IMG" && !el.getAttribute("data-vb-full-tried") &&
              typeof vbUploadedProductImageParts === "function"){
            var upParts = vbUploadedProductImageParts(el.getAttribute("src") || el.src || "");
            if (upParts && upParts.isCard){
              el.setAttribute("data-vb-full-tried", "1");
              el.setAttribute("src", upParts.full);
              return;
            }
          }
          if (el && el.tagName === "IMG" && el.getAttribute("data-ph")){
            var d = document.createElement("div");
            d.className = el.getAttribute("data-phclass") || "ph";
            d.textContent = catLabel(el.getAttribute("data-ph"));
            el.replaceWith(d);
          }
        }, true);
        document.addEventListener("click", function(e){
          if (!e.target.closest) return;
          var b = e.target.closest("#langBn, #langEn, #drawerLangBn, #drawerLangEn");
          if (b) setLang(b.id === "langBn" || b.id === "drawerLangBn" ? "bn" : "en");
        }, true);
      }
      bindControls();
      syncDrawerA11y();
      rrFetchApproved();
      dynInit();
      renderAll(); /* first load: English, unless this device saved Bangla */
      testiTimer = setInterval(function(){ testiIdx = (testiIdx + 1) % TESTIS.length; renderTesti(); }, 6000);
    