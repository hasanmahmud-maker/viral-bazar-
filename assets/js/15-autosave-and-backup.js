/* ============================================================
   Viral Bazar — 15-autosave-and-backup.js
   Auto-save drafts, revisions/history, soft delete, backup & export.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ============================================================
         AUTO-SAVE · REVISIONS · VALIDATION · SOFT DELETE · BACKUP
         (2026-12-16, on the existing Supabase stack)
         - Editors auto-save a DRAFT 3s after typing stops (debounce).
           Auto-save never publishes: Publish / Save stays manual.
         - Every change is backed up on this device immediately
           (localStorage + sessionStorage); on reload or when the
           connection returns, the draft can be restored / re-synced.
         - Publish + product/settings/collection saves insert an
           admin_revisions row (before/after) for History / rollback.
           AI-API changes keep using the existing change_log.
         - Deletes are soft (deleted_at + is_active=false) with a
           Deleted view + Restore. Nothing here hard-deletes the
           four soft-delete tables.
         - Design Preview: indicators and demo data are labelled,
           exports are demo files, and nothing writes to Supabase.
         ============================================================ */
      var VB_AUTO_DEBOUNCE = 3000;
      var vbAuto = { timers: {}, status: {}, pending: {}, dismissed: {} };
      var vbHist = { rows: null, loading: false, err: "", arm: "" };
      var vbDel = { rows: null, loading: false, err: "" };
      var vbExp = { busy: false };
      vbDel.localProducts = lsGet("vb_prod_soft_deleted", []);
      vbDel.previewHidden = {};

      function vbNowTime(){
        var d = new Date();
        function p(n){ return (n < 10 ? "0" : "") + n; }
        return bnDigits(p(d.getHours()) + ":" + p(d.getMinutes()));
      }
      function vbDateTime(iso){
        if (!iso) return "—";
        var d = new Date(iso);
        if (isNaN(d.getTime())) return String(iso).slice(0, 16);
        return fmtDate(iso) + " · " + bnDigits(d.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit" }));
      }
      function vbCloneSafe(o){ try { return JSON.parse(JSON.stringify(o == null ? null : o)); } catch(e){ return null; } }

      /* ---------- sanitization + validation ---------- */
      function vbStrip(v){
        return String(v == null ? "" : v)
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<[^>]*>/g, "")
          .replace(/javascript\s*:/gi, "")
          .replace(/\bon\w+\s*=/gi, "")
          .trim();
      }
      function vbValidEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim()); }
      function vbValidPhone(v){
        var d = String(v || "").replace(/[\s\-()]/g, "");
        return /^(\+?880|0)1[3-9][0-9]{8}$/.test(d) || /^\+?[0-9]{10,15}$/.test(d);
      }
      function vbValidUrl(v, allowPath){
        var s = String(v || "").trim();
        if (!s) return true;
        if (/^https?:\/\/[^\s]+\.[^\s]+$/i.test(s)) return true;
        if (allowPath && /^(assets\/|\/|\.\/|\.\.\/|#)/.test(s)) return true;
        if (allowPath && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s)) return true;
        return false;
      }
      function vbFieldError(id, msg){
        var el = document.getElementById(id);
        if (!el) return false;
        var wrap = el.closest ? el.closest(".adm-field") : null;
        if (wrap) wrap.classList.add("invalid");
        el.setAttribute("aria-invalid", "true");
        var errId = id + "-err";
        var err = document.getElementById(errId);
        if (!err){
          err = document.createElement("span");
          err.className = "vb-field-err";
          err.id = errId;
          err.setAttribute("role", "alert");
          if (wrap) wrap.appendChild(err); else el.parentNode.appendChild(err);
        }
        err.textContent = msg;
        return false;
      }
      function vbClearFieldError(id){
        var el = document.getElementById(id);
        var err = document.getElementById(id + "-err");
        if (err) err.remove();
        if (el){
          el.removeAttribute("aria-invalid");
          var wrap = el.closest ? el.closest(".adm-field") : null;
          if (wrap) wrap.classList.remove("invalid");
        }
      }
      function vbVal(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; }
      /* Product editor validation. Invalid data never saves, in
         preview or live; errors are inline, Bangla/English. */
      function vbValidateProductForm(){
        var ok = true, first = "";
        function bad(id, bn, en){ ok = false; if (!first) first = id; vbFieldError(id, L(bn, en)); }
        ["pfNameBn","pfNameEn","pfPrice","pfOld","pfCost","pfStock","pfImg","pfSku","pfColours"].forEach(vbClearFieldError);
        if (!vbVal("pfNameBn") && !vbVal("pfNameEn")){
          bad("pfNameBn", "পণ্যের নাম দিন (বাংলা বা English যেকোনো একটি)।", "Enter a product name (Bangla or English).");
          bad("pfNameEn", "পণ্যের নাম দিন (বাংলা বা English যেকোনো একটি)।", "Enter a product name (Bangla or English).");
        }
        var price = vbVal("pfPrice");
        if (price === "" || isNaN(Number(price)) || Number(price) < 0)
          bad("pfPrice", "সঠিক বিক্রয় মূল্য দিন — ০ বা তার বেশি সংখ্যা হতে হবে।", "Enter a valid selling price — a number of 0 or more.");
        var old = vbVal("pfOld");
        if (old !== "" && (isNaN(Number(old)) || Number(old) < 0))
          bad("pfOld", "Compare price সঠিক নয় — ০ বা তার বেশি দিন, অথবা ঘরটি খালি রাখুন।", "Compare price is invalid — enter 0 or more, or leave it blank.");
        var cost = vbVal("pfCost");
        if (cost !== "" && (isNaN(Number(cost)) || Number(cost) < 0))
          bad("pfCost", "পাইকারি মূল্য সঠিক নয় — ০ বা তার বেশি দিন, অথবা ঘরটি খালি রাখুন।", "Wholesale cost is invalid — enter 0 or more, or leave it blank.");
        var stock = vbVal("pfStock");
        if (stock === "" || isNaN(Number(stock)) || Number(stock) < 0 || Math.floor(Number(stock)) !== Number(stock))
          bad("pfStock", "স্টক পূর্ণ সংখ্যা হতে হবে — ০ বা তার বেশি।", "Stock must be a whole number — 0 or more.");
        if (!vbValidUrl(vbVal("pfImg"), true))
          bad("pfImg", "ছবির URL সঠিক নয় — https://… অথবা assets/… পথ দিন।", "Photo URL is invalid — use an https://… URL or an assets/… path.");
        var sku = vbVal("pfSku");
        if (sku && !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(sku))
          bad("pfSku", "SKU-তে শুধু ইংরেজি অক্ষর, সংখ্যা, - ও _ ব্যবহার করুন।", "SKU may only contain letters, numbers, - and _.");
        var cols = vbVal("pfColours");
        if (cols && cols.split(",").some(function(x){ return x.trim() && !/^#[0-9a-fA-F]{3,8}$/.test(x.trim()); }))
          bad("pfColours", "রঙ hex ফরম্যাটে দিন, যেমন #333333, #C23B2E।", "Enter colours as hex, e.g. #333333, #C23B2E.");
        if (!ok && first){
          var f = document.getElementById(first);
          if (f){ f.focus(); f.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }
        return ok;
      }
      function vbValidateSettingsForm(){
        var ok = true, first = "";
        function bad(id, bn, en){ ok = false; if (!first) first = id; vbFieldError(id, L(bn, en)); }
        ["sf-shop_name","sf-whatsapp","sf-facebook","sf-email","sf-bkash","sf-nagad","sf-delivery_charge_home_district","sf-delivery_charge_other_district","sf-fb_pixel_id","sf-ga_measurement_id"].forEach(vbClearFieldError);
        if (document.getElementById("sf-shop_name") && !vbVal("sf-shop_name"))
          bad("sf-shop_name", "দোকানের নাম খালি রাখা যাবে না।", "Shop name cannot be empty.");
        if (vbVal("sf-whatsapp") && !vbValidPhone(vbVal("sf-whatsapp")))
          bad("sf-whatsapp", "সঠিক WhatsApp নম্বর দিন, যেমন 01325-252615।", "Enter a valid WhatsApp number, e.g. 01325-252615.");
        if (vbVal("sf-facebook") && !vbValidUrl(vbVal("sf-facebook"), false))
          bad("sf-facebook", "সঠিক Facebook URL দিন, যেমন https://www.facebook.com/…", "Enter a valid Facebook URL, e.g. https://www.facebook.com/…");
        if (vbVal("sf-email") && !vbValidEmail(vbVal("sf-email")))
          bad("sf-email", "সঠিক ইমেইল ঠিকানা দিন।", "Enter a valid email address.");
        ["sf-bkash", "sf-nagad"].forEach(function(id){
          if (vbVal(id) && !vbValidPhone(vbVal(id)))
            bad(id, "সঠিক মার্চেন্ট নম্বর দিন।", "Enter a valid merchant number.");
        });
        ["sf-delivery_charge_home_district", "sf-delivery_charge_other_district"].forEach(function(id){
          var dc = vbVal(id);
          if (document.getElementById(id) && (dc === "" || isNaN(Number(dc)) || Number(dc) < 0))
            bad(id, "ডেলিভারি চার্জ ০ বা তার বেশি সংখ্যা হতে হবে।", "Delivery charge must be a number of 0 or more.");
        });
        if (vbVal("sf-fb_pixel_id") && !validPixelId(vbVal("sf-fb_pixel_id")))
          bad("sf-fb_pixel_id", "Facebook Pixel ID শুধু সংখ্যা হয় (৫–২০ অঙ্ক)।", "A Facebook Pixel ID is digits only (5–20 digits).");
        if (vbVal("sf-ga_measurement_id") && !validGaId(vbVal("sf-ga_measurement_id")))
          bad("sf-ga_measurement_id", "Google Analytics ID-এর ফরম্যাট G-XXXXXXXXXX।", "A Google Analytics ID looks like G-XXXXXXXXXX.");
        if (!ok && first){
          var f = document.getElementById(first);
          if (f){ f.focus(); f.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }
        return ok;
      }
      function vbValidateCollForm(name){
        var cfg = COLL_CFG[name];
        if (!cfg) return true;
        var ok = true, first = "";
        function bad(id, bn, en){ ok = false; if (!first) first = id; vbFieldError(id, L(bn, en)); }
        cfg.fields.forEach(function(fd){ vbClearFieldError("cf-" + name + "-" + fd.k); });
        var required = {
          categories: ["name_bn", "slug"], banners: ["title", "image"],
          testimonials: ["name", "quote"], brands: ["name"], pages: ["title", "slug"],
          menus: ["label", "url"], blog: ["title"], promotions: ["title"]
        }[name] || [cfg.fields[0].k];
        /* Categories/testimonials accept either language name. */
        if (name === "categories" && (vbVal("cf-categories-name_bn") || vbVal("cf-categories-name_en")))
          required = ["slug"];
        if (name === "testimonials" && (vbVal("cf-testimonials-quote") || vbVal("cf-testimonials-quote_bn")))
          required = ["name"];
        required.forEach(function(k){
          if (!vbVal("cf-" + name + "-" + k)){
            var fd = cfg.fields.filter(function(x){ return x.k === k; })[0];
            var label = fd ? (lang === "bn" ? fd.bn : fd.en) : k;
            bad("cf-" + name + "-" + k, label + " — এই ঘরটি পূরণ করা বাধ্যতামূলক।", label + " is required.");
          }
        });
        cfg.fields.forEach(function(fd){
          var id = "cf-" + name + "-" + fd.k;
          var v = vbVal(id);
          if (!v) return;
          if (fd.type === "number" && (isNaN(Number(v)) || Number(v) < 0))
            bad(id, "০ বা তার বেশি সংখ্যা দিন।", "Enter a number of 0 or more.");
          if ((fd.k === "url" || fd.k === "link" || fd.k === "image") && !vbValidUrl(v, true))
            bad(id, "সঠিক URL বা পথ দিন, যেমন https://… অথবা assets/…", "Enter a valid URL or path, e.g. https://… or assets/…");
          if (fd.k === "slug" && !/^[a-z0-9][a-z0-9-]*$/.test(v.toLowerCase()))
            bad(id, "স্লাগে শুধু ছোট ইংরেজি অক্ষর, সংখ্যা ও - ব্যবহার করুন।", "Slug may only contain lowercase letters, numbers and -.");
        });
        if (!ok && first){
          var f = document.getElementById(first);
          if (f){ f.focus(); f.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }
        return ok;
      }

      /* ---------- auto-save engine ---------- */
      function vbAutoKey(scope){ return "vb_autosave_" + scope; }
      function vbAutoBackupWrite(scope, data){
        if (admPreview) return; /* demo: nothing writes, not even locally */
        var payload = { scope: scope, saved_at: new Date().toISOString(), data: data };
        try { localStorage.setItem(vbAutoKey(scope), JSON.stringify(payload)); } catch(e){
          /* Quota (usually a data-URL photo): retry without big images. */
          try {
            var slim = vbCloneSafe(payload);
            if (slim && slim.data && slim.data.fields && String(slim.data.fields.pfImg || "").indexOf("data:") === 0) slim.data.fields.pfImg = "";
            if (slim && slim.data && slim.data.design){
              if (String(slim.data.design.hero_photo || "").indexOf("data:") === 0) slim.data.design.hero_photo = "";
              if (Array.isArray(slim.data.design.hero_photos))
                slim.data.design.hero_photos = slim.data.design.hero_photos.filter(function(u){ return String(u || "").indexOf("data:") !== 0; });
              if (String(slim.data.design.logo || "").indexOf("data:") === 0) slim.data.design.logo = "";
            }
            localStorage.setItem(vbAutoKey(scope), JSON.stringify(slim));
          } catch(e2){}
        }
        try { sessionStorage.setItem(vbAutoKey(scope), JSON.stringify(payload)); } catch(e){}
      }
      function vbAutoBackupRead(scope){
        var raw = null;
        try { raw = localStorage.getItem(vbAutoKey(scope)); } catch(e){}
        if (!raw){ try { raw = sessionStorage.getItem(vbAutoKey(scope)); } catch(e){} }
        if (!raw) return null;
        try { var p = JSON.parse(raw); return (p && p.data) ? p : null; } catch(e){ return null; }
      }
      function vbAutoClear(scope){
        try { localStorage.removeItem(vbAutoKey(scope)); } catch(e){}
        try { sessionStorage.removeItem(vbAutoKey(scope)); } catch(e){}
        delete vbAuto.pending[scope];
        delete vbAuto.dismissed[scope];
      }
      function vbAutoSetStatus(scope, kind, msg){
        vbAuto.status[scope] = { kind: kind, msg: msg || "", at: Date.now() };
        vbAutoPaint(scope);
        if (scope === "design" && typeof czPaintStatus === "function"){
          var map = { saving: "busy", saved: "draft", offline: "error", error: "error", unsaved: "unsaved", demo: "unsaved" };
          if (czStatus.kind !== "published" || kind === "unsaved")
            czStatus = { kind: map[kind] || "unsaved", msg: msg || "" };
          czPaintStatus();
        }
      }
      function vbAutoStatusHTML(scope){
        var st = vbAuto.status[scope];
        if (admPreview)
          return '<span class="vb-auto demo" data-auto-scope="' + scope + '"><span class="dot"></span>' +
            esc(st && st.msg ? st.msg : L("Demo auto-save — কিছুই সেভ হয় না", "Demo auto-save — nothing is saved")) + '</span>';
        if (!st) return '<span class="vb-auto" data-auto-scope="' + scope + '"><span class="dot"></span>' +
          L("Auto-save চালু — লেখা থামলেই draft সেভ হবে", "Auto-save on — drafts save when you stop typing") + '</span>';
        return '<span class="vb-auto ' + esc(st.kind) + '" data-auto-scope="' + scope + '"><span class="dot"></span>' + esc(st.msg) + '</span>';
      }
      function vbAutoPaint(scope){
        document.querySelectorAll('[data-auto-scope="' + scope + '"]').forEach(function(el){
          var tmp = document.createElement("div");
          tmp.innerHTML = vbAutoStatusHTML(scope);
          if (tmp.firstChild) el.replaceWith(tmp.firstChild);
        });
      }
      function vbCollectProductDraft(){
        var fields = {}, checks = {};
        ["pfImg","pfNameBn","pfNameEn","pfDescBn","pfDescEn","pfCat","pfBrand","pfPrice","pfOld","pfStock","pfSku","pfBadge","pfSizes","pfColours"].forEach(function(id){
          var el = document.getElementById(id);
          if (el) fields[id] = el.value;
        });
        ["pfActive","pfFeatured","pfTrending"].forEach(function(id){
          var el = document.getElementById(id);
          if (el) checks[id] = !!el.checked;
        });
        /* Wholesale cost is deliberately NOT auto-saved or backed up
           on the device — it only ever goes to product_costs on Save. */
        return { id: admProdEdit, fields: fields, checks: checks };
      }
      function vbCollectSettingsDraft(){
        var st = vbCloneSafe(admSettings || {}) || {};
        ["shop_name","whatsapp","facebook","email","tagline","bkash","nagad","site_title","currency","fb_pixel_id","ga_measurement_id"].forEach(function(k){
          var inp = document.getElementById("sf-" + k);
          if (inp) st[k] = vbStrip(inp.value);
        });
        var adBn = document.getElementById("sf-address_bn"); if (adBn) st.address_bn = vbStrip(adBn.value);
        var adEn = document.getElementById("sf-address_en"); if (adEn) st.address_en = vbStrip(adEn.value);
        st.address = st.address_en || st.address_bn || st.address || "";
        [["sf-delivery_charge_home_district", "delivery_charge_home_district"], ["sf-delivery_charge_other_district", "delivery_charge_other_district"]].forEach(function(pair){
          var dc = document.getElementById(pair[0]);
          if (dc){ var dv = parseFloat(dc.value); if (isFinite(dv) && dv >= 0) st[pair[1]] = dv; }
        });
        delete st.delivery_charge; delete st.del_in; delete st.del_out;
        var cod = document.getElementById("sf-cod"); if (cod) st.cod = cod.checked;
        var mt = document.getElementById("sf-maintenance"); if (mt) st.maintenance = mt.checked;
        return st;
      }
      function vbAutoCollect(scope){
        if (scope === "design") return (typeof czSnapshot === "function" && czState) ? czSnapshot() : null;
        if (scope === "product") return document.getElementById("pfNameBn") ? vbCollectProductDraft() : null;
        if (scope === "settings") return vbCollectSettingsDraft();
        return null;
      }
      function vbAutoDraftKey(scope, data){
        if (scope === "design") return "vb_design";
        if (scope === "settings") return "vb_draft_settings";
        var id = (data && data.id && data.id !== "new") ? String(data.id).replace(/[^a-zA-Z0-9_-]/g, "-") : "new";
        return "vb_draft_product_" + id;
      }
      /* Background draft save via Supabase REST with the admin JWT.
         Draft only — this can never publish or go live. */
      function vbAutoSaveRemote(scope, data){
        if (admPreview || !adminToken) return Promise.resolve({ ok: false, demo: admPreview, error: "not-logged-in" });
        var key = vbAutoDraftKey(scope, data);
        var body = scope === "design"
          ? { key: key, value: VB_DESIGN || data, draft_value: data, status: "published", updated_by: (adminUser && adminUser.email) || "admin" }
          : { key: key, value: null, draft_value: data, status: "draft", updated_by: (adminUser && adminUser.email) || "admin" };
        return sbRest("POST", "site_content?on_conflict=key", body, { "Prefer": "resolution=merge-duplicates" })
          .then(function(r){ return r.ok ? { ok: true } : { ok: false, status: r.status, error: czErrText(r) }; })
          .catch(function(err){ return { ok: false, status: 0, error: String((err && err.message) || err || "network") }; });
      }
      function vbAutoRun(scope){
        var data = vbAuto.pending[scope] || vbAutoCollect(scope);
        if (!data) return;
        if (admPreview){
          vbAutoSetStatus(scope, "demo", L("Demo auto-save — কিছুই সেভ হয়নি (প্রিভিউ)", "Demo auto-save — nothing was saved (preview)"));
          return;
        }
        if (!navigator.onLine){
          vbAutoSetStatus(scope, "offline", L("Offline — সংযোগ ফিরলেই আবার চেষ্টা হবে", "Offline — will retry when connection returns"));
          return;
        }
        vbAutoSetStatus(scope, "saving", L("Saving… draft সেভ হচ্ছে", "Saving… draft"));
        vbAutoSaveRemote(scope, data).then(function(r){
          if (r.ok){
            delete vbAuto.pending[scope];
            vbAutoSetStatus(scope, "saved", L("Saved ", "Saved ") + vbNowTime() + L(" — draft (লাইভ নয়)", " — draft (not live)"));
          } else if (!navigator.onLine || r.status === 0){
            vbAuto.pending[scope] = data;
            vbAutoSetStatus(scope, "offline", L("Offline — সংযোগ ফিরলেই আবার চেষ্টা হবে", "Offline — will retry when connection returns"));
          } else {
            vbAuto.pending[scope] = data;
            vbAutoSetStatus(scope, "error", L("Auto-save হয়নি (", "Auto-save failed (") + (r.error || ("HTTP " + r.status)) +
              L(") — এই ডিভাইসে backup আছে", ") — backed up on this device"));
          }
        });
      }
      /* Called on every edit: local backup immediately, server draft
         after 3s without typing (debounce). */
      function vbAutoSchedule(scope){
        var data = vbAutoCollect(scope);
        if (!data) return;
        vbAuto.pending[scope] = data;
        vbAutoBackupWrite(scope, data);
        if (admPreview){
          vbAutoSetStatus(scope, "demo", L("Demo auto-save — কিছুই সেভ হয় না (প্রিভিউ)", "Demo auto-save — nothing is saved (preview)"));
          return;
        }
        vbAutoSetStatus(scope, "unsaved", L("পরিবর্তন আছে — auto-save হবে…", "Unsaved changes — auto-saving soon…"));
        clearTimeout(vbAuto.timers[scope]);
        vbAuto.timers[scope] = setTimeout(function(){ vbAutoRun(scope); }, VB_AUTO_DEBOUNCE);
      }
      function vbAutoRetryPending(){
        Object.keys(vbAuto.pending).forEach(function(scope){
          if (vbAuto.pending[scope]) vbAutoRun(scope);
        });
      }
      window.addEventListener("online", function(){ vbAutoRetryPending(); });
      window.addEventListener("offline", function(){
        Object.keys(vbAuto.pending).forEach(function(scope){
          vbAutoSetStatus(scope, "offline", L("Offline — সংযোগ ফিরলেই আবার চেষ্টা হবে", "Offline — will retry when connection returns"));
        });
      });
      setInterval(function(){
        if (navigator.onLine && Object.keys(vbAuto.pending).length && adminToken && !admPreview) vbAutoRetryPending();
      }, 30000);
      /* Restore banner: shown when a device backup exists that is not
         what the editor currently holds. */
      function vbRestoreBannerHTML(scope){
        if (vbAuto.dismissed[scope]) return "";
        var backup = vbAutoBackupRead(scope);
        if (!backup) return "";
        if (scope === "product"){
          var bid = backup.data && backup.data.id;
          if (String(bid || "new") !== String(admProdEdit || "new")) return "";
        }
        if (scope === "design" && czState && typeof czSnapshot === "function"){
          try {
            if (JSON.stringify(backup.data) === JSON.stringify(czSnapshot())) return "";
          } catch(e){}
        }
        return '<div class="vb-restore" role="status"><span><strong>' +
          L("অসেভড draft পাওয়া গেছে", "Unsaved draft found") + '</strong> — ' +
          L("এই ডিভাইসে ", "backed up on this device at ") + esc(vbDateTime(backup.saved_at)) +
          L("। আগের লেখা ফিরিয়ে আনবেন?", ". Restore your previous edits?") +
          (admPreview ? ' <span class="vb-tag">DEMO</span>' : '') +
          '</span><span class="acts">' +
          '<button type="button" class="adm-btn sm" data-act="vb-restore" data-scope="' + scope + '">' + L("Draft ফিরিয়ে আনুন", "Restore draft") + '</button>' +
          '<button type="button" class="adm-btn ghost sm" data-act="vb-discard" data-scope="' + scope + '">' + L("বাদ দিন", "Discard") + '</button>' +
          '</span></div>';
      }
      function vbApplyDesignSnapshot(snap){
        if (!snap || typeof snap !== "object") return false;
        czInit(false);
        czState = vbMergeDesign(vbDesignDefaults(), vbCloneSafe(snap));
        czProducts = czSeedProducts(); czCats = czSeedCats(); czTips = czSeedTips();
        czProdEdit = null; czCatEdit = null;
        return true;
      }
      function vbRestoreDraft(scope){
        var backup = vbAutoBackupRead(scope);
        if (!backup){ showToast(L("কোনো backup draft নেই", "No backed-up draft found")); return; }
        if (scope === "design"){
          if (vbApplyDesignSnapshot(backup.data)){
            vbAuto.dismissed[scope] = true;
            czMarkUnsaved();
            renderAdmView();
            showToast(L("Draft ফিরিয়ে আনা হয়েছে — Publish না করা পর্যন্ত লাইভ বদলাবে না।", "Draft restored — the live site does not change until you Publish."));
          }
          return;
        }
        if (scope === "product"){
          var d = backup.data || {};
          Object.keys(d.fields || {}).forEach(function(id){
            var el = document.getElementById(id);
            if (el) el.value = d.fields[id];
          });
          Object.keys(d.checks || {}).forEach(function(id){
            var el = document.getElementById(id);
            if (el) el.checked = !!d.checks[id];
          });
          vbAuto.dismissed[scope] = true;
          paintAdmProdPreview();
          vbAutoSchedule("product");
          var bannerEl = document.querySelector(".vb-restore");
          if (bannerEl) bannerEl.remove();
          showToast(L("Product draft ফিরিয়ে আনা হয়েছে। পাইকারি মূল্য auto-save হয় না — দরকার হলে আবার বসান।",
            "Product draft restored. Wholesale cost is never auto-saved — re-enter it if needed."));
          return;
        }
        if (scope === "settings"){
          admSettings = Object.assign({}, admSettings || {}, vbCloneSafe(backup.data) || {});
          normalizeAdmDeliverySettings();
          vbAuto.dismissed[scope] = true;
          renderAdmView();
          vbAutoSchedule("settings");
          showToast(L("Settings draft ফিরিয়ে আনা হয়েছে — “সেভ করুন” চাপলেই লাইভ হবে।",
            "Settings draft restored — press Save settings to apply it live."));
        }
      }

      /* ---------- revisions / history ---------- */
      function vbRevision(entityType, entityId, action, before, after){
        if (admPreview || !adminToken) return Promise.resolve(false);
        return sbRest("POST", "admin_revisions", {
          entity_type: entityType, entity_id: String(entityId == null ? "" : entityId),
          action: action, before_data: vbCloneSafe(before), after_data: vbCloneSafe(after),
          changed_by: (adminUser && adminUser.email) || "admin"
        }).then(function(r){ return !!r.ok; }).catch(function(){ return false; });
      }
      function vbDiffSummary(before, after){
        if (!before && after) return L("নতুন তৈরি", "Created");
        if (before && !after) return L("মুছে ফেলা (soft delete)", "Deleted (soft delete)");
        if (!before || !after) return "";
        var keys = {};
        Object.keys(before).forEach(function(k){ keys[k] = 1; });
        Object.keys(after).forEach(function(k){ keys[k] = 1; });
        var changed = Object.keys(keys).filter(function(k){
          return JSON.stringify(before[k]) !== JSON.stringify(after[k]);
        });
        if (!changed.length) return L("কোনো দৃশ্যমান পরিবর্তন নেই", "No visible change");
        return L("বদলেছে: ", "Changed: ") + changed.slice(0, 8).join(", ") + (changed.length > 8 ? " +" + (changed.length - 8) : "");
      }

      function vbDemoHistory(){
        var designAfter = vbMergeDesign(vbDesignDefaults(), { design: { primary: "#0E9594", accent: "#E8820C" } });
        var prod = (admProducts[0] ? vbCloneSafe(admProducts[0]) : { id: "demo-1", name_en: "Demo Product", name_bn: "ডেমো পণ্য", price: 320, stock: 25, active: true });
        var prodAfter = vbCloneSafe(prod); prodAfter.price = (Number(prod.price) || 0) + 30;
        var now = Date.now();
        return [
          { id: "demo-rev-1", source: "admin_revisions", entity_type: "design", entity_id: "vb_design", action: "publish",
            before_data: vbDesignDefaults(), after_data: designAfter, changed_by: "demo@viral-bazar", created_at: new Date(now - 3600000).toISOString(), demo: true },
          { id: "demo-rev-2", source: "admin_revisions", entity_type: "product", entity_id: String(prod.id), action: "update",
            before_data: prod, after_data: prodAfter, changed_by: "demo@viral-bazar", created_at: new Date(now - 7200000).toISOString(), demo: true },
          { id: "demo-rev-3", source: "change_log", entity_type: "site_content", entity_id: "hero", action: "update",
            before_data: null, after_data: null, changed_by: "AI API (demo)", created_at: new Date(now - 10800000).toISOString(), demo: true }
        ];
      }
      function vbLoadHistory(){
        if (admPreview){ vbHist.rows = vbDemoHistory(); vbHist.err = ""; return; }
        if (!adminToken || vbHist.loading) return;
        vbHist.loading = true; vbHist.err = "";
        Promise.all([
          sbRest("GET", "admin_revisions?select=*&order=created_at.desc&limit=60"),
          sbRest("GET", "change_log?select=*&order=created_at.desc&limit=30")
        ]).then(function(rs){
          vbHist.loading = false;
          var rows = [], errs = [];
          if (rs[0].ok && Array.isArray(rs[0].data))
            rows = rows.concat(rs[0].data.map(function(r){ r.source = "admin_revisions"; return r; }));
          else errs.push("admin_revisions: " + sbErrText(rs[0]));
          if (rs[1].ok && Array.isArray(rs[1].data))
            rows = rows.concat(rs[1].data.map(function(r){
              return { id: r.id, source: "change_log", entity_type: r.entity_type || "content",
                entity_id: r.entity_id || "", action: r.action || "update",
                before_data: r.before_data || r.old_value || null, after_data: r.after_data || r.new_value || null,
                changed_by: r.actor || r.changed_by || "AI API", created_at: r.created_at };
            }));
          rows.sort(function(a, b){ return String(b.created_at || "").localeCompare(String(a.created_at || "")); });
          vbHist.rows = rows;
          vbHist.err = errs.join(" · ");
          if (adminIsOpen() && admView === "history") renderAdmView();
        }).catch(function(err){
          vbHist.loading = false;
          vbHist.err = String((err && err.message) || err || "network error");
          if (adminIsOpen() && admView === "history") renderAdmView();
        });
      }
      function vbEntityLabel(t){
        return {
          design: L("থিম / ডিজাইন", "Theme / design"), product: L("পণ্য", "Product"),
          settings: L("সেটিংস", "Settings"), categories: L("ক্যাটাগরি", "Category"),
          banners: L("ব্যানার", "Banner"), testimonials: L("টেস্টিমোনিয়াল", "Testimonial"),
          team: L("টিম মেম্বার", "Team member"),
          site_content: L("কনটেন্ট (AI API)", "Content (AI API)")
        }[t] || t;
      }
      function vHistory(){
        if (vbHist.rows === null && !vbHist.loading) vbLoadHistory();
        var h = admPageHead(L("ইতিহাস / Version History", "History / Version History"),
          L("প্রতিটি Publish ও সেভের আগের/পরের অবস্থা এখানে থাকে। ভুল হলে যেকোনো version-এ ফিরে যাওয়া যাবে। AI API-র পরিবর্তন change_log থেকে আসে।",
            "Every publish and save keeps its before/after state here. Roll back to any version if something goes wrong. AI-API changes come from change_log."));
        if (admPreview) h += '<div class="adm-banner preview" style="margin-top:.8rem"><span><span class="pv-tag">PREVIEW</span> ' +
          L("ডেমো history — আসল version দেখতে লগইন করুন। Restore চাপলে শুধু এই প্রিভিউতেই বদলাবে।",
            "Demo history — log in to see real versions. Restore only changes this preview.") + '</span></div>';
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' + L("সাম্প্রতিক পরিবর্তন", "Recent changes") + '</h3>' +
          '<button type="button" class="adm-btn ghost sm" data-act="vb-hist-refresh">' + L("↻ রিফ্রেশ", "↻ Refresh") + '</button></div>';
        if (vbHist.loading) h += '<div class="adm-empty">' + L("History লোড হচ্ছে…", "Loading history…") + '</div>';
        else if (vbHist.err && !(vbHist.rows || []).length)
          h += '<div class="adm-empty">' + L("History পড়া যায়নি: ", "Could not read history: ") + esc(vbHist.err) + '</div>';
        else if (!(vbHist.rows || []).length)
          h += '<div class="adm-empty">' + L("এখনো কোনো version নেই — প্রথম Publish বা সেভের পর এখানে দেখা যাবে।", "No versions yet — they appear after the first publish or save.") + '</div>';
        else h += (vbHist.rows || []).map(function(r){
          var arm = vbHist.arm === String(r.id);
          var canRestore = r.source === "change_log" ? !!r.id : !!(r.after_data || r.before_data);
          return '<div class="vb-hist-row"><div class="vb-hist-mid"><strong>' +
            esc(vbEntityLabel(r.entity_type)) + (r.entity_id ? " · " + esc(r.entity_id) : "") + '</strong> ' +
            '<span class="vb-tag' + (r.action === "publish" ? " pub" : (String(r.action).indexOf("delete") > -1 ? " del" : "")) + '">' + esc(r.action || "") + '</span> ' +
            (r.source === "change_log" ? '<span class="vb-tag ai">AI API</span>' : '') +
            (r.demo ? ' <span class="vb-tag">DEMO</span>' : '') +
            '<span>' + esc(vbDiffSummary(r.before_data, r.after_data)) + '</span>' +
            '<span>' + esc(vbDateTime(r.created_at)) + (r.changed_by ? " · " + esc(r.changed_by) : "") + '</span></div>' +
            (canRestore ? '<button type="button" class="adm-btn ' + (arm ? "red" : "ghost") + ' sm" data-act="vb-hist-restore" data-id="' + esc(r.id) + '">' +
              (arm ? L("নিশ্চিত? আবার চাপুন — Restore হবে", "Sure? Press again to restore") : L("এই version-এ ফিরুন (Restore)", "Restore this version")) + '</button>' : '') +
            '</div>';
        }).join("");
        if (vbHist.err && (vbHist.rows || []).length)
          h += '<p class="profit-note">' + esc(vbHist.err) + '</p>';
        h += '</div>';
        return h;
      }
      function vbRestoreRevision(id){
        var r = (vbHist.rows || []).filter(function(x){ return String(x.id) === String(id); })[0];
        if (!r) return;
        if (vbHist.arm !== String(id)){ vbHist.arm = String(id); renderAdmView(); return; }
        vbHist.arm = "";
        if (r.source === "change_log"){
          if (admPreview){ showToast(L("ডেমো — AI API rollback লগইন করলে কাজ করবে।", "Demo — AI-API rollback works when logged in.")); renderAdmView(); return; }
          apiRollbackArm = String(r.id);
          apiRollback(r.id);
          return;
        }
        var target = r.after_data || r.before_data;
        if (r.entity_type === "design"){
          if (vbApplyDesignSnapshot(target)){
            if (admPreview){
              czMarkUnsaved();
              admView = "theme"; renderAdmChrome(); renderAdmView();
              showToast(L("ডেমো version প্রিভিউতে ফিরিয়ে আনা হয়েছে — কিছু লাইভ হয়নি।", "Demo version restored in preview — nothing went live."));
            } else {
              vbRevision("design", "vb_design", "restore", VB_DESIGN, target);
              admView = "theme"; renderAdmChrome(); renderAdmView();
              czPublish();
            }
          }
          return;
        }
        if (r.entity_type === "product" && target){
          var rec = vbCloneSafe(target);
          rec.deleted_at = null;
          if (admPreview){
            var idx = -1;
            admProducts.forEach(function(p, i){ if (String(p.id) === String(rec.id)) idx = i; });
            if (idx > -1) admProducts[idx] = rec; else admProducts.unshift(rec);
            showToast(L("ডেমো product version ফিরিয়ে আনা হয়েছে (প্রিভিউ)।", "Demo product version restored (preview)."));
            renderAdmView();
            return;
          }
          var before = admProducts.filter(function(p){ return String(p.id) === String(rec.id); })[0] || null;
          prodRemoteSaveDetailed(rec, false).then(function(res){
            if (!res.ok){ showToast(L("Restore হয়নি: ", "Restore failed: ") + res.error); return; }
            if (res.row && res.row.id != null) rec.id = res.row.id;
            var i2 = -1;
            admProducts.forEach(function(p, i){ if (String(p.id) === String(rec.id)) i2 = i; });
            if (i2 > -1) admProducts[i2] = rec; else admProducts.unshift(rec);
            saveProdOver(); syncStorefrontProduct(rec); syncCustomizerProduct(rec);
            vbRevision("product", rec.sku || rec.id, "restore", before, rec);
            showToast(L("Product-এর আগের version ফিরিয়ে আনা হয়েছে ✓", "Previous product version restored ✓"));
            renderAdmView();
          });
          return;
        }
        if (r.entity_type === "settings" && target){
          var beforeS = vbCloneSafe(admSettings);
          admSettings = Object.assign({}, admSettings || {}, vbCloneSafe(target));
          normalizeAdmDeliverySettings();
          if (admPreview){ showToast(L("ডেমো settings version ফিরিয়ে আনা হয়েছে (প্রিভিউ)।", "Demo settings version restored (preview).")); renderAdmView(); return; }
          saveAdmSettings().then(function(){
            vbRevision("settings", "shop_settings", "restore", beforeS, admSettings);
            renderAdmView();
          });
          return;
        }
        if (r.entity_type === "team" && target){
          var tm = teamNorm(target);
          tm.deleted_at = null;
          var tmId = r.entity_id || tm.id;
          if (admPreview){
            if (admTeam){
              var ti = -1;
              admTeam.forEach(function(x, i){ if (String(x.id) === String(tmId)) ti = i; });
              if (ti > -1) admTeam[ti] = tm; else admTeam.push(tm);
              admTeam = teamSortList(admTeam);
            }
            showToast(L("ডেমো টিম কার্ডের version প্রিভিউতে ফিরিয়ে আনা হয়েছে।", "Demo team card version restored in preview."));
            renderAdmView();
            return;
          }
          var tmBody = { name: tm.name, name_bn: tm.name_bn, role: tm.role, role_bn: tm.role_bn,
            designation: tm.designation, designation_bn: tm.designation_bn, photo_url: tm.photo_url,
            bio: tm.bio, bio_bn: tm.bio_bn, facebook_url: tm.facebook_url, whatsapp: tm.whatsapp,
            email: tm.email, sort_order: tm.sort_order, is_active: tm.is_active, deleted_at: null };
          sbRest("PATCH", "team_members?id=eq." + encodeURIComponent(tmId), tmBody, { "Prefer": "return=representation" })
          .then(function(res){
            if (!res.ok){ showToast(L("Restore হয়নি: ", "Restore failed: ") + sbErrText(res)); return; }
            var savedTm = Array.isArray(res.data) && res.data[0] ? teamNorm(res.data[0]) : tm;
            if (admTeam){
              var i3 = -1;
              admTeam.forEach(function(x, i){ if (String(x.id) === String(tmId)) i3 = i; });
              if (i3 > -1) admTeam[i3] = savedTm; else admTeam.push(savedTm);
              admTeam = teamSortList(admTeam);
            }
            vbRevision("team", tmId, "restore", null, savedTm);
            teamSyncStorefront();
            if (typeof dynRefresh === "function") dynRefresh(true);
            showToast(L("টিম কার্ডের আগের version ফিরিয়ে আনা হয়েছে ✓", "Previous team card version restored ✓"));
            renderAdmView();
          }).catch(function(err){ showToast(L("Restore হয়নি: ", "Restore failed: ") + String((err && err.message) || err)); });
          return;
        }
        if (["categories", "banners", "testimonials"].indexOf(r.entity_type) > -1 && target){
          var name = r.entity_type;
          var items = collGet(name, COLL_CFG[name].seed()).slice();
          var rec2 = vbCloneSafe(target);
          rec2.deleted_at = null;
          if (rec2.active !== undefined) rec2.active = true;
          if (rec2.is_active !== undefined) rec2.is_active = true;
          var ix = -1;
          items.forEach(function(x, i){ if (String(x.id) === String(rec2.id)) ix = i; });
          if (ix > -1) items[ix] = rec2; else items.unshift(rec2);
          if (!admPreview) lsSet("vb_coll_" + name, items);
          if (!admPreview){
            collSet(name, items);
            vbRevision(name, rec2.id, "restore", null, rec2);
          }
          showToast(L("আগের version ফিরিয়ে আনা হয়েছে ✓", "Previous version restored ✓"));
          renderAdmView();
          return;
        }
        showToast(L("এই version restore করা যাচ্ছে না।", "This version cannot be restored."));
      }

      /* ---------- soft delete / Deleted view ---------- */
      function vbIsDeleted(it){ return !!(it && it.deleted_at); }
      function vbDemoDeleted(){
        var now = Date.now();
        return [
          { type: "product", item: { id: "demo-del-product", sku: "VB-DEMO-DEL", name_bn: "ডেমো মুছে ফেলা পণ্য", name_en: "Demo Deleted Product", price: 499, stock: 12, active: false, cat: "home", img: "", created_at: new Date(now - 86400000 * 9).toISOString(), updated_at: new Date(now - 86400000 * 2).toISOString(), deleted_at: new Date(now - 86400000 * 2).toISOString() } },
          { type: "categories", item: { id: "demo-del-cat", name_bn: "ডেমো ক্যাটাগরি", name_en: "Demo Category", slug: "demo-category", deleted_at: new Date(now - 86400000).toISOString() } },
          { type: "banners", item: { id: "demo-del-banner", title: "Demo Banner", image: "assets/img-2.jpg", active: false, deleted_at: new Date(now - 43200000).toISOString() } },
          { type: "testimonials", item: { id: "demo-del-testi", name: "Demo Customer", quote: "Demo quote", deleted_at: new Date(now - 3600000).toISOString() } },
          { type: "team", item: { id: "demo-del-team", name: "Demo Team Member", name_bn: "ডেমো টিম মেম্বার", role: "Demo role", role_bn: "ডেমো রোল", sort_order: 9, is_active: false, deleted_at: new Date(now - 1800000).toISOString() } }
        ];
      }
      function vbLocalDeletedRows(){
        var rows = [];
        ["categories", "banners", "testimonials"].forEach(function(name){
          collGet(name, COLL_CFG[name].seed()).forEach(function(it){
            if (vbIsDeleted(it)) rows.push({ type: name, item: it });
          });
        });
        (vbDel.localProducts || []).forEach(function(p){ rows.push({ type: "product", item: p }); });
        return rows;
      }
      function vbLoadDeleted(){
        if (admPreview){
          if (!vbDel.rows) vbDel.rows = vbDemoDeleted();
          return;
        }
        if (!adminToken || vbDel.loading) return;
        vbDel.loading = true; vbDel.err = "";
        var tables = [["product", "products"], ["categories", "categories"], ["banners", "banners"], ["testimonials", "testimonials"], ["team", "team_members"]];
        Promise.all(tables.map(function(t){
          return sbRest("GET", t[1] + "?select=*&deleted_at=not.is.null&order=deleted_at.desc&limit=200")
            .then(function(r){ return { type: t[0], r: r }; })
            .catch(function(err){ return { type: t[0], r: { ok: false, status: 0, raw: String((err && err.message) || err) } }; });
        })).then(function(rs){
          vbDel.loading = false;
          var rows = [], errs = [];
          rs.forEach(function(x){
            if (x.r.ok && Array.isArray(x.r.data))
              x.r.data.forEach(function(row){ rows.push({ type: x.type, item: row, remote: true }); });
            else errs.push(x.type + ": " + sbErrText(x.r));
          });
          /* Merge device-only soft deletes that are not on the server yet. */
          vbLocalDeletedRows().forEach(function(lr){
            var exists = rows.some(function(r){ return r.type === lr.type && String(r.item.id) === String(lr.item.id); });
            if (!exists) rows.push(lr);
          });
          vbDel.rows = rows;
          vbDel.err = errs.join(" · ");
          if (adminIsOpen() && admView === "deleted") renderAdmView();
        });
      }
      function vbDeletedName(row){
        var it = row.item || {};
        if (row.type === "product") return (lang === "bn" ? (it.name_bn || it.name_en || it.name) : (it.name_en || it.name_bn || it.name)) || it.sku || it.id;
        if (row.type === "categories") return (lang === "bn" ? (it.name_bn || it.name_en) : (it.name_en || it.name_bn)) || it.slug || it.id;
        if (row.type === "banners") return it.title || it.id;
        if (row.type === "testimonials") return it.name || it.name_bn || it.id;
        if (row.type === "team") return (lang === "bn" ? (it.name_bn || it.name) : (it.name || it.name_bn)) || it.id;
        return it.name || it.title || it.id;
      }
      function vDeleted(){
        if (vbDel.rows === null && !vbDel.loading) vbLoadDeleted();
        var h = admPageHead(L("মুছে ফেলা / Deleted", "Deleted"),
          L("ডিলিট করা পণ্য, ক্যাটাগরি, ব্যানার, টেস্টিমোনিয়াল ও টিম মেম্বার কার্ড এখানে থাকে — দোকানে বা সাধারণ তালিকায় দেখায় না। ভুলে ডিলিট হলে Restore চাপলেই ফিরে আসবে।",
            "Deleted products, categories, banners, testimonials and team member cards live here — hidden from the shop and normal lists. Restore brings anything back."));
        if (admPreview) h += '<div class="adm-banner preview" style="margin-top:.8rem"><span><span class="pv-tag">PREVIEW</span> ' +
          L("ডেমো deleted তালিকা — Restore শুধু এই প্রিভিউতেই কাজ করবে।", "Demo deleted list — Restore only affects this preview.") + '</span></div>';
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' + L("Soft-deleted আইটেম", "Soft-deleted items") + '</h3>' +
          '<button type="button" class="adm-btn ghost sm" data-act="vb-del-refresh">' + L("↻ রিফ্রেশ", "↻ Refresh") + '</button></div>';
        if (vbDel.loading) h += '<div class="adm-empty">' + L("লোড হচ্ছে…", "Loading…") + '</div>';
        else if (!(vbDel.rows || []).length)
          h += '<div class="adm-empty">' + L("কিছুই মুছে ফেলা হয়নি।", "Nothing has been deleted.") +
            (vbDel.err ? '<br><span class="vb-meta">' + esc(vbDel.err) + '</span>' : '') + '</div>';
        else {
          var groups = { product: [], categories: [], banners: [], testimonials: [], team: [] };
          (vbDel.rows || []).forEach(function(r){ if (groups[r.type]) groups[r.type].push(r); });
          Object.keys(groups).forEach(function(type){
            if (!groups[type].length) return;
            h += '<div class="vb-del-sec"><h3 style="font-size:.95rem">' + esc(vbEntityLabel(type)) + ' (' + bnDigits(groups[type].length) + ')</h3>' +
              '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>' + L("নাম", "Name") + '</th><th>' +
              L("তৈরি", "Created") + '</th><th>' + L("আপডেট", "Updated") + '</th><th>' + L("মুছে ফেলা হয়েছে", "Deleted at") +
              '</th><th>' + L("অ্যাকশন", "Action") + '</th></tr></thead><tbody>' +
              groups[type].map(function(r){
                var it = r.item;
                return '<tr><td><strong>' + esc(vbDeletedName(r)) + '</strong>' +
                  (it.sku ? '<br><span class="vb-meta">SKU: ' + esc(it.sku) + '</span>' : '') +
                  (admPreview ? ' <span class="vb-tag">DEMO</span>' : '') + '</td>' +
                  '<td>' + esc(it.created_at ? vbDateTime(it.created_at) : "—") + '</td>' +
                  '<td>' + esc(it.updated_at ? vbDateTime(it.updated_at) : "—") + '</td>' +
                  '<td>' + esc(it.deleted_at ? vbDateTime(it.deleted_at) : "—") + '</td>' +
                  '<td><button type="button" class="adm-btn sm" data-act="vb-del-restore" data-type="' + esc(type) + '" data-id="' + esc(it.id) + '">' +
                  L("Restore — ফিরিয়ে আনুন", "Restore") + '</button></td></tr>';
              }).join("") + '</tbody></table></div></div>';
          });
          if (vbDel.err) h += '<p class="profit-note">' + esc(vbDel.err) + '</p>';
        }
        h += '</div>';
        return h;
      }
      function vbSoftDeleteRemote(table, id, extra){
        if (admPreview || !adminToken) return Promise.resolve({ ok: false, demo: admPreview });
        var body = Object.assign({ deleted_at: new Date().toISOString() }, extra || {});
        return sbRest("PATCH", table + "?id=eq." + encodeURIComponent(id), body, { "Prefer": "return=representation" })
          .then(function(r){
            if (r.ok) return { ok: true, row: Array.isArray(r.data) ? r.data[0] : null };
            /* Some tables use `active` instead of `is_active`. */
            if (body.is_active !== undefined){
              var body2 = { deleted_at: body.deleted_at, active: false };
              return sbRest("PATCH", table + "?id=eq." + encodeURIComponent(id), body2, { "Prefer": "return=representation" })
                .then(function(r2){ return r2.ok ? { ok: true } : { ok: false, error: sbErrText(r2) }; });
            }
            return { ok: false, error: sbErrText(r) };
          })
          .catch(function(err){ return { ok: false, error: String((err && err.message) || err || "network") }; });
      }
      function vbRestoreDeleted(type, id){
        var row = (vbDel.rows || []).filter(function(r){ return r.type === type && String(r.item.id) === String(id); })[0];
        if (!row) return;
        var it = row.item;
        function done(msg){
          vbDel.rows = (vbDel.rows || []).filter(function(r){ return !(r.type === type && String(r.item.id) === String(id)); });
          showToast(msg);
          renderAdmView();
        }
        if (type === "product"){
          var rec = admProductRecord(it, {
            sku: it.sku || "", name_bn: it.name_bn || it.name || "", name_en: it.name_en || it.name || "",
            desc_bn: it.description_bn || it.desc_bn || "", desc_en: it.description_en || it.desc_en || "",
            price: it.price, old_price: it.compare_at_price != null ? it.compare_at_price : it.old_price,
            stock: it.stock_quantity != null ? it.stock_quantity : it.stock,
            active: true, cat: it.category || it.cat || "home", brand: it.brand || "",
            img: it.image_url || it.img || "", badge: it.badge || ""
          });
          rec.id = it.id; rec.created_at = it.created_at || null;
          rec.updated_at = new Date().toISOString(); rec.deleted_at = null;
          if (admPreview){
            admProducts.unshift(rec);
            done(L("ডেমো পণ্য ফিরিয়ে আনা হয়েছে (প্রিভিউ) ✓", "Demo product restored (preview) ✓"));
            return;
          }
          sbRest("PATCH", "products?id=eq." + encodeURIComponent(id),
            { deleted_at: null, is_active: true }, { "Prefer": "return=representation" })
          .then(function(r){
            if (!r.ok){ showToast(L("Restore হয়নি: ", "Restore failed: ") + sbErrText(r)); return; }
            admProducts.unshift(rec);
            vbDel.localProducts = (vbDel.localProducts || []).filter(function(p){ return String(p.id) !== String(id); });
            saveProdOver(); syncStorefrontProduct(rec); syncCustomizerProduct(rec);
            vbRevision("product", rec.sku || rec.id, "restore", it, rec);
            done(L("পণ্য ফিরিয়ে আনা হয়েছে — আবার দোকানে দেখাবে ✓", "Product restored — it is back in the shop ✓"));
          }).catch(function(err){ showToast(L("Restore হয়নি: ", "Restore failed: ") + String((err && err.message) || err)); });
          return;
        }
        if (type === "team"){
          var member = teamNorm(it);
          member.deleted_at = null;
          member.is_active = true;
          if (admPreview){
            if (admTeam) admTeam = teamSortList(admTeam.concat([member]));
            done(L("ডেমো টিম কার্ড ফিরিয়ে আনা হয়েছে (প্রিভিউ) ✓", "Demo team card restored (preview) ✓"));
            return;
          }
          sbRest("PATCH", "team_members?id=eq." + encodeURIComponent(id),
            { deleted_at: null, is_active: true }, { "Prefer": "return=representation" })
          .then(function(r){
            if (!r.ok){ showToast(L("Restore হয়নি: ", "Restore failed: ") + sbErrText(r)); return; }
            var row = Array.isArray(r.data) && r.data[0] ? teamNorm(r.data[0]) : member;
            if (admTeam) admTeam = teamSortList(admTeam.filter(function(x){ return String(x.id) !== String(id); }).concat([row]));
            if (typeof vbRevision === "function") vbRevision("team", id, "restore", it, row);
            teamSyncStorefront();
            if (typeof dynRefresh === "function") dynRefresh(true);
            done(L("টিম কার্ড ফিরিয়ে আনা হয়েছে — আবার ওয়েবসাইটে দেখাবে ✓", "Team card restored — it is back on the website ✓"));
          }).catch(function(err){ showToast(L("Restore হয়নি: ", "Restore failed: ") + String((err && err.message) || err)); });
          return;
        }
        /* categories / banners / testimonials */
        var name = type;
        var items = collGet(name, COLL_CFG[name].seed()).slice();
        var local = items.filter(function(x){ return String(x.id) === String(id); })[0];
        if (local){
          local.deleted_at = null;
          if (local.active !== undefined) local.active = true;
          if (local.is_active !== undefined) local.is_active = true;
          local.updated_at = new Date().toISOString();
        } else {
          var rec2 = vbCloneSafe(it) || {};
          rec2.deleted_at = null;
          if (rec2.active !== undefined) rec2.active = true;
          if (rec2.is_active !== undefined) rec2.is_active = true;
          items.unshift(rec2);
          local = rec2;
        }
        if (admPreview){
          if (vbDel.previewHidden) delete vbDel.previewHidden[name + ":" + id];
          done(L("ডেমো আইটেম ফিরিয়ে আনা হয়েছে (প্রিভিউ) ✓", "Demo item restored (preview) ✓")); return; }
        lsSet("vb_coll_" + name, items);
        var table = collTable(name);
        var patch = { deleted_at: null };
        if (name === "banners") patch.active = true; else patch.is_active = true;
        sbRest("PATCH", table + "?id=eq." + encodeURIComponent(id), patch, { "Prefer": "return=representation" })
        .then(function(r){
          if (!r.ok && patch.is_active !== undefined)
            return sbRest("PATCH", table + "?id=eq." + encodeURIComponent(id), { deleted_at: null, active: true });
          return r;
        }).then(function(r){
          vbRevision(name, id, "restore", it, local);
          done(r && r.ok
            ? L("ফিরিয়ে আনা হয়েছে — আবার লাইভ ✓", "Restored — live again ✓")
            : L("এই ডিভাইসে ফিরিয়ে আনা হয়েছে; সার্ভারে হয়নি: ", "Restored on this device; server said: ") + sbErrText(r));
        }).catch(function(err){
          done(L("এই ডিভাইসে ফিরিয়ে আনা হয়েছে; সার্ভারে পৌঁছানো যায়নি।", "Restored on this device; server unreachable."));
        });
      }

      /* ---------- backup & export ---------- */
      function vbDownloadBlob(content, filename, mime){
        var blob = content instanceof Blob ? content : new Blob([content], { type: mime || "application/octet-stream" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
      }
      function vbTodayStamp(){
        var d = new Date();
        function p(n){ return (n < 10 ? "0" : "") + n; }
        return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
      }
      function vbCsvCell(v){
        var s = v == null ? "" : String(v);
        return '"' + s.replace(/"/g, '""') + '"';
      }
      function vbRowsToCsv(cols, rows){
        var lines = [cols.map(function(c){ return vbCsvCell(c.label); }).join(",")];
        rows.forEach(function(r){
          lines.push(cols.map(function(c){ return vbCsvCell(r[c.k]); }).join(","));
        });
        return "\uFEFF" + lines.join("\r\n");
      }
      function vbRowsToXls(title, cols, rows){
        var html = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8">' +
          '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>' +
          esc(title.slice(0, 28)) + '</x:Name></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head><body>' +
          '<table border="1"><thead><tr>' + cols.map(function(c){ return "<th>" + esc(c.label) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function(r){
            return "<tr>" + cols.map(function(c){
              var v = r[c.k];
              return "<td>" + esc(v == null ? "" : v) + "</td>";
            }).join("") + "</tr>";
          }).join("") + "</tbody></table></body></html>";
        return "\uFEFF" + html;
      }
      function vbExportRange(){
        var fromEl = document.getElementById("vbExpFrom");
        var toEl = document.getElementById("vbExpTo");
        var from = fromEl && fromEl.value ? new Date(fromEl.value + "T00:00:00").getTime() : null;
        var to = toEl && toEl.value ? new Date(toEl.value + "T23:59:59").getTime() : null;
        return { from: from, to: to, fromStr: fromEl ? fromEl.value : "", toStr: toEl ? toEl.value : "" };
      }
      function vbInRange(iso, range){
        if (range.from === null && range.to === null) return true;
        var t = new Date(iso || 0).getTime();
        if (!t) return false;
        if (range.from !== null && t < range.from) return false;
        if (range.to !== null && t > range.to) return false;
        return true;
      }
      function vbDataset(name, range){
        if (name === "orders"){
          var rows = adminOrders.filter(function(o){ return vbInRange(o.created_at || o.date, range); }).map(function(o){
            return {
              order_id: o.order_code || o.id || "", date: o.created_at || o.date || "",
              customer: orderCustName(o), phone: orderCustPhone(o), email: orderCustEmail(o),
              district: o.district || (o.customer && o.customer.district) || "",
              address: o.address || (o.customer && o.customer.address) || "",
              items: orderItemsText(o), status: normStatus(o),
              subtotal: o.subtotal != null ? o.subtotal : "", discount: o.discount != null ? o.discount : (o.discount_amount || 0),
              delivery_charge: o.delivery_charge != null ? o.delivery_charge : (o.delivery || 0),
              total: orderTotal(o)
            };
          });
          return { title: L("অর্ডার", "Orders"), rows: rows, cols: [
            { k: "order_id", label: "Order ID" }, { k: "date", label: "Date" },
            { k: "customer", label: "Customer" }, { k: "phone", label: "Phone" },
            { k: "email", label: "Email" }, { k: "district", label: "District" },
            { k: "address", label: "Address" }, { k: "items", label: "Items" },
            { k: "status", label: "Status" }, { k: "subtotal", label: "Subtotal (BDT)" },
            { k: "discount", label: "Discount (BDT)" }, { k: "delivery_charge", label: "Delivery (BDT)" },
            { k: "total", label: "Total (BDT)" } ] };
        }
        if (name === "products"){
          var showCost = canSeeCost();
          var prows = admProducts.map(function(p){
            var cost = showCost ? admCosts[admSkuOf(p)] : null;
            return {
              sku: p.sku || "", name_bn: p.name_bn || "", name_en: p.name_en || "",
              category: p.cat || "", brand: p.brand || "",
              selling_price: p.price, compare_price: p.old_price != null ? p.old_price : "",
              wholesale_cost_admin_only: cost != null ? cost : "",
              profit_per_unit: cost != null ? Math.round((Number(p.price) || 0) - cost) : "",
              stock: p.stock, active: p.active !== false ? "yes" : "no",
              created_at: p.created_at || "", updated_at: p.updated_at || ""
            };
          });
          return { title: L("পণ্য", "Products"), rows: prows, cols: [
            { k: "sku", label: "SKU" }, { k: "name_bn", label: "Name (Bangla)" },
            { k: "name_en", label: "Name (English)" }, { k: "category", label: "Category" },
            { k: "brand", label: "Brand" }, { k: "selling_price", label: "Selling price (BDT)" },
            { k: "compare_price", label: "Compare price (BDT)" },
            { k: "wholesale_cost_admin_only", label: "Wholesale cost — ADMIN ONLY (BDT)" },
            { k: "profit_per_unit", label: "Profit/unit (BDT)" }, { k: "stock", label: "Stock" },
            { k: "active", label: "Active" }, { k: "created_at", label: "Created" },
            { k: "updated_at", label: "Updated" } ] };
        }
        if (name === "customers"){
          var crows = customersDerived().map(function(c){
            return { name: c.name, phone: c.phone, email: c.email || "", orders: c.count,
              total_spent: c.spent, last_order: c.last || "" };
          });
          return { title: L("কাস্টমার", "Customers"), rows: crows, cols: [
            { k: "name", label: "Name" }, { k: "phone", label: "Phone" },
            { k: "email", label: "Email" }, { k: "orders", label: "Orders" },
            { k: "total_spent", label: "Total spent (BDT)" }, { k: "last_order", label: "Last order" } ] };
        }
        /* profit */
        var c = profitCompute(range.from, range.to);
        var frows = c.rows.map(function(r){
          var has = r.revenueKnown > 0 || r.cost > 0;
          var prof = r.revenueKnown - r.cost;
          return {
            product: r.name, sku: r.sku || "", qty_sold: r.qty,
            revenue: Math.round(r.revenue),
            wholesale_cost: has ? Math.round(r.cost) : "",
            profit: has ? Math.round(prof) : "",
            margin_pct: r.revenueKnown > 0 ? (prof / r.revenueKnown * 100).toFixed(1) : "",
            missing_cost_qty: r.missingQty || 0
          };
        });
        frows.push({ product: L("মোট", "TOTAL"), sku: "", qty_sold: "",
          revenue: Math.round(c.revenue), wholesale_cost: Math.round(c.cogs),
          profit: Math.round(c.profit), margin_pct: c.margin.toFixed(1), missing_cost_qty: "" });
        return { title: L("লাভের হিসাব", "Profit"), rows: frows, cols: [
          { k: "product", label: "Product" }, { k: "sku", label: "SKU" },
          { k: "qty_sold", label: "Qty sold" }, { k: "revenue", label: "Revenue (BDT)" },
          { k: "wholesale_cost", label: "Wholesale cost (BDT)" }, { k: "profit", label: "Profit (BDT)" },
          { k: "margin_pct", label: "Margin %" }, { k: "missing_cost_qty", label: "Qty missing cost" } ] };
      }
      function vbExportPDF(name, ds, range, btn){
        var rangeText = (range.fromStr || range.toStr)
          ? (range.fromStr || "…") + " — " + (range.toStr || "…")
          : L("সব সময়", "All time");
        var html = '<div class="inv-head"><div class="inv-brand"><img src="assets/img-1.png" alt="Viral Bazar logo" />' +
          '<div><h3>Viral Bazar</h3><p>' + esc(ds.title) + " " + L("এক্সপোর্ট", "export") +
          (admPreview ? ' — <strong>DEMO</strong>' : '') + '<br>' + esc(rangeText) + " · " +
          esc(vbDateTime(new Date().toISOString())) + '</p></div></div></div>' +
          '<table><thead><tr>' + ds.cols.map(function(c){ return "<th>" + esc(c.label) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          (ds.rows.length ? ds.rows.map(function(r){
            return "<tr>" + ds.cols.map(function(c){
              var v = r[c.k];
              return "<td>" + esc(v == null ? "" : v) + "</td>";
            }).join("") + "</tr>";
          }).join("") : '<tr><td colspan="' + ds.cols.length + '">' + L("কোনো তথ্য নেই", "No data") + "</td></tr>") +
          "</tbody></table>" +
          '<p class="inv-thanks">' + L("Viral Bazar admin export — পাইকারি মূল্য থাকলে তা শুধু admin-এর জন্য।",
            "Viral Bazar admin export — wholesale costs, when present, are for admin eyes only.") + "</p>";
        var fname = "viral-bazar-" + (admPreview ? "DEMO-" : "") + name + "-" + vbTodayStamp() + ".pdf";
        return downloadHTMLAsPDF(html, fname, btn);
      }
      function vbDoExport(name, fmt, btn){
        var range = vbExportRange();
        function run(){
          var ds = vbDataset(name, range);
          var base = "viral-bazar-" + (admPreview ? "DEMO-" : "") + name + "-" + vbTodayStamp();
          if (fmt === "csv"){
            vbDownloadBlob(vbRowsToCsv(ds.cols, ds.rows), base + ".csv", "text/csv;charset=utf-8");
            showToast(L("CSV ডাউনলোড হয়েছে ✓ (", "CSV downloaded ✓ (") + bnDigits(ds.rows.length) + L(" সারি)", " rows)"));
          } else if (fmt === "xls"){
            vbDownloadBlob(vbRowsToXls("Viral Bazar " + name, ds.cols, ds.rows), base + ".xls", "application/vnd.ms-excel;charset=utf-8");
            showToast(L("Excel ফাইল ডাউনলোড হয়েছে ✓ (", "Excel file downloaded ✓ (") + bnDigits(ds.rows.length) + L(" সারি)", " rows)"));
          } else if (fmt === "json"){
            vbDownloadBlob(JSON.stringify({
              shop: "Viral Bazar", dataset: name, demo: !!admPreview,
              exported_at: new Date().toISOString(),
              range: { from: range.fromStr || null, to: range.toStr || null },
              rows: ds.rows
            }, null, 2), base + ".json", "application/json;charset=utf-8");
            showToast(L("JSON ডাউনলোড হয়েছে ✓ (", "JSON downloaded ✓ (") + bnDigits(ds.rows.length) + L(" সারি)", " rows)"));
          } else if (fmt === "pdf"){
            vbExportPDF(name, ds, range, btn);
          }
        }
        if (name === "profit" && !profitState.loaded && !admPreview){
          loadProfitData(false);
          showToast(L("লাভের তথ্য লোড হচ্ছে — এক মুহূর্ত পর আবার চাপুন।", "Profit data is loading — press again in a moment."));
          return;
        }
        run();
      }
      function vbFullBackup(btn){
        var fname = "viral-bazar-" + (admPreview ? "DEMO-" : "") + "backup-" + vbTodayStamp() + ".json";
        if (admPreview){
          var demo = {
            shop: "Viral Bazar", demo: true,
            note: L("ডিজাইন প্রিভিউর ডেমো backup — আসল তথ্য নয়।", "Design Preview demo backup — not real data."),
            exported_at: new Date().toISOString(),
            products: admProducts, product_costs: admCosts,
            categories: collGet("categories", COLL_CFG.categories.seed()),
            banners: collGet("banners", []), testimonials: collGet("testimonials", []),
            team_members: admTeam || [],
            shop_settings: admSettings, site_content: czState ? [czSnapshot()] : [],
            orders: adminOrders, order_items: profitState.items || [],
            coupons: admCouponItems()
          };
          vbDownloadBlob(JSON.stringify(demo, null, 2), fname, "application/json;charset=utf-8");
          showToast(L("ডেমো backup ডাউনলোড হয়েছে ✓", "Demo backup downloaded ✓"));
          return;
        }
        if (!adminToken){ showToast(L("আগে লগইন করুন।", "Log in first.")); return; }
        if (vbExp.busy) return;
        vbExp.busy = true;
        var oldText = btn ? btn.textContent : "";
        if (btn){ btn.disabled = true; btn.textContent = L("Backup তৈরি হচ্ছে…", "Preparing backup…"); }
        var tables = ["products", "product_costs", "categories", "banners", "testimonials",
          "team_members", "shop_settings", "site_content", "orders", "order_items", "coupons"];
        Promise.all(tables.map(function(t){
          return sbRest("GET", t + "?select=*&limit=2000")
            .then(function(r){ return { t: t, ok: r.ok && Array.isArray(r.data), data: r.ok ? r.data : null, err: r.ok ? "" : sbErrText(r) }; })
            .catch(function(err){ return { t: t, ok: false, data: null, err: String((err && err.message) || err) }; });
        })).then(function(rs){
          vbExp.busy = false;
          if (btn){ btn.disabled = false; btn.textContent = oldText; }
          var out = {
            shop: "Viral Bazar", demo: false, exported_at: new Date().toISOString(),
            exported_by: (adminUser && adminUser.email) || "admin",
            note: "Full admin backup. product_costs contains wholesale prices — keep this file private."
          };
          var failed = [];
          rs.forEach(function(x){
            out[x.t] = x.data;
            if (!x.ok) failed.push(x.t + " (" + x.err + ")");
          });
          if (failed.length) out._errors = failed;
          vbDownloadBlob(JSON.stringify(out, null, 2), fname, "application/json;charset=utf-8");
          showToast(failed.length
            ? L("Backup ডাউনলোড হয়েছে, তবে কিছু টেবিল পড়া যায়নি: ", "Backup downloaded, but some tables could not be read: ") + failed.join(", ")
            : L("সম্পূর্ণ backup ডাউনলোড হয়েছে ✓", "Full backup downloaded ✓"));
        });
      }
      function vBackup(){
        if (!profitState.loaded) loadProfitData(false);
        var h = admPageHead(L("ব্যাকআপ ও এক্সপোর্ট", "Backup & Export"),
          L("এক click-এ সম্পূর্ণ backup, আর অর্ডার/পণ্য/কাস্টমার/লাভের হিসাব CSV, Excel, JSON ও PDF-এ ডাউনলোড করুন।",
            "One-click full backup, plus Orders / Products / Customers / Profit exports as CSV, Excel, JSON and PDF."));
        if (admPreview) h += '<div class="adm-banner preview" style="margin-top:.8rem"><span><span class="pv-tag">PREVIEW</span> ' +
          L("ডেমো ডেটা এক্সপোর্ট হবে — ফাইলের নামে DEMO লেখা থাকবে। আসল backup-এর জন্য লগইন করুন।",
            "Exports use demo data — file names are marked DEMO. Log in for a real backup.") + '</span></div>';
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' + L("সম্পূর্ণ backup (JSON)", "Full backup (JSON)") + '</h3></div>' +
          '<p style="color:#66738C;font-size:.88rem;line-height:1.65;margin:.2rem 0 .9rem">' +
          L("পণ্য, পাইকারি মূল্য (শুধু admin), ক্যাটাগরি, ব্যানার, টেস্টিমোনিয়াল, টিম মেম্বার, সেটিংস, সাইট কনটেন্ট, অর্ডার, অর্ডারের পণ্য ও কুপন — সব এক ফাইলে। ফাইলে পাইকারি দাম থাকে, তাই এটি গোপনে রাখুন।",
            "Products, wholesale costs (admin only), categories, banners, testimonials, team members, settings, site content, orders, order items and coupons — all in one file. It contains wholesale prices, so keep it private.") + '</p>' +
          '<button type="button" class="adm-btn" data-act="vb-backup-full">' + L("⬇ সম্পূর্ণ backup ডাউনলোড", "⬇ Download full backup") + '</button>' +
          '<p class="profit-note" style="margin-top:.9rem">' +
          L("প্রতিদিনের স্বয়ংক্রিয় backup সার্ভার থেকে চলে (আলাদাভাবে সেট করা Muse cron)। Cloud storage (Google Drive / Cloudflare R2) এখনো connect করা হয়নি — connect করলে এখানেই অবস্থা দেখা যাবে।",
            "The scheduled daily backup runs server-side (a Muse cron, set up separately). Cloud storage (Google Drive / Cloudflare R2) is not connected yet — its status will show here once connected.") + '</p></div>';
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3>' + L("তারিখের সীমা (অর্ডার ও লাভের জন্য)", "Date range (for Orders & Profit)") + '</h3></div>' +
          '<div class="vb-date-row">' +
          '<div class="adm-field"><label for="vbExpFrom">' + L("থেকে", "From") + '</label><input type="date" id="vbExpFrom" /></div>' +
          '<div class="adm-field"><label for="vbExpTo">' + L("পর্যন্ত", "To") + '</label><input type="date" id="vbExpTo" /></div>' +
          '<span class="vb-meta">' + L("খালি রাখলে সব সময়ের তথ্য যাবে।", "Leave blank for all time.") + '</span></div></div>';
        var sets = [
          ["orders", L("অর্ডার", "Orders"), bnDigits(adminOrders.length) + " " + L("টি অর্ডার", "orders")],
          ["products", L("পণ্য", "Products"), bnDigits(admProducts.length) + " " + L("টি পণ্য (পাইকারি দামসহ, শুধু admin ফাইলে)", "products (with wholesale cost, admin file only)")],
          ["customers", L("কাস্টমার", "Customers"), bnDigits(customersDerived().length) + " " + L("জন কাস্টমার", "customers")],
          ["profit", L("লাভের হিসাব", "Profit"), L("পণ্য অনুযায়ী বিক্রি, খরচ, লাভ ও margin", "Revenue, cost, profit and margin per product")]
        ];
        h += '<div class="vb-exp-grid">' + sets.map(function(s){
          return '<div class="adm-card vb-exp-card"><h3>' + s[1] + (admPreview ? ' <span class="vb-tag">DEMO</span>' : '') + '</h3>' +
            '<p>' + s[2] + '</p><div class="vb-fmt-row">' +
            ["csv", "xls", "json", "pdf"].map(function(fmt){
              return '<button type="button" class="adm-btn ghost sm" data-act="vb-export" data-set="' + s[0] + '" data-fmt="' + fmt + '">' +
                (fmt === "xls" ? "Excel (.xls)" : fmt.toUpperCase()) + '</button>';
            }).join("") + '</div></div>';
        }).join("") + '</div>';
        return h;
      }
      /* Click routing for the new actions. Returns true when handled.
         Preview-safe actions run on demo data; the rest are blocked
         by the preview gate in bindAdminEvents. */
      function vbHandleClick(act, el){
        if (act === "vb-restore"){ vbRestoreDraft(el.getAttribute("data-scope")); return true; }
        if (act === "vb-discard"){
          var scope = el.getAttribute("data-scope");
          vbAutoClear(scope);
          vbAuto.dismissed[scope] = true;
          showToast(L("Backup draft বাদ দেওয়া হয়েছে।", "Backed-up draft discarded."));
          var banner = el.closest ? el.closest(".vb-restore") : null;
          if (banner) banner.remove();
          if (scope === "design") renderAdmView();
          return true;
        }
        if (act === "vb-hist-refresh"){ vbHist.rows = null; vbLoadHistory(); renderAdmView(); return true; }
        if (act === "vb-hist-restore"){ vbRestoreRevision(el.getAttribute("data-id")); return true; }
        if (act === "vb-del-refresh"){ vbDel.rows = null; vbLoadDeleted(); renderAdmView(); return true; }
        if (act === "vb-del-restore"){ vbRestoreDeleted(el.getAttribute("data-type"), el.getAttribute("data-id")); return true; }
        if (act === "vb-backup-full"){ vbFullBackup(el); return true; }
        if (act === "vb-export"){ vbDoExport(el.getAttribute("data-set"), el.getAttribute("data-fmt"), el); return true; }
        return false;
      }

      function vbValidateCouponForm(){
        var ok = true, first = "";
        function bad(id, bn, en){ ok = false; if (!first) first = id; vbFieldError(id, L(bn, en)); }
        ["cp-code","cp-value","cp-min","cp-max","cp-limit"].forEach(vbClearFieldError);
        var code = vbVal("cp-code").toUpperCase();
        if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code))
          bad("cp-code", "কোডে শুধু ইংরেজি অক্ষর, সংখ্যা, - ও _ ব্যবহার করুন (কমপক্ষে ৩ অক্ষর)।", "Use only letters, numbers, - and _ in the code (at least 3 characters).");
        var type = document.getElementById("cp-type") ? document.getElementById("cp-type").value : "percent";
        var value = vbVal("cp-value");
        if (value === "" || isNaN(Number(value)) || Number(value) <= 0)
          bad("cp-value", "ছাড়ের পরিমাণ দিন — ০-এর বেশি সংখ্যা।", "Enter the discount value — a number above 0.");
        else if (type === "percent" && Number(value) > 100)
          bad("cp-value", "শতকরা ছাড় ১০০%-এর বেশি হতে পারে না।", "Percent discount cannot exceed 100%.");
        ["cp-min","cp-max","cp-limit"].forEach(function(id){
          var v = vbVal(id);
          if (v !== "" && (isNaN(Number(v)) || Number(v) < 0))
            bad(id, "০ বা তার বেশি সংখ্যা দিন, অথবা খালি রাখুন।", "Enter a number of 0 or more, or leave blank.");
        });
        if (!ok && first){
          var f = document.getElementById(first);
          if (f){ f.focus(); f.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }
        return ok;
      }
      function vbPersistLocalDeleted(){
        try { lsSet("vb_prod_soft_deleted", vbDel.localProducts || []); } catch(e){}
      }

      function bindAdminEvents(){
        var panel = document.getElementById("adminDrawer");
        panel.addEventListener("click", function(e){
          if (!e.target.closest) return;
          var admSb = document.getElementById("admSidebar");
          if (admSb && admSb.classList.contains("open") && !e.target.closest("#admSidebar") && !e.target.closest("#admBurger")) admSb.classList.remove("open");
          var navEl = e.target.closest("[data-act='nav']");
          if (navEl){ admGo(navEl.getAttribute("data-view")); return; }
          var el = e.target.closest("[data-act]");
          var burger = e.target.closest("#admBurger");
          /* Sidebar is off-canvas below 1024px (06 CSS); the burger
             must open it there, not toggle a desktop-only class —
             between 861–1023px the menu was unreachable. */
          if (burger){ if (window.innerWidth < 1024) document.getElementById("admSidebar").classList.toggle("open"); else document.getElementById("adminApp").classList.toggle("side-hidden"); return; }
          if (e.target.closest("#admBell")){ admGo("seller"); return; }
          if (e.target.closest("#admLogoutTop")){ if (admPreview) exitAdminPreview(); else adminLogout(); return; }
          if (!el) return;
          var act = el.getAttribute("data-act");
          if (act === "go-home"){ goHomeFromAdmin(); return; }
          if (act === "adm-retry-profile"){ afterSignIn(); return; }
          if (act === "preview-exit"){ exitAdminPreview(); return; }
          if (act === "logout"){ if (admPreview) exitAdminPreview(); else adminLogout(); return; }
          if (act === "profit-range"){ profitState.range = el.getAttribute("data-r") || "30"; renderAdmView(); return; }
          if (act === "profit-refresh"){ profitState.loaded = false; loadProfitData(true); renderAdmView(); return; }
          if (act === "profit-pdf"){ downloadProfitPDF(el); return; }
          if (czHandleClick(act, el)) return;
          if (vbHandleClick(act, el)) return;
          if (teamHandleClick(act, el)) return;
          if (rrHandleClick(act, el)) return;
          if (act === "prod-save" && typeof vbProdImgUploading !== "undefined" && vbProdImgUploading){
            showToast(L("ছবি optimize করে upload হচ্ছে — শেষ হলেই Save করুন।", "The photo is still optimizing/uploading — Save once it finishes."));
            return;
          }
          if (admPreview && act === "prod-save"){
            if (vbValidateProductForm()) showToast(L("ডিজাইন প্রিভিউ — validation ঠিক আছে, কিন্তু কিছু সেভ হবে না। লগইন করুন।", "Design preview — validation passed, but nothing is saved. Log in to save."));
            return;
          }
          if (admPreview && act === "coll-save"){
            if (vbValidateCollForm(el.getAttribute("data-coll"))) showToast(L("ডিজাইন প্রিভিউ — validation ঠিক আছে, কিন্তু কিছু সেভ হবে না।", "Design preview — validation passed, but nothing is saved."));
            return;
          }
          if (admPreview && act === "set-save"){
            if (vbValidateSettingsForm()) showToast(L("ডিজাইন প্রিভিউ — validation ঠিক আছে, কিন্তু কিছু সেভ হবে না।", "Design preview — validation passed, but nothing is saved."));
            return;
          }
          if (admPreview && act === "coupon-save"){
            if (vbValidateCouponForm()) showToast(L("ডিজাইন প্রিভিউ — validation ঠিক আছে, কিন্তু কিছু সেভ হবে না।", "Design preview — validation passed, but nothing is saved."));
            return;
          }
          if (admPreview && ["range", "prod-add", "prod-edit", "prod-cancel", "prod-del", "coll-del", "ord-invoice", "ord-invoice-pdf", "profit-pdf"].indexOf(act) < 0){ showToast(L("এটি ডিজাইন প্রিভিউ — কোনো পরিবর্তন সেভ হবে না। করতে হলে লগইন করুন।", "Design preview — nothing is saved here. Log in to make changes.")); return; }
          if (act === "range"){ admRange = parseInt(el.getAttribute("data-r"), 10); renderAdmView(); return; }
          if (act === "prod-add"){ openAdmProdEditor("new", "products"); return; }
          if (act === "prod-edit"){ openAdmProdEditor(el.getAttribute("data-id"), "products"); return; }
          if (act === "prod-cancel"){ closeAdmProdEditor(); return; }
          if (act === "prod-toggle"){
            var pt = admProducts.filter(function(p){ return String(p.id) === el.getAttribute("data-id"); })[0];
            if (pt){
              pt.active = !pt.active;
              saveProdOver(); syncStorefrontProduct(pt); syncCustomizerProduct(pt);
              prodRemoteSaveDetailed(pt, false).then(function(r){
                if (r.ok) admLiveToast(true, "পণ্য আপডেট হয়েছে", "Product updated");
                else showToast(L("পণ্য Supabase-এ আপডেট হয়নি: ", "Product was NOT updated in Supabase: ") + r.error);
              });
              renderAdmView();
            }
            return;
          }
          if (act === "prod-del"){
            var pd = admProducts.filter(function(p){ return String(p.id) === el.getAttribute("data-id"); })[0];
            if (!pd) return;
            var pdBefore = vbCloneSafe(pd);
            pd.deleted_at = new Date().toISOString();
            pd.active = false;
            pd.updated_at = pd.deleted_at;
            admProducts = admProducts.filter(function(p){ return String(p.id) !== el.getAttribute("data-id"); });
            if (admPreview){
              if (!vbDel.rows) vbDel.rows = vbDemoDeleted();
              vbDel.rows.unshift({ type: "product", item: pd });
              showToast(L("ডেমো পণ্য Deleted-এ গেছে (প্রিভিউ) — Deleted পেজ থেকে Restore করা যাবে।", "Demo product moved to Deleted (preview) — restore it from the Deleted page."));
              renderAdmView(); return;
            }
            vbDel.localProducts = (vbDel.localProducts || []).filter(function(p){ return String(p.id) !== String(pd.id); });
            vbDel.localProducts.unshift(pd);
            vbPersistLocalDeleted();
            if (vbDel.rows) vbDel.rows.unshift({ type: "product", item: pd });
            saveProdOver();
            syncStorefrontProduct(Object.assign({}, pd, { active: false }));
            if (Array.isArray(czProducts)) czProducts = czProducts.filter(function(x){ return String(x.id) !== String(pd.id) && (!pd.sku || String(x.sku || "") !== String(pd.sku)); });
            prodRemoteSaveDetailed(pd, true).then(function(r){
              if (r.ok){
                vbRevision("product", pd.sku || pd.id, "soft_delete", pdBefore, pd);
                showToast(L("পণ্য Deleted-এ গেছে — দোকানে আর দেখাবে না, Deleted পেজ থেকে Restore করা যাবে ✓", "Product moved to Deleted — hidden from the shop, restorable from the Deleted page ✓"));
              } else showToast(L("পণ্য এই ডিভাইসে Deleted-এ গেছে, কিন্তু Supabase-এ হয়নি: ", "Product moved to Deleted on this device, but not in Supabase: ") + r.error);
            });
            renderAdmView(); return;
          }
          if (act === "prod-save"){
            if (admProdSaving) return;
            var rec = admProdDraftFromEditor();
            var isNewProd = admProdEdit === "new";
            var existing = isNewProd ? null : admProducts.filter(function(p){ return String(p.id) === String(admProdEdit); })[0];
            if (!vbValidateProductForm()){
              showAdmProdError(L("লাল ঘরগুলো ঠিক করুন — ভুল তথ্য সেভ হয় না।", "Fix the highlighted fields — invalid data is never saved."));
              return;
            }
            ["name_bn","name_en","desc_bn","desc_en","brand","badge","sku"].forEach(function(k){ rec[k] = vbStrip(rec[k]); });
            rec.name_bn = rec.name_bn || rec.name_en;
            rec.name_en = rec.name_en || rec.name_bn;
            var costRaw = document.getElementById("pfCost") ? document.getElementById("pfCost").value.trim() : "";
            var costVal = costRaw === "" ? null : parseFloat(costRaw);
            if (!rec.sku){
              var slug = rec.name_en.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28) || "PRODUCT";
              rec.sku = "VB-" + slug + "-" + Date.now().toString(36).toUpperCase();
              var skuEl = document.getElementById("pfSku");
              if (skuEl) skuEl.value = rec.sku;
              paintAdmProdPreview();
            }
            var dupSku = admProducts.some(function(p){
              return String(p.sku || "").toLowerCase() === rec.sku.toLowerCase() &&
                (!existing || String(p.id) !== String(existing.id));
            });
            if (dupSku){
              vbFieldError("pfSku", L("এই SKU দিয়ে আরেকটি পণ্য আগেই আছে — আলাদা SKU দিন।", "Another product already uses this SKU — enter a different SKU."));
              showAdmProdError(L("এই SKU দিয়ে আরেকটি পণ্য আগেই আছে — আলাদা SKU দিন।", "Another product already uses this SKU — enter a different SKU."));
              return;
            }
            var prodBefore = existing ? vbCloneSafe(existing) : null;
            rec.id = existing ? existing.id : ("p" + Date.now().toString(36));
            admProdSaving = true;
            admProdError = "";
            document.querySelectorAll('[data-act="prod-save"]').forEach(function(btn){
              btn.disabled = true;
              btn.textContent = L("সেভ হচ্ছে…", "Saving…");
            });
            /* Selling price/details -> public products. Wholesale cost
               -> ONLY admin-only product_costs, after the product save. */
            prodRemoteSaveDetailed(rec, false).then(function(res){
              if (!res.ok){
                admProdSaving = false;
                document.querySelectorAll('[data-act="prod-save"]').forEach(function(btn){
                  btn.disabled = false;
                  btn.textContent = isNewProd ? L("পণ্য যোগ করুন", "Add product") : L("আপডেট করুন", "Update product");
                });
                showAdmProdError(res.error || L("Supabase-এ সেভ হয়নি", "Could not save to Supabase"));
                return;
              }
              if (res.row && res.row.id != null) rec.id = res.row.id;
              if (res.row && res.row.sku) rec.sku = res.row.sku;
              var costP = costVal !== null ? saveAdmCost(rec.sku, rec.id, costVal) : Promise.resolve(null);
              return costP.then(function(costRes){
                admProdSaving = false;
                var idx = -1;
                admProducts.forEach(function(p, i){
                  if (idx < 0 && (String(p.id) === String(rec.id) || (existing && String(p.id) === String(existing.id)))) idx = i;
                });
                rec.updated_at = new Date().toISOString();
                if (!rec.created_at) rec.created_at = (existing && existing.created_at) || rec.updated_at;
                rec.deleted_at = null;
                if (idx > -1) admProducts[idx] = rec; else admProducts.unshift(rec);
                vbAutoClear("product");
                vbRevision("product", rec.sku || rec.id, isNewProd ? "create" : "update", prodBefore, rec);
                saveProdOver();
                syncStorefrontProduct(rec);
                syncCustomizerProduct(rec);
                if (czState && typeof czMarkUnsaved === "function") czMarkUnsaved();
                admProdEdit = null;
                admProdError = "";
                admView = admProdReturnView || "products";
                renderAdmChrome(); renderAdmView();
                var body = document.getElementById("adminBody");
                if (body) body.scrollTop = 0;
                if (costRes && !costRes.ok){
                  showToast(L("পণ্য Supabase-এ সেভ হয়েছে, কিন্তু পাইকারি মূল্য সেভ হয়নি: ",
                    "Product saved in Supabase, but the wholesale cost was NOT saved: ") + costRes.error);
                } else {
                  showToast(L(isNewProd ? "পণ্য যোগ হয়েছে" : "পণ্য আপডেট হয়েছে",
                    isNewProd ? "Product added" : "Product updated") +
                    L(" — homepage card ও sub-page তৈরি/আপডেট হয়েছে ✓", " — homepage card and sub-page created/updated ✓") +
                    (costRes && costRes.ok ? L(" · পাইকারি মূল্য admin-only টেবিলে সেভ হয়েছে ✓", " · wholesale cost saved to the admin-only table ✓") : "") +
                    (res.partial ? L(" (কিছু optional field Supabase schema-তে না থাকায় বাদ গেছে)", " (some optional fields were skipped because the Supabase schema has no column for them)") : ""));
                }
              });
            }).catch(function(err){
              admProdSaving = false;
              document.querySelectorAll('[data-act="prod-save"]').forEach(function(btn){ btn.disabled = false; });
              showAdmProdError(String((err && err.message) || err || "network error"));
            });
            return;
          }
          if (act === "inv-set"){
            var iv = admProducts.filter(function(p){ return String(p.id) === el.getAttribute("data-id"); })[0];
            var inp = document.getElementById("inv-" + el.getAttribute("data-id"));
            if (iv && inp && (inp.value.trim() === "" || isNaN(Number(inp.value)) || Number(inp.value) < 0 || Math.floor(Number(inp.value)) !== Number(inp.value))){
              showToast(L("স্টক পূর্ণ সংখ্যা হতে হবে — ০ বা তার বেশি।", "Stock must be a whole number — 0 or more."));
              inp.focus(); return;
            }
            if (iv && inp){ iv.stock = Math.max(0, parseInt(inp.value, 10) || 0); iv.updated_at = new Date().toISOString(); saveProdOver(); syncStorefrontProduct(iv); syncCustomizerProduct(iv); prodRemoteSave(iv, false).then(function(live){ admLiveToast(live, "স্টক আপডেট হয়েছে", "Stock updated"); }); renderAdmView(); }
            return;
          }
          if (act === "var-add"){
            var vp = admProducts.filter(function(p){ return String(p.id) === el.getAttribute("data-id"); })[0];
            var cin = document.getElementById("vc-" + el.getAttribute("data-id"));
            if (vp && cin){ vp.colours = (vp.colours || []).slice(); if (vp.colours.indexOf(cin.value.toUpperCase()) < 0) vp.colours.push(cin.value.toUpperCase()); saveProdOver(); syncStorefrontProduct(vp); syncCustomizerProduct(vp); prodRemoteSave(vp, false).then(function(live){ admLiveToast(live, "রঙ যোগ হয়েছে", "Colour added"); }); renderAdmView(); }
            return;
          }
          if (act === "bulk-import"){
            var f = document.getElementById("bulkFile").files[0];
            var res = document.getElementById("bulkResult");
            if (!f){ if (res) res.textContent = L("আগে একটি CSV ফাইল বেছে নিন।", "Choose a CSV file first."); return; }
            var rd = new FileReader();
            rd.onload = function(){
              var lines = String(rd.result).split(/\r?\n/).filter(function(x){ return x.trim(); });
              var added = 0, errs = [], newRecs = [];
              lines.slice(1).forEach(function(line, i){
                var c = line.split(",").map(function(x){ return x.trim(); });
                var price = parseFloat(c[2]);
                if (!c[0] || isNaN(price)){ errs.push(L("লাইন ", "Row ") + (i + 2)); return; }
                var recB = { id: "p" + Date.now().toString(36) + i, name_en: c[0], name_bn: c[1] || c[0], price: price, old_price: c[3] ? parseFloat(c[3]) : null, stock: c[4] ? parseInt(c[4], 10) || 0 : 25, cat: ["home", "games", "decor"].indexOf(c[5]) > -1 ? c[5] : "home", brand: "", img: "", active: true, colours: [], sizes: [] };
                admProducts.unshift(recB); newRecs.push(recB); syncStorefrontProduct(recB); syncCustomizerProduct(recB);
                added++;
              });
              saveProdOver();
              if (res) res.textContent = L("Supabase-এ পাঠানো হচ্ছে…", "Sending to Supabase…");
              Promise.all(newRecs.map(function(r){ return prodRemoteSave(r, false); })).then(function(results){
                var live = results.filter(Boolean).length;
                renderAdmView();
                res = document.getElementById("bulkResult");
                if (res) res.innerHTML = L("যোগ হয়েছে: ", "Imported: ") + "<strong>" + added + "</strong> · " +
                  L("Supabase-এ লাইভ: ", "Live in Supabase: ") + "<strong>" + live + "</strong> · " +
                  L("শুধু এই ডিভাইসে: ", "On this device only: ") + "<strong>" + (added - live) + "</strong>" +
                  (errs.length ? "<br>" + L("বাদ পড়েছে: ", "Skipped: ") + errs.join(", ") : "");
                admLiveToast(added > 0 && live === added, "বাল্ক ইমপোর্ট শেষ", "Bulk import done");
              });
            };
            rd.readAsText(f);
            return;
          }
          if (act === "ord-invoice"){ var o1 = findAdmOrder(el.getAttribute("data-id")); if (o1) openInvoice(admOrderToInvoice(o1)); return; }
          if (act === "ord-invoice-pdf"){ var op = findAdmOrder(el.getAttribute("data-id")); if (op) downloadInvoicePDF(admOrderToInvoice(op), el); return; }
          if (act === "ord-label"){ var o2 = findAdmOrder(el.getAttribute("data-id")); if (o2){ invoiceOrder = admOrderToInvoice(o2); document.getElementById("invoiceBody").innerHTML = admLabelHTML(o2); document.getElementById("invoiceWrap").classList.add("show"); } return; }
          if (act === "ord-courier"){ adminSendCourier(el.getAttribute("data-id")); return; }
          if (act === "ord-email-resend"){
            var eo = findAdmOrder(el.getAttribute("data-id"));
            var em = eo ? orderCustEmail(eo) : "";
            if (!eo || !em){ showToast(L("এই অর্ডারে ইমেইল নেই", "This order has no email")); return; }
            eo.email_status = "sending"; renderAdmView();
            osFetch("/send-order-email", { order_id: eo.order_code || eo.id, email: em, type: "order_confirmation", resend: true, status: normStatus(eo), total: orderTotal(eo) }, adminToken)
            .then(function(r){
              var sent = !!(r.ok && !(r.data && (r.data.sent === false || r.data.email_sent === false || r.data.error)));
              eo.email_status = sent ? "sent" : "failed";
              var lo = orders.filter(function(x){ return String(x.id) === String(eo.order_code || eo.id); })[0];
              if (lo){ lo.email_status = eo.email_status; saveOrders(); }
              showToast(sent ? L("ইমেইল পাঠানো হয়েছে ✓", "Email sent ✓") : L("ইমেইল পাঠানো যায়নি — সার্ভার/Resend সেটিংস যাচাই করুন", "Email could not be sent — check the server / Resend settings"));
              renderAdmView();
            })
            .catch(function(){ eo.email_status = "failed"; showToast(L("ইমেইল পাঠানো যায়নি — সার্ভারে পৌঁছানো যায়নি", "Email could not be sent — server unreachable")); renderAdmView(); });
            return;
          }
          if (act === "coupon-cancel"){ admCouponEdit = null; renderAdmView(); return; }
          if (act === "coupon-edit"){ admCouponEdit = el.getAttribute("data-id"); renderAdmView(); return; }
          if (act === "coupon-save"){
            if (!vbValidateCouponForm()){
              showToast(L("লাল ঘরগুলো ঠিক করুন — ভুল তথ্য সেভ হয় না।", "Fix the highlighted fields — invalid data is never saved."));
              return;
            }
            var code = vbStrip(document.getElementById("cp-code").value).toUpperCase();
            var ctype = document.getElementById("cp-type").value;
            var cvalue = parseFloat(document.getElementById("cp-value").value);
            var dup = admCouponItems().filter(function(x){ return x.code === code && String(x.id) !== String(admCouponEdit); })[0];
            if (dup){ showToast(L("এই কোডে আগেই একটি কুপন আছে", "A coupon with this code already exists")); return; }
            var expiry = document.getElementById("cp-expiry").value;
            var coupon = { code: code, type: ctype, value: cvalue,
              min_order: parseFloat(document.getElementById("cp-min").value) || 0,
              max_discount: parseFloat(document.getElementById("cp-max").value) || null,
              expires_at: expiry ? expiry + "T23:59:59" : null,
              usage_limit: parseInt(document.getElementById("cp-limit").value, 10) || null,
              active: document.getElementById("cp-active").checked };
            var existing = admCouponEdit ? admCouponItems().filter(function(x){ return String(x.id) === String(admCouponEdit); })[0] : null;
            var existingId = existing && /^[0-9a-f-]{20,}$/i.test(String(existing.id)) ? existing.id : null;
            coupon.used_count = existing ? existing.used_count : 0;
            el.disabled = true;
            couponServerSave(coupon, existingId).then(function(r){
              el.disabled = false;
              if (r.ok){
                var row = Array.isArray(r.data) ? r.data[0] : r.data;
                admCouponSaveLocal(coupon, (row && row.id) || (existing && existing.id) || null);
                admCouponsNote = "";
                showToast(L("কুপন সেভ হয়েছে — এখন লাইভ ✓", "Coupon saved — now live ✓"));
                loadAdmCoupons();
              } else {
                admCouponSaveLocal(coupon, existing ? existing.id : null);
                admCouponsNote = L("coupons টেবিলটি সার্ভারে এখনো তৈরি হয়নি — কুপনটি এই ডিভাইসে সেভ হয়েছে, টেবিল তৈরি হলেই আবার সেভ করলে লাইভ হবে।",
                  "The coupons table is not on the server yet — the coupon is saved on this device; save it again once the table exists to make it live.");
                showToast(L("কুপন এই ডিভাইসে সেভ হয়েছে (সার্ভার টেবিল বাকি)", "Coupon saved on this device (server table pending)"));
              }
              admCouponEdit = null; renderAdmView();
            });
            return;
          }
          if (act === "coupon-toggle" || act === "coupon-del"){
            var cid = el.getAttribute("data-id");
            var item = admCouponItems().filter(function(x){ return String(x.id) === String(cid); })[0];
            if (!item) return;
            if (act === "coupon-del"){
              admCoupons = (admCoupons || collGet("coupons", [])).filter(function(x){ return String(x.id) !== String(cid) && String(x.code || "").toUpperCase() !== item.code; });
              lsSet("vb_coll_coupons", admCoupons);
              var delPath = /^[0-9a-f-]{20,}$/i.test(String(cid)) ? "coupons?id=eq." + encodeURIComponent(cid) : "coupons?code=eq." + encodeURIComponent(item.code);
              sbRest("DELETE", delPath).then(function(r){ admLiveToast(!!r.ok, "কুপন ডিলিট হয়েছে", "Coupon deleted"); })
                .catch(function(){ admLiveToast(false, "কুপন ডিলিট হয়েছে", "Coupon deleted"); });
              if (String(admCouponEdit) === String(cid)) admCouponEdit = null;
              renderAdmView(); return;
            }
            item.active = !item.active;
            admCouponSaveLocal(item, item.id);
            var wasActive = item.active;
            if (/^[0-9a-f-]{20,}$/i.test(String(cid))){
              sbRest("PATCH", "coupons?id=eq." + encodeURIComponent(cid), { is_active: item.active })
                .then(function(r){ if (!r.ok) return sbRest("PATCH", "coupons?id=eq." + encodeURIComponent(cid), { active: item.active }); return r; })
                .then(function(r){ admLiveToast(!!(r && r.ok), wasActive ? "কুপন চালু হয়েছে" : "কুপন বন্ধ হয়েছে", wasActive ? "Coupon enabled" : "Coupon disabled"); })
                .catch(function(){ admLiveToast(false, wasActive ? "কুপন চালু হয়েছে" : "কুপন বন্ধ হয়েছে", wasActive ? "Coupon enabled" : "Coupon disabled"); });
            } else {
              admLiveToast(false, wasActive ? "কুপন চালু হয়েছে" : "কুপন বন্ধ হয়েছে", wasActive ? "Coupon enabled" : "Coupon disabled");
            }
            renderAdmView(); return;
          }
          if (act === "coll-save"){
            var cn = el.getAttribute("data-coll"), cfg = COLL_CFG[cn];
            if (!vbValidateCollForm(cn)){
              showToast(L("লাল ঘরগুলো ঠিক করুন — ভুল তথ্য সেভ হয় না।", "Fix the highlighted fields — invalid data is never saved."));
              return;
            }
            var items = collGet(cn, cfg.seed());
            var rec = {};
            cfg.fields.forEach(function(fd){
              var inp = document.getElementById("cf-" + cn + "-" + fd.k);
              if (!inp) return;
              rec[fd.k] = fd.type === "check" ? inp.checked : (fd.type === "number" ? parseFloat(inp.value) || 0 : vbStrip(inp.value));
            });
            if (cn === "categories" && rec.slug) rec.slug = rec.slug.toLowerCase();
            var wasEdit = !!admCollEdit[cn];
            var collBefore = null, savedRec = null;
            if (wasEdit){
              var exi = items.filter(function(x){ return String(x.id) === String(admCollEdit[cn]); })[0];
              if (exi){
                collBefore = vbCloneSafe(exi);
                for (var kk in rec) exi[kk] = rec[kk];
                exi.updated_at = new Date().toISOString();
                if (!exi.created_at) exi.created_at = exi.updated_at;
                savedRec = exi;
              }
              delete admCollEdit[cn];
            } else {
              rec.id = cn.slice(0, 3) + "-" + Date.now().toString(36);
              rec.created_at = new Date().toISOString();
              rec.updated_at = rec.created_at;
              rec.deleted_at = null;
              items.unshift(rec);
              savedRec = rec;
            }
            collSet(cn, items).then(function(live){
              if (["categories", "banners", "testimonials"].indexOf(cn) > -1 && savedRec)
                vbRevision(cn, savedRec.id, wasEdit ? "update" : "create", collBefore, savedRec);
              admLiveToast(live, wasEdit ? "আপডেট হয়েছে" : "যোগ হয়েছে", wasEdit ? "Updated" : "Added");
            });
            renderAdmView(); return;
          }
          if (act === "coll-edit"){ admCollEdit[el.getAttribute("data-coll")] = el.getAttribute("data-id"); renderAdmView(); return; }
          if (act === "coll-cancel"){ delete admCollEdit[el.getAttribute("data-coll")]; renderAdmView(); return; }
          if (act === "coll-del"){
            var cn2 = el.getAttribute("data-coll");
            var delId = el.getAttribute("data-id");
            var allItems = collGet(cn2, COLL_CFG[cn2].seed());
            var delItem = allItems.filter(function(x){ return String(x.id) === String(delId); })[0];
            if (!delItem) return;
            var delBefore = vbCloneSafe(delItem);
            var softTypes = ["categories", "banners", "testimonials"];
            if (admPreview){
              vbDel.previewHidden[cn2 + ":" + delId] = true;
              if (!vbDel.rows) vbDel.rows = vbDemoDeleted();
              var demoCopy = vbCloneSafe(delItem);
              demoCopy.deleted_at = new Date().toISOString();
              vbDel.rows.unshift({ type: cn2, item: demoCopy });
              showToast(L("ডেমো আইটেম Deleted-এ গেছে (প্রিভিউ) — Restore করা যাবে।", "Demo item moved to Deleted (preview) — it can be restored."));
              renderAdmView(); return;
            }
            if (softTypes.indexOf(cn2) > -1){
              delItem.deleted_at = new Date().toISOString();
              delItem.updated_at = delItem.deleted_at;
              if (delItem.active !== undefined) delItem.active = false;
              if (delItem.is_active !== undefined) delItem.is_active = false;
              lsSet("vb_coll_" + cn2, allItems);
              if (vbDel.rows) vbDel.rows.unshift({ type: cn2, item: delItem });
              collDeleteRemote(cn2, delId).then(function(live){
                vbRevision(cn2, delId, "soft_delete", delBefore, delItem);
                showToast(live
                  ? L("Deleted-এ গেছে — Deleted পেজ থেকে Restore করা যাবে ✓", "Moved to Deleted — restorable from the Deleted page ✓")
                  : L("এই ডিভাইসে Deleted-এ গেছে; সার্ভারে এখনো হয়নি।", "Moved to Deleted on this device; not on the server yet."));
              });
            } else {
              var remaining = allItems.filter(function(x){ return String(x.id) !== String(delId); });
              lsSet("vb_coll_" + cn2, remaining);
              collDeleteRemote(cn2, delId).then(function(live){ admLiveToast(live, "ডিলিট হয়েছে", "Deleted"); });
            }
            renderAdmView(); return;
          }
          if (act === "camp-export"){
            var custs = customersDerived();
            var csvCell = function(v){ var t = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
            var csv = "name,phone,email,orders,total_spent\n" + custs.map(function(c){ return [csvCell(c.name), csvCell(c.phone), csvCell(c.email || ""), Number(c.count) || 0, Number(c.spent) || 0].join(","); }).join("\n");
            var b = new Blob([csv], { type: "text/csv" });
            var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "viral-bazar-customers.csv"; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function(){ URL.revokeObjectURL(a.href); }, 3000);
            return;
          }
          if (act === "camp-send"){
            var msg = (document.getElementById("campMsg") || {}).value || "";
            var link = el.getAttribute("data-link") || "";
            if (!/^(https:\/\/wa\.me\/|mailto:)/i.test(link)) return;
            if (link.indexOf("wa.me") > -1) link += (link.indexOf("?") > -1 ? "&" : "?") + "text=" + encodeURIComponent(msg);
            else if (msg) link += "?body=" + encodeURIComponent(msg);
            window.open(link, "_blank", "noopener,noreferrer");
            return;
          }
          if (act === "set-save"){
            if (!vbValidateSettingsForm()){
              showToast(L("লাল ঘরগুলো ঠিক করুন — ভুল তথ্য সেভ হয় না।", "Fix the highlighted fields — invalid data is never saved."));
              return;
            }
            var setBefore = vbCloneSafe(admSettings);
            admSettings = vbCollectSettingsDraft();
            saveAdmSettings().then(function(){
              vbAutoClear("settings");
              vbRevision("settings", "shop_settings", "update", setBefore, admSettings);
            });
            renderAdmView(); return;
          }
          if (act === "adm-add"){
            if (!isSuper()){ showToast(L("শুধু Super Admin অ্যাডমিন যোগ করতে পারেন", "Only the Super Admin can add admins")); return; }
            var em = document.getElementById("naEmail").value.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ showToast(L("সঠিক ইমেইল দিন", "Enter a valid email")); return; }
            if (em === SUPER_EMAIL){ showToast(L("এই ইমেইলটি ইতিমধ্যে Super Admin", "This email is already the Super Admin")); return; }
            var perms = checkedPerms("new");
            sbRpc("invite_admin", { p_email: em, p_permissions: perms }).then(function(r){
              if (r.ok){ showToast(L("অ্যাডমিন যোগ হয়েছে", "Admin added")); loadAdmAdmins(); renderAdmView(); return; }
              sbRpc("invite_admin", { email: em, permissions: perms }).then(function(r2){
                if (r2.ok){ showToast(L("অ্যাডমিন যোগ হয়েছে", "Admin added")); loadAdmAdmins(); renderAdmView(); return; }
                var inv = lsGet("vb_admin_invites", []);
                inv = inv.filter(function(x){ return x.email !== em; });
                inv.unshift({ email: em, permissions: perms, created_at: new Date().toISOString() });
                lsSet("vb_admin_invites", inv); admInvites = inv;
                sbRest("POST", "pending_admin_invites", { email: em, permissions: perms }).catch(function(){});
                showToast(L("আমন্ত্রণ সেভ হয়েছে (এই ডিভাইসে)", "Invite saved (on this device)"));
                renderAdmView();
              });
            });
            return;
          }
          if (act === "adm-save"){
            if (!isSuper()) return;
            var uid = el.getAttribute("data-id");
            var perms2 = checkedPerms("ex-" + uid);
            sbRpc("set_admin_permissions", { p_user_id: uid, p_permissions: perms2 }).then(function(r){
              if (r.ok) return r;
              return sbRpc("set_admin_permissions", { user_id: uid, permissions: perms2 });
            }).then(function(r){
              if (r && r.ok){ admLiveToast(true, "Permission আপডেট হয়েছে", "Permissions updated"); loadAdmAdmins(); return; }
              return sbRest("PATCH", "admin_users?user_id=eq." + encodeURIComponent(uid), { permissions: perms2 })
                .then(function(r2){ admLiveToast(!!r2.ok, "Permission আপডেট হয়েছে", "Permissions updated"); loadAdmAdmins(); });
            }).catch(function(){ admLiveToast(false, "Permission আপডেট হয়েছে", "Permissions updated"); });
            return;
          }
          if (act === "adm-del"){
            if (!isSuper()) return;
            var uid2 = el.getAttribute("data-id");
            sbRpc("remove_admin", { p_user_id: uid2 }).then(function(r){
              if (r.ok) return r;
              return sbRpc("remove_admin", { user_id: uid2 });
            }).then(function(r){
              if (r && r.ok) return r;
              return sbRest("DELETE", "admin_users?user_id=eq." + encodeURIComponent(uid2));
            }).then(function(r){
              admAdmins = admAdmins.filter(function(a){ return String(a.user_id) !== String(uid2); });
              admLiveToast(!!(r && r.ok), "অ্যাডমিন সরানো হয়েছে", "Admin removed"); renderAdmView();
            }).catch(function(){ admLiveToast(false, "অ্যাডমিন সরানো হয়েছে", "Admin removed"); renderAdmView(); });
            return;
          }
          if (act === "inv-save"){
            var ii = parseInt(el.getAttribute("data-i"), 10);
            var ivv = admInvites[ii]; if (!ivv) return;
            ivv.permissions = checkedPerms("inv-" + ii);
            var locals = lsGet("vb_admin_invites", []);
            var li = locals.filter(function(x){ return x.email === ivv.email; })[0];
            if (li) li.permissions = ivv.permissions;
            lsSet("vb_admin_invites", locals);
            if (ivv.id) sbRest("PATCH", "pending_admin_invites?id=eq." + encodeURIComponent(ivv.id), { permissions: ivv.permissions })
              .then(function(r){ admLiveToast(!!r.ok, "Permission আপডেট হয়েছে", "Permissions updated"); })
              .catch(function(){ admLiveToast(false, "Permission আপডেট হয়েছে", "Permissions updated"); });
            else admLiveToast(false, "Permission আপডেট হয়েছে", "Permissions updated");
            renderAdmView(); return;
          }
          if (act === "inv-del"){
            var di2 = parseInt(el.getAttribute("data-i"), 10);
            var dv = admInvites[di2]; if (!dv) return;
            admInvites.splice(di2, 1);
            lsSet("vb_admin_invites", lsGet("vb_admin_invites", []).filter(function(x){ return x.email !== dv.email; }));
            sbRest("DELETE", dv.id ? "pending_admin_invites?id=eq." + encodeURIComponent(dv.id) : "pending_admin_invites?email=eq." + encodeURIComponent(dv.email))
              .then(function(r){ admLiveToast(!!r.ok, "আমন্ত্রণ বাতিল হয়েছে", "Invite cancelled"); })
              .catch(function(){ admLiveToast(false, "আমন্ত্রণ বাতিল হয়েছে", "Invite cancelled"); });
            renderAdmView(); return;
          }
        });
        panel.addEventListener("change", function(e){
          if (e.target.id === "admRrFile" || e.target.id === "admRrUrl"){
            var rrPrev = document.getElementById("admRrPrev");
            var rrPrevImg = document.getElementById("admRrPrevImg");
            var rrPrevName = document.getElementById("admRrPrevName");
            var rrFile = (document.getElementById("admRrFile") || {}).files;
            rrFile = rrFile && rrFile[0];
            var rrUrl = ((document.getElementById("admRrUrl") || {}).value || "").trim();
            if (rrPrev && rrPrevImg){
              if (rrFile && !rrFileProblem(rrFile)){
                rrPrevImg.src = URL.createObjectURL(rrFile);
                if (rrPrevName) rrPrevName.textContent = rrFile.name;
                rrPrev.classList.add("show");
              } else if (!rrFile && rrSafeImgUrl(rrUrl)){
                rrPrevImg.src = rrSafeImgUrl(rrUrl);
                if (rrPrevName) rrPrevName.textContent = rrUrl;
                rrPrev.classList.add("show");
              } else rrPrev.classList.remove("show");
            }
            return;
          }
          if (e.target.id === "pfImgFile"){
            var file = e.target.files && e.target.files[0];
            /* Auto-optimize upload (1200px + 600px WebP to Storage);
               falls back to the inline data URL with a clear note
               in Design Preview / signed out / on upload failure. */
            if (file && typeof vbHandleProductPhotoFile === "function") vbHandleProductPhotoFile(file);
            return;
          }
          if (e.target.id === "tm-photo-file"){
            var tmFile = e.target.files && e.target.files[0];
            if (tmFile && typeof czReadImage === "function"){
              czReadImage(tmFile, function(dataUrl){
                var urlEl = document.getElementById("tm-photo-url");
                if (urlEl) urlEl.value = dataUrl;
                var prev = document.getElementById("tmPhotoPrev");
                var sil = document.getElementById("tmPhotoSil");
                if (prev){ prev.src = dataUrl; prev.style.display = ""; }
                if (sil) sil.style.display = "none";
                vbClearFieldError("tm-photo-url");
              }, 900);
            }
            return;
          }
          if (e.target.id === "tm-photo-url"){
            var pv = document.getElementById("tmPhotoPrev");
            var sl = document.getElementById("tmPhotoSil");
            if (pv){ pv.src = vbSafeUrl(e.target.value.trim()); pv.style.display = e.target.value.trim() ? "" : "none"; }
            if (sl) sl.style.display = e.target.value.trim() ? "none" : "";
            vbClearFieldError("tm-photo-url");
            return;
          }
          if (e.target.id && e.target.id.indexOf("pf") === 0){ paintAdmProdPreview(); vbClearFieldError(e.target.id); vbAutoSchedule("product"); return; }
          if (e.target.id && e.target.id.indexOf("sf-") === 0){ vbClearFieldError(e.target.id); vbAutoSchedule("settings"); return; }
          if (czHandleInput(e)) return;
          if (e.target.id === "admRangeSelect"){ admRange = parseInt(e.target.value, 10) || 30; renderAdmView(); return; }
          var sel = e.target.closest ? e.target.closest("select[data-adm-status]") : null;
          if (sel){ if (admPreview){ showToast(L("এটি ডিজাইন প্রিভিউ — স্ট্যাটাস বদলাতে লগইন করুন।", "Design preview — log in to change status.")); renderAdmView(); return; } if (hasPerm("orders.manage")) adminSetStatus(sel.getAttribute("data-adm-status"), sel.value); else { showToast(L("অর্ডার বদলানোর অনুমতি নেই", "No permission to change orders")); renderAdmView(); } return; }
          if (e.target.id === "admOrdFilter"){ adminFilter = e.target.value; renderAdmView(); }
        });
        var gsTimer = null;
        panel.addEventListener("input", function(e){
          if (e.target.id && e.target.id.indexOf("pf") === 0 && e.target.id !== "pfImgFile"){ paintAdmProdPreview(); vbClearFieldError(e.target.id); vbAutoSchedule("product"); return; }
          if (e.target.id && e.target.id.indexOf("sf-") === 0){ vbClearFieldError(e.target.id); vbAutoSchedule("settings"); return; }
          if (e.target.id && (e.target.id.indexOf("cf-") === 0 || e.target.id.indexOf("cp-") === 0 || e.target.id.indexOf("tm-") === 0)){ vbClearFieldError(e.target.id); return; }
          if (czHandleInput(e)) return;
          if (e.target.id === "admGlobalSearch"){
            clearTimeout(gsTimer);
            gsTimer = setTimeout(function(){
              var q = e.target.value.trim();
              if (q && ["dashboard", "orders", "products", "customers"].indexOf(admView) < 0) admView = "orders";
              renderAdmView();
              var gs = document.getElementById("admGlobalSearch");
              if (gs){ gs.focus(); gs.setSelectionRange(gs.value.length, gs.value.length); }
            }, 350);
          }
        });
        panel.addEventListener("keydown", function(e){
          if (e.target.id === "admGlobalSearch" && e.key === "Enter"){ e.preventDefault(); if (["orders", "products", "customers"].indexOf(admView) < 0) admView = "orders"; renderAdmView(); }
        });
      }

