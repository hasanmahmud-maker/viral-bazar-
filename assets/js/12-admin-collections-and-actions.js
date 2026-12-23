/* ============================================================
   Viral Bazar — 12-admin-collections-and-actions.js
   Admin collection views, coupons, review moderation, team members, admin actions.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- generic collection views (categories, brands, coupons, …) ---------- */
      var COLL_CFG = {
        categories: { seed: function(){ return Object.keys(CATS).map(function(k, i){ return { id: "cat-" + k, name_bn: CATS[k].bn, name_en: CATS[k].en, slug: k, sort: i + 1 }; }); },
          fields: [ { k: "name_bn", bn: "নাম (বাংলা)", en: "Name (Bangla)" }, { k: "name_en", bn: "নাম (English)", en: "Name (English)" }, { k: "slug", bn: "স্লাগ", en: "Slug" } ],
          cols: ["name_bn", "name_en", "slug"] },
        brands: { seed: function(){ return []; },
          fields: [ { k: "name", bn: "ব্র্যান্ডের নাম", en: "Brand name" }, { k: "note", bn: "নোট", en: "Note" } ], cols: ["name", "note"] },
        coupons: { seed: function(){ return []; },
          fields: [ { k: "code", bn: "কুপন কোড", en: "Coupon code" },
            { k: "type", bn: "ছাড়ের ধরন", en: "Discount type", type: "select", options: [["percent", "শতকরা (%)", "Percent (%)"], ["fixed", "নির্দিষ্ট টাকা (৳)", "Fixed amount (৳)"]] },
            { k: "value", bn: "ছাড়ের পরিমাণ", en: "Discount value", type: "number" },
            { k: "min_order", bn: "ন্যূনতম অর্ডার (৳)", en: "Minimum order (৳)", type: "number" },
            { k: "expires_at", bn: "মেয়াদ শেষের তারিখ", en: "Expiry date", type: "date" },
            { k: "usage_limit", bn: "ব্যবহারের সীমা", en: "Usage limit", type: "number" },
            { k: "used_count", bn: "ব্যবহার হয়েছে", en: "Used count", type: "number" },
            { k: "is_active", bn: "সক্রিয়", en: "Active", type: "check" } ],
          cols: ["code", "type", "value", "min_order", "expires_at", "used_count", "is_active"] },
        promotions: { seed: function(){ return []; },
          fields: [ { k: "title", bn: "শিরোনাম", en: "Title" }, { k: "details", bn: "বিস্তারিত", en: "Details" }, { k: "active", bn: "সক্রিয়", en: "Active", type: "check" } ], cols: ["title", "details", "active"] },
        pages: { seed: function(){ return []; },
          fields: [ { k: "title", bn: "পেজের শিরোনাম", en: "Page title" }, { k: "slug", bn: "স্লাগ", en: "Slug" }, { k: "body", bn: "লেখা", en: "Body", type: "area" } ], cols: ["title", "slug"] },
        menus: { seed: function(){ return [ { id: "m1", label: "Home", url: "#", sort: 1 }, { id: "m2", label: "Products", url: "#products", sort: 2 }, { id: "m3", label: "Categories", url: "#categories", sort: 3 }, { id: "m4", label: "Tips", url: "#tips", sort: 4 }, { id: "m5", label: "About", url: "#about", sort: 5 } ]; },
          fields: [ { k: "label", bn: "লেবেল", en: "Label" }, { k: "url", bn: "লিংক", en: "URL" }, { k: "sort", bn: "ক্রম", en: "Sort order", type: "number" } ], cols: ["label", "url", "sort"] },
        banners: { seed: function(){ return []; },
          fields: [ { k: "title", bn: "শিরোনাম", en: "Title" }, { k: "image", bn: "ছবির পথ / URL", en: "Image path / URL" }, { k: "link", bn: "লিংক", en: "Link" }, { k: "active", bn: "সক্রিয়", en: "Active", type: "check" } ], cols: ["title", "image", "active"] },
        blog: { seed: function(){ return []; },
          fields: [ { k: "title", bn: "শিরোনাম (English)", en: "Title (English)" }, { k: "title_bn", bn: "শিরোনাম (বাংলা)", en: "Title (Bangla)" }, { k: "body", bn: "লেখা", en: "Body", type: "area" } ], cols: ["title", "title_bn"] },
        testimonials: { seed: function(){ return []; },
          fields: [ { k: "name", bn: "নাম (English)", en: "Name (English)" }, { k: "name_bn", bn: "নাম (বাংলা)", en: "Name (Bangla)" }, { k: "quote", bn: "মন্তব্য (English)", en: "Quote (English)", type: "area" }, { k: "quote_bn", bn: "মন্তব্য (বাংলা)", en: "Quote (Bangla)", type: "area" } ], cols: ["name", "quote"] }
      };
      function collView(name, titleBn, titleEn){
        var cfg = COLL_CFG[name];
        var items = collGet(name, cfg.seed()).filter(function(it){
          if (it && it.deleted_at) return false;
          if (admPreview && typeof vbDel !== "undefined" && vbDel.previewHidden && vbDel.previewHidden[name + ":" + it.id]) return false;
          return true;
        });
        var editId = admCollEdit[name];
        var ep = editId ? items.filter(function(x){ return String(x.id) === String(editId); })[0] : null;
        var h = admPageHead(L(titleBn, titleEn), bnDigits(items.length) + " " + L("টি আইটেম", "items")) + admLocalNoteHTML(name);
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' + (ep ? L("এডিট করুন", "Edit item") : L("নতুন যোগ করুন", "Add new")) + '</h3>' + (ep ? '<a data-act="coll-cancel" data-coll="' + name + '">' + L("বাতিল", "Cancel") + '</a>' : '') + '</div><div class="adm-form-grid">' +
          cfg.fields.map(function(f){
            var val = ep ? (ep[f.k] != null ? ep[f.k] : "") : "";
            if (f.type === "check") return '<div class="adm-field"><label style="display:flex;gap:.5rem;align-items:center;cursor:pointer"><input type="checkbox" id="cf-' + name + '-' + f.k + '" ' + (val ? "checked" : "") + ' style="width:1.1rem;height:1.1rem;accent-color:#1a1a1a" /> ' + (lang === "bn" ? f.bn : f.en) + '</label></div>';
            if (f.type === "select") return '<div class="adm-field"><label>' + (lang === "bn" ? f.bn : f.en) + '</label><select id="cf-' + name + '-' + f.k + '">' + (f.options || []).map(function(o){ return '<option value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? " selected" : "") + '>' + esc(lang === "bn" ? o[1] : o[2]) + '</option>'; }).join("") + '</select></div>';
            if (f.type === "area") return '<div class="adm-field full"><label>' + (lang === "bn" ? f.bn : f.en) + '</label><textarea id="cf-' + name + '-' + f.k + '" rows="3">' + esc(val) + '</textarea></div>';
            return '<div class="adm-field"><label>' + (lang === "bn" ? f.bn : f.en) + '</label><input id="cf-' + name + '-' + f.k + '" type="' + (f.type || "text") + '" value="' + esc(val) + '" /></div>';
          }).join("") + '</div><button type="button" class="adm-btn" data-act="coll-save" data-coll="' + name + '" style="margin-top:1rem">' + (ep ? L("আপডেট করুন", "Update") : L("যোগ করুন", "Add")) + '</button></div>';
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="adm-table-wrap"><table class="adm-table"><thead><tr>' + cfg.fields.map(function(f){ return '<th>' + (lang === "bn" ? f.bn : f.en) + '</th>'; }).join("") + '<th>' + L("তৈরি / আপডেট", "Created / Updated") + '</th><th>' + L("অ্যাকশন", "Action") + '</th></tr></thead><tbody>' +
          (items.length ? items.map(function(it){
            return '<tr>' + cfg.cols.map(function(c){ var v = it[c]; return '<td>' + (typeof v === "boolean" ? (v ? '<span class="pill Delivered">' + L("হ্যাঁ", "Yes") + '</span>' : '<span class="pill Cancelled">' + L("না", "No") + '</span>') : esc(v != null ? v : "")) + '</td>'; }).join("") +
              '<td><span class="vb-meta">' + (it.created_at ? esc(fmtDate(it.created_at)) : "—") + (it.updated_at ? "<br>" + esc(fmtDate(it.updated_at)) : "") + '</span></td>' +
              '<td style="white-space:nowrap"><button type="button" class="adm-btn ghost sm" data-act="coll-edit" data-coll="' + name + '" data-id="' + esc(it.id) + '">' + L("এডিট", "Edit") + '</button> <button type="button" class="adm-btn red sm" data-act="coll-del" data-coll="' + name + '" data-id="' + esc(it.id) + '">' + L("ডিলিট", "Delete") + '</button></td></tr>';
          }).join("") : '<tr><td colspan="' + (cfg.fields.length + 2) + '"><div class="adm-empty">' + L("এখনো কিছু যোগ করা হয়নি।", "Nothing added yet.") + '</div></td></tr>') + '</tbody></table></div></div>';
        return h;
      }
      function vCategories(){ return collView("categories", "ক্যাটাগরি", "Categories"); }
      function vBrands(){ return collView("brands", "ব্র্যান্ড", "Brands"); }
      /* ---------- Marketing > Coupons (Supabase coupons table) ---------- */
      var admCoupons = null, admCouponEdit = null, admCouponsLoading = false, admCouponsNote = "";
      function admCouponNorm(row){
        if (row && row.discount !== undefined && row.value === undefined && !row.type && !row.discount_type){
          row = Object.assign({}, row, { type: "percent", value: row.discount });
        }
        var c = normCouponRow(row) || {};
        c.id = row && row.id !== undefined ? row.id : c.code;
        c.raw = row;
        return c;
      }
      function admCouponItems(){
        if (admPreview) return [admCouponNorm({ id: "demo-coupon", code: "DEMO10", type: "percent", value: 10,
          min_order: 500, expires_at: null, usage_limit: 100, used_count: 3, is_active: true, demo: true })];
        if (admCoupons) return admCoupons.map(admCouponNorm);
        return collGet("coupons", []).map(admCouponNorm);
      }
      function loadAdmCoupons(){
        if (admPreview || !adminToken || admCouponsLoading) return;
        admCouponsLoading = true;
        sbRest("GET", "coupons?select=*&limit=200").then(function(r){
          admCouponsLoading = false;
          if (r.ok && Array.isArray(r.data)){
            admCoupons = r.data; admCouponsNote = "";
            lsSet("vb_coll_coupons", r.data);
          } else {
            admCouponsNote = L("coupons টেবিলটি সার্ভারে এখনো তৈরি হয়নি — কুপনগুলো আপাতত এই ডিভাইসে সেভ হচ্ছে, টেবিল তৈরি হলেই লাইভ হবে।",
              "The coupons table is not on the server yet — coupons are saved on this device for now and go live once the table exists.");
          }
          if (adminIsOpen() && admView === "coupons") renderAdmView();
        }).catch(function(){
          admCouponsLoading = false;
          admCouponsNote = L("সার্ভার থেকে কুপন আনা যায়নি — এই ডিভাইসে সেভ করা তালিকা দেখানো হচ্ছে।",
            "Could not load coupons from the server — showing the list saved on this device.");
          if (adminIsOpen() && admView === "coupons") renderAdmView();
        });
      }
      function couponPayloadVariants(c){
        return [
          { code: c.code, type: c.type, value: c.value, min_order: c.min_order || 0,
            max_discount: c.max_discount || null, expires_at: c.expires_at || null,
            usage_limit: c.usage_limit || null, is_active: c.active !== false },
          { code: c.code, discount_type: c.type, discount_value: c.value,
            min_order_amount: c.min_order || 0, expiry_date: c.expires_at || null,
            max_uses: c.usage_limit || null, active: c.active !== false },
          { code: c.code, type: c.type, value: c.value, is_active: c.active !== false }
        ];
      }
      function couponServerSave(c, existingId){
        var variants = couponPayloadVariants(c);
        function attempt(i){
          if (i >= variants.length) return Promise.resolve({ ok: false });
          var req = existingId
            ? sbRest("PATCH", "coupons?id=eq." + encodeURIComponent(existingId), variants[i], { "Prefer": "return=representation" })
            : sbRest("POST", "coupons", variants[i], { "Prefer": "return=representation" });
          return req.then(function(r){
            if (r.ok) return r;
            if (r.status === 400) return attempt(i + 1);
            return r;
          }).catch(function(){ return { ok: false, status: 0 }; });
        }
        return attempt(0);
      }
      function vCoupons(){
        var items = admCouponItems();
        var ep = admCouponEdit ? items.filter(function(x){ return String(x.id) === String(admCouponEdit); })[0] : null;
        var h = admPageHead(L("কুপন ও ডিসকাউন্ট", "Coupons & Discounts"),
          L("কাস্টমার কার্ট ও চেকআউটে কোড বসালে ছাড় পাবেন। কোড, ছাড়ের ধরন, ন্যূনতম অর্ডার, মেয়াদ ও ব্যবহারের সীমা এখান থেকে ঠিক করুন।",
            "Customers enter the code in the cart or checkout to get the discount. Set the code, discount type, minimum order, expiry and usage limit here."));
        if (admPreview) h += '<div class="adm-banner"><span class="demo-tag">Demo</span> ' +
          L("নিচের DEMO10 কোডটি শুধু এই ডিজাইন প্রিভিউর নমুনা — এটি লাইভ নয়, কাস্টমাররা ব্যবহার করতে পারবেন না। আসল কুপন বানাতে লগইন করুন।",
            "The DEMO10 code below is a Design Preview sample only — it is not live and customers cannot use it. Log in to create real coupons.") + "</div>";
        else if (admCouponsNote) h += '<div class="adm-banner">' + esc(admCouponsNote) + "</div>";
        function f(id, label, val, type, ph){
          return '<div class="adm-field"><label for="' + id + '">' + label + '</label><input id="' + id +
            '" type="' + (type || "text") + '" value="' + esc(val == null ? "" : val) + '"' +
            (ph ? ' placeholder="' + esc(ph) + '"' : "") + " /></div>";
        }
        var expiryVal = ep && ep.expires_at ? String(ep.expires_at).slice(0, 10) : "";
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' +
          (ep ? L("কুপন এডিট করুন", "Edit coupon") : L("নতুন কুপন তৈরি করুন", "Create a coupon")) + "</h3>" +
          (ep ? '<a data-act="coupon-cancel">' + L("বাতিল", "Cancel") + "</a>" : "") + '</div><div class="adm-form-grid">' +
          f("cp-code", L("কুপন কোড", "Coupon code"), ep ? ep.code : "", "text", "EID10") +
          '<div class="adm-field"><label for="cp-type">' + L("ছাড়ের ধরন", "Discount type") + '</label><select id="cp-type">' +
            '<option value="percent"' + (ep && ep.type === "percent" ? " selected" : "") + ">" + L("শতকরা (%)", "Percent (%)") + "</option>" +
            '<option value="fixed"' + (ep && ep.type === "fixed" ? " selected" : "") + ">" + L("নির্দিষ্ট টাকা (৳)", "Fixed amount (৳)") + "</option>" +
          "</select></div>" +
          f("cp-value", L("ছাড়ের পরিমাণ", "Discount value"), ep ? ep.value : "", "number", "10") +
          f("cp-min", L("ন্যূনতম অর্ডার (৳, ০ = নেই)", "Minimum order (৳, 0 = none)"), ep ? ep.min_order : 0, "number") +
          f("cp-max", L("সর্বোচ্চ ছাড় (৳, খালি = নেই)", "Max discount cap (৳, blank = none)"), ep ? ep.max_discount : "", "number") +
          f("cp-expiry", L("মেয়াদ শেষের তারিখ", "Expiry date"), expiryVal, "date") +
          f("cp-limit", L("ব্যবহারের সীমা (খালি = অসীম)", "Usage limit (blank = unlimited)"), ep ? ep.usage_limit : "", "number") +
          '<div class="adm-field"><label style="display:flex;gap:.5rem;align-items:center;cursor:pointer">' +
            '<input type="checkbox" id="cp-active" ' + (!ep || ep.active ? "checked" : "") +
            ' style="width:1.1rem;height:1.1rem;accent-color:#1a1a1a" /> ' + L("সক্রিয় (কাস্টমার ব্যবহার করতে পারবেন)", "Active (customers can use it)") + "</label></div>" +
          '</div><button type="button" class="adm-btn" data-act="coupon-save" style="margin-top:1rem">' +
          (ep ? L("কুপন আপডেট করুন", "Update coupon") : L("কুপন তৈরি করুন", "Create coupon")) + "</button></div>";
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="adm-table-wrap"><table class="adm-table"><thead><tr>' +
          "<th>" + L("কোড", "Code") + "</th><th>" + L("ছাড়", "Discount") + "</th><th>" + L("ন্যূনতম অর্ডার", "Min order") +
          "</th><th>" + L("মেয়াদ", "Expiry") + "</th><th>" + L("ব্যবহার", "Used") + "</th><th>" + L("অবস্থা", "Status") +
          "</th><th>" + L("অ্যাকশন", "Action") + "</th></tr></thead><tbody>" +
          (items.length ? items.map(function(it){
            var expired = it.expires_at && new Date(it.expires_at).getTime() < Date.now();
            var status = !it.active ? '<span class="pill Cancelled">' + L("বন্ধ", "Disabled") + "</span>"
              : expired ? '<span class="pill Cancelled">' + L("মেয়াদ শেষ", "Expired") + "</span>"
              : '<span class="pill Delivered">' + L("সক্রিয়", "Active") + "</span>";
            return "<tr><td><strong>" + esc(it.code) + "</strong>" +
              (admPreview ? ' <span class="demo-tag">Demo</span>' : "") + "</td>" +
              "<td>" + (it.type === "percent" ? bnDigits(it.value) + "%" : taka(it.value)) +
                (it.max_discount ? " (" + L("সর্বোচ্চ ", "max ") + taka(it.max_discount) + ")" : "") + "</td>" +
              "<td>" + (it.min_order ? taka(it.min_order) : "—") + "</td>" +
              "<td>" + (it.expires_at ? fmtDate(it.expires_at) : L("নেই", "None")) + "</td>" +
              "<td>" + bnDigits(it.used_count || 0) + (it.usage_limit ? " / " + bnDigits(it.usage_limit) : "") + "</td>" +
              "<td>" + status + "</td>" +
              '<td style="white-space:nowrap"><button type="button" class="adm-btn ghost sm" data-act="coupon-edit" data-id="' + esc(it.id) + '">' + L("এডিট", "Edit") + "</button> " +
              '<button type="button" class="adm-btn ghost sm" data-act="coupon-toggle" data-id="' + esc(it.id) + '">' + (it.active ? L("বন্ধ করুন", "Disable") : L("চালু করুন", "Enable")) + "</button> " +
              '<button type="button" class="adm-btn red sm" data-act="coupon-del" data-id="' + esc(it.id) + '">' + L("ডিলিট", "Delete") + "</button></td></tr>";
          }).join("") : '<tr><td colspan="7"><div class="adm-empty">' +
            L("এখনো কোনো কুপন নেই। উপরের ফর্ম দিয়ে প্রথম কুপনটি তৈরি করুন — তৈরি না করা পর্যন্ত কোনো কোড কাজ করবে না।",
              "No coupons yet. Create the first one with the form above — until then, no code will work for customers.") +
            "</div></td></tr>") +
          "</tbody></table></div></div>";
        return h;
      }
      function admCouponSaveLocal(c, existingId){
        var items = (admCoupons || collGet("coupons", [])).slice();
        var rec = { id: existingId || ("cou-" + Date.now().toString(36)), code: c.code, type: c.type,
          value: c.value, min_order: c.min_order, max_discount: c.max_discount,
          expires_at: c.expires_at, usage_limit: c.usage_limit, used_count: c.used_count || 0,
          is_active: c.active !== false, active: c.active !== false };
        var idx = -1;
        items.forEach(function(x, i){ if (String(x.id) === String(rec.id) || String(x.code || "").toUpperCase() === c.code) idx = i; });
        if (idx > -1){ rec.used_count = admCouponNorm(items[idx]).used_count || 0; items[idx] = rec; }
        else items.unshift(rec);
        admCoupons = items;
        lsSet("vb_coll_coupons", items);
        return rec;
      }
      function vPromotions(){ return collView("promotions", "প্রমোশন", "Promotions"); }
      function vPages(){ return collView("pages", "পেজ", "Pages"); }
      function vMenus(){ return collView("menus", "মেনু", "Menus"); }
      function vBanners(){ return collView("banners", "স্লাইডার ও ব্যানার", "Sliders & Banners"); }
      function vBlog(){ return collView("blog", "ব্লগ / টিপস", "Blog"); }
      function vTestimonials(){ return collView("testimonials", "টেস্টিমোনিয়াল", "Testimonials"); }
      /* ---------- Customer reviews moderation (admin) ----------
         Customers submit name + note + star rating only (pending,
         no photo). Approve -> visible at the very bottom of the
         homepage; Reject -> hidden. Review PHOTOS can be added
         only here, by an admin (upload or image URL, with optional
         customer name / stars / note) and go in already approved.
         Writes use the admin JWT (content.manage); Design Preview
         never writes. */
      var admRR = { rows: null, loading: false, error: "", filter: "pending", busyId: null,
                    addBusy: false, addMsg: null };
      function loadAdmReviewShots(force){
        if (admPreview || !adminToken || admRR.loading) return;
        if (admRR.rows !== null && !force) return;
        admRR.loading = true;
        sbRest("GET", "review_screenshots?select=*&order=created_at.desc&limit=200").then(function(r){
          admRR.loading = false;
          if (r.ok && Array.isArray(r.data)){ admRR.rows = r.data; admRR.error = ""; }
          else {
            admRR.rows = admRR.rows || [];
            admRR.error = L("সার্ভার থেকে রিভিউ আনা যায়নি (HTTP " + (r.status || "?") + ") — আবার চেষ্টা করুন।",
                            "Could not load reviews from the server (HTTP " + (r.status || "?") + ") — please try again.");
          }
          if (adminIsOpen() && admView === "testimonials") renderAdmView();
        }).catch(function(){
          admRR.loading = false;
          admRR.rows = admRR.rows || [];
          admRR.error = L("সার্ভারে পৌঁছানো যায়নি — ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।",
                          "Could not reach the server — check your connection and try again.");
          if (adminIsOpen() && admView === "testimonials") renderAdmView();
        });
      }
      function admRRStatusPill(st){
        if (st === "approved") return '<span class="pill Delivered">' + L("অনুমোদিত", "Approved") + '</span>';
        if (st === "rejected") return '<span class="pill Cancelled">' + L("বাতিল", "Rejected") + '</span>';
        return '<span class="pill">' + L("অনুমোদনের অপেক্ষায়", "Pending approval") + '</span>';
      }
      function admRRAddHTML(){
        var msg = admRR.addMsg;
        var ratingOpts = '<option value="">' + L("রেটিং নেই", "No rating") + '</option>' +
          [1, 2, 3, 4, 5].map(function(n){
            return '<option value="' + n + '">' + esc(bnDigits(n)) + " / " + esc(bnDigits(5)) +
              " " + L("স্টার", n === 1 ? "star" : "stars") + '</option>';
          }).join("");
        return '<div class="adm-card adm-rr-add"><div class="ch"><h3>' +
          L("রিভিউ ছবি যোগ করুন (শুধু Admin)", "Add review photo (Admin only)") + '</h3></div>' +
          '<p class="adm-rr-add-sub">' +
          L("ক্রেতারা ছবি দিতে পারেন না — রিভিউয়ের ছবি শুধু Admin Panel থেকে Admin-রাই যোগ করতে পারবেন। ছবি আপলোড করুন অথবা ছবির লিংক দিন; চাইলে ক্রেতার নাম, স্টার রেটিং ও নোটও বসান। যোগ করলেই অনুমোদিত হয়ে ওয়েবসাইটের নিচে রিভিউ সেকশনে দেখাবে।",
            "Customers cannot add photos — review photos can be added only by admins, from this admin panel. Upload an image or paste an image URL, with an optional customer name, star rating and note. It is approved immediately and shows in the review section at the bottom of the website.") + '</p>' +
          '<div class="adm-rr-add-grid">' +
            '<div class="adm-field"><label for="admRrFile">' + L("ছবি আপলোড করুন", "Upload image") + '</label>' +
              '<input type="file" id="admRrFile" accept="image/png,image/jpeg,image/webp,image/gif" />' +
              '<small>' + L("PNG, JPG বা WebP, সর্বোচ্চ ৮ MB।", "PNG, JPG or WebP, up to 8 MB.") + '</small></div>' +
            '<div class="adm-field"><label for="admRrUrl">' + L("অথবা ছবির লিংক (URL)", "Or image URL") + '</label>' +
              '<input type="url" id="admRrUrl" placeholder="https://…" autocomplete="off" />' +
              '<small>' + L("আপলোড আর লিংক দুটোই দিলে আপলোড করা ছবিটাই যাবে।", "If both are given, the uploaded image is used.") + '</small></div>' +
            '<div class="adm-field"><label for="admRrName">' + L("ক্রেতার নাম (ঐচ্ছিক)", "Customer name (optional)") + '</label>' +
              '<input type="text" id="admRrName" maxlength="80" placeholder="' + esc(L("ক্রেতার নাম", "Customer name")) + '" /></div>' +
            '<div class="adm-field"><label for="admRrRating">' + L("স্টার রেটিং (ঐচ্ছিক)", "Star rating (optional)") + '</label>' +
              '<select id="admRrRating">' + ratingOpts + '</select></div>' +
            '<div class="adm-field full"><label for="admRrNote">' + L("নোট / অভিজ্ঞতা (ঐচ্ছিক)", "Note / experience (optional)") + '</label>' +
              '<textarea id="admRrNote" maxlength="500" rows="3" placeholder="' + esc(L("ক্রেতা যা বলেছেন…", "What the customer said…")) + '"></textarea></div>' +
          '</div>' +
          '<div class="adm-rr-add-prev" id="admRrPrev"><img id="admRrPrevImg" alt="" /><span id="admRrPrevName"></span></div>' +
          (msg ? '<p class="adm-rr-add-msg show ' + msg.kind + '" id="admRrAddMsg" role="status">' + esc(msg.text) + '</p>'
               : '<p class="adm-rr-add-msg" id="admRrAddMsg" role="status"></p>') +
          '<div style="margin-top:14px"><button type="button" class="adm-btn" data-act="rr-add-photo" id="admRrAddBtn"' +
            (admRR.addBusy ? " disabled" : "") + '>' +
            (admRR.addBusy ? L("যোগ হচ্ছে…", "Adding…") : L("ছবিসহ রিভিউ যোগ করুন", "Add review with photo")) +
          '</button></div></div>';
      }
      function admRRAddSetMsg(kind, bn, en){
        admRR.addMsg = { kind: kind, text: L(bn, en) };
        var el = document.getElementById("admRrAddMsg");
        if (el){ el.className = "adm-rr-add-msg show " + kind; el.textContent = admRR.addMsg.text; }
      }
      function admRRAddPhoto(){
        if (admPreview){ showToast(L("ডিজাইন প্রিভিউ — লগইন করে রিভিউ ছবি যোগ করুন।", "Design Preview — log in to add a review photo.")); return; }
        if (!adminToken){ showToast(L("আগে অ্যাডমিন হিসেবে লগইন করুন।", "Log in as an admin first.")); return; }
        if (admRR.addBusy) return;
        var fileInp = document.getElementById("admRrFile");
        var file = fileInp && fileInp.files && fileInp.files[0];
        var urlInp = document.getElementById("admRrUrl");
        var urlVal = urlInp ? urlInp.value.trim() : "";
        if (!file && !urlVal){
          admRRAddSetMsg("err", "ছবি আপলোড করুন অথবা ছবির লিংক (URL) দিন — যেকোনো একটা লাগবে।",
                                "Please upload an image or paste an image URL — one of them is needed.");
          if (fileInp) fileInp.focus();
          return;
        }
        var problem = rrFileProblem(file);
        if (problem){ admRRAddSetMsg("err", problem[0], problem[1]); if (fileInp) fileInp.focus(); return; }
        var imageUrl = file ? "" : rrSafeImgUrl(urlVal);
        if (!file && !imageUrl){
          admRRAddSetMsg("err", "ছবির লিংকটি ঠিক নয় — https:// দিয়ে শুরু হওয়া আসল ছবির লিংক দিন, অথবা ছবি আপলোড করুন।",
                                "That image URL does not look right — paste a real image link starting with https://, or upload the image.");
          if (urlInp) urlInp.focus();
          return;
        }
        var name = ((document.getElementById("admRrName") || {}).value || "").trim().slice(0, 80);
        var note = ((document.getElementById("admRrNote") || {}).value || "").trim().slice(0, 500);
        var rating = Number((document.getElementById("admRrRating") || {}).value || 0);
        rating = rating >= 1 && rating <= 5 ? Math.round(rating) : null;
        admRR.addBusy = true;
        var btn = document.getElementById("admRrAddBtn");
        if (btn){ btn.disabled = true; btn.textContent = L("যোগ হচ্ছে…", "Adding…"); }
        var path = file ? "reviews/admin-" + Date.now().toString(36) + "-" +
          Math.random().toString(36).slice(2, 10) + "." + rrExtFor(file) : "";
        var upload = Promise.resolve({ ok: true });
        if (file){
          imageUrl = sbBase() + "/storage/v1/object/public/review-screenshots/" + path;
          var upHeaders = sbHeaders(false);
          upHeaders["Content-Type"] = file.type || "application/octet-stream";
          upHeaders["x-upsert"] = "false";
          upload = sbFetchCore(sbBase() + "/storage/v1/object/review-screenshots/" + path,
            { method: "POST", headers: upHeaders, body: file }).then(sbParse).catch(function(){
              var h2 = { "Authorization": "Bearer " + adminToken,
                         "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" };
              return sbFetchCore(sbWithKey(sbBase() + "/storage/v1/object/review-screenshots/" + path),
                { method: "POST", headers: h2, body: file }).then(sbParse);
            });
        }
        upload.then(function(up){
            if (!up || !up.ok) throw new Error("storage " + (up ? up.status : 0));
            var row = { customer_name: name || null, source: "other", image_url: imageUrl,
                        rating: rating, note: note || null, status: "approved" };
            return sbRest("POST", "review_screenshots", row, { "Prefer": "return=representation" });
          }).then(function(ins){
            admRR.addBusy = false;
            if (!ins || !ins.ok){
              admRRAddSetMsg("err",
                "রিভিউ ছবি যোগ হয়নি (HTTP " + (ins ? ins.status : "?") + ") — content permission আছে কিনা যাচাই করে আবার চেষ্টা করুন।",
                "The review photo was not added (HTTP " + (ins ? ins.status : "?") + ") — check that you have the content permission and try again.");
              renderAdmView();
              return;
            }
            var saved = Array.isArray(ins.data) && ins.data[0] ? ins.data[0] : null;
            if (saved){
              if (!Array.isArray(admRR.rows)) admRR.rows = [];
              admRR.rows.unshift(saved);
            } else loadAdmReviewShots(true);
            admRR.filter = "approved";
            admRRAddSetMsg("ok", "রিভিউ ছবি যোগ হয়েছে ✓ — এখন ওয়েবসাইটের নিচে রিভিউ সেকশনে দেখাচ্ছে।",
                                 "Review photo added ✓ — it now shows in the review section at the bottom of the website.");
            showToast(L("রিভিউ ছবি যোগ হয়েছে ✓", "Review photo added ✓"));
            rrFetchApproved();
            renderAdmView();
          }).catch(function(){
            admRR.addBusy = false;
            admRRAddSetMsg("err", "সার্ভারে পৌঁছানো যায়নি — ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।",
                                  "Could not reach the server — check your connection and try again.");
            renderAdmView();
          });
      }
      function vReviewScreenshots(){
        var h = admPageHead(L("কাস্টমার রিভিউ", "Customer Reviews"),
          L("ক্রেতারা নাম, নোট ও স্টার রেটিং পাঠান — যাচাই করে অনুমোদন দিন। রিভিউয়ের ছবি শুধু এখান থেকে Admin-রাই যোগ করতে পারবেন। অনুমোদিত রিভিউ ওয়েবসাইটের একদম নিচে, ফুটারের উপরে দেখাবে।",
            "Customers submit their name, a note and a star rating — review and approve them here. Review photos can be added only by admins, from this panel. Approved reviews appear at the very bottom of the website, above the footer."));
        if (admPreview){
          return h + admRRAddHTML() + '<div class="adm-card" style="margin-top:1rem"><div class="adm-empty">' +
            L("এটি ডিজাইন প্রিভিউ — আসল রিভিউ দেখতে, অনুমোদন দিতে ও ছবি যোগ করতে লগইন করুন। প্রিভিউতে কোনো নকল রিভিউ দেখানো হয় না।",
              "This is the Design Preview — log in to see and approve real reviews and to add review photos. No fake reviews are shown in preview.") + '</div></div>';
        }
        if (!adminToken){
          return h + '<div class="adm-card" style="margin-top:1rem"><div class="adm-empty">' +
            L("রিভিউ মডারেশনের জন্য অ্যাডমিন হিসেবে লগইন করুন।", "Log in as an admin to moderate reviews.") + '</div></div>';
        }
        if (admRR.rows === null){
          if (!admRR.loading) loadAdmReviewShots(false);
          return h + admRRAddHTML() + '<div class="adm-card" style="margin-top:1rem"><div class="adm-empty">' +
            L("রিভিউ লোড হচ্ছে…", "Loading reviews…") + '</div></div>';
        }
        if (admRR.error) h += '<div class="adm-banner" style="margin-top:1rem">' + esc(admRR.error) + '</div>';
        h += admRRAddHTML();
        var rows = admRR.rows || [];
        var counts = { pending: 0, approved: 0, rejected: 0 };
        rows.forEach(function(r){ if (counts[r.status] !== undefined) counts[r.status]++; else counts.pending++; });
        var tabs = [["pending", "অপেক্ষমাণ", "Pending"], ["approved", "অনুমোদিত", "Approved"],
                    ["rejected", "বাতিল", "Rejected"], ["all", "সব", "All"]];
        h += '<div class="adm-rr-tabs">' + tabs.map(function(t){
          var n = t[0] === "all" ? rows.length : counts[t[0]];
          return '<button type="button" class="adm-btn ' + (admRR.filter === t[0] ? "" : "ghost ") + 'sm" data-act="rr-filter" data-f="' + t[0] + '">' +
            L(t[1], t[2]) + ' (' + bnDigits(n) + ')</button>';
        }).join("") +
          '<button type="button" class="adm-btn ghost sm" data-act="rr-refresh" style="margin-left:auto">' +
          L("রিফ্রেশ", "Refresh") + '</button></div>';
        var shown = rows.filter(function(r){
          return admRR.filter === "all" || (r.status || "pending") === admRR.filter;
        });
        if (!shown.length){
          h += '<div class="adm-card"><div class="adm-empty">' +
            (admRR.filter === "pending"
              ? L("অনুমোদনের অপেক্ষায় কোনো রিভিউ নেই। ক্রেতা রিভিউ জমা দিলেই এখানে আসবে।",
                  "No reviews are waiting for approval. New customer reviews will appear here.")
              : L("এই তালিকায় কোনো রিভিউ নেই।", "No reviews in this list.")) + '</div></div>';
          return h;
        }
        h += '<div class="adm-rr-grid">' + shown.map(function(r){
          var src = ["whatsapp", "messenger"].indexOf(r.source) > -1 ? r.source : "other";
          var st = r.status || "pending";
          var busy = String(admRR.busyId) === String(r.id);
          var safeUrl = rrSafeImgUrl(r.image_url);
          var hasImg = !!String(r.image_url || "").trim();
          var rating = rrRatingVal(r);
          var note = String(r.note || "").trim();
          return '<article class="adm-rr-card">' +
            (safeUrl
              ? '<a href="' + esc(vbSafeUrl(safeUrl)) + '" target="_blank" rel="noopener">' +
                '<img src="' + esc(vbSafeUrl(safeUrl)) + '" alt="' + esc(L("ক্রেতার রিভিউ ছবি", "Customer review photo")) + '" loading="lazy" /></a>'
              : hasImg
                ? '<div class="adm-empty">' + L("ছবির লিংকটি নিরাপদ নয় — দেখানো হয়নি। বাতিল করে দিন।",
                                              "Unsafe image link — not shown. Please reject this review.") + '</div>'
                : '<div class="adm-rr-noimg">' + L("ছবি নেই — নাম/নোট/স্টার রিভিউ", "No photo — name/note/star review") + '</div>') +
            '<div class="adm-rr-meta">' +
            (rating ? '<span>' + rrStarsHTML(rating) + ' <strong>' + esc(bnDigits(rating)) + ' / ' + esc(bnDigits(5)) + '</strong></span>' : '') +
            (note ? '<p class="adm-rr-note">' + esc(note) + '</p>' : '') +
            '<span><strong>' + esc(String(r.customer_name || "").trim() || L("নাম দেওয়া হয়নি", "No name given")) + '</strong><br>' +
            esc(rrSourceLabel(src)) + (r.created_at ? ' · ' + esc(fmtDate(r.created_at)) : '') + '</span>' +
            '<span>' + admRRStatusPill(st) + '</span>' +
            '<span class="adm-rr-btns">' +
            '<button type="button" class="adm-btn sm" data-act="rr-approve" data-id="' + esc(r.id) + '"' +
              (st === "approved" || busy || (hasImg && !safeUrl) ? " disabled" : "") + '>' + L("অনুমোদন দিন", "Approve") + '</button>' +
            '<button type="button" class="adm-btn red sm" data-act="rr-reject" data-id="' + esc(r.id) + '"' +
              (st === "rejected" || busy ? " disabled" : "") + '>' + L("বাতিল করুন", "Reject") + '</button>' +
            '</span></div></article>';
        }).join("") + '</div>';
        return h;
      }
      function admRRSetStatus(id, status){
        if (admPreview){ showToast(L("ডিজাইন প্রিভিউ — লগইন করে অনুমোদন দিন।", "Design Preview — log in to approve.")); return; }
        if (!adminToken){ showToast(L("আগে অ্যাডমিন হিসেবে লগইন করুন।", "Log in as an admin first.")); return; }
        if (admRR.busyId !== null) return;
        admRR.busyId = id;
        renderAdmView();
        sbRest("PATCH", "review_screenshots?id=eq." + encodeURIComponent(id), { status: status },
          { "Prefer": "return=representation" }).then(function(r){
            admRR.busyId = null;
            if (r.ok){
              (admRR.rows || []).forEach(function(x){ if (String(x.id) === String(id)) x.status = status; });
              showToast(status === "approved"
                ? L("রিভিউ অনুমোদিত হয়েছে — এখন ওয়েবসাইটের নিচে দেখাবে ✓", "Review approved — it now shows at the bottom of the website ✓")
                : L("রিভিউ বাতিল করা হয়েছে", "Review rejected"));
              rrFetchApproved();
            } else {
              showToast(L("সেভ হয়নি (HTTP " + (r.status || "?") + ") — content permission আছে কিনা যাচাই করুন।",
                          "Not saved (HTTP " + (r.status || "?") + ") — check that you have the content permission."));
            }
            renderAdmView();
          }).catch(function(){
            admRR.busyId = null;
            showToast(L("সার্ভারে পৌঁছানো যায়নি — আবার চেষ্টা করুন।", "Could not reach the server — please try again."));
            renderAdmView();
          });
      }
      function rrHandleClick(act, el){
        if (act === "rr-add-photo"){ admRRAddPhoto(); return true; }
        if (act === "rr-filter"){ admRR.filter = el.getAttribute("data-f") || "pending"; renderAdmView(); return true; }
        if (act === "rr-refresh"){ loadAdmReviewShots(true); return true; }
        if (act === "rr-approve"){ admRRSetStatus(el.getAttribute("data-id"), "approved"); return true; }
        if (act === "rr-reject"){ admRRSetStatus(el.getAttribute("data-id"), "rejected"); return true; }
        return false;
      }



      /* ---------- Team Members (admin) ----------
         Cards live in Supabase public.team_members. Public read shows
         active rows above the footer; with no rows the homepage shows
         3 blank placeholder cards. Saves use the admin JWT and show
         the real server error when a write fails. Design Preview
         uses 3 blank demo cards and never writes. */
      var admTeam = null, admTeamEdit = null, admTeamErr = "", admTeamLoading = false, admTeamSaving = false;
      function teamBlank(id, sort){
        return { id: id || null, name: "", name_bn: "", role: "", role_bn: "",
          designation: "", designation_bn: "", photo_url: "", bio: "", bio_bn: "",
          facebook_url: "", whatsapp: "", email: "", sort_order: sort || 1,
          is_active: true, deleted_at: null };
      }
      function teamDemoSeed(){ return [teamBlank("demo-team-1", 1), teamBlank("demo-team-2", 2), teamBlank("demo-team-3", 3)]; }
      function teamNorm(m){
        if (!m) return teamBlank(null, 1);
        return {
          id: m.id != null ? m.id : null,
          name: m.name || m.name_en || "", name_bn: m.name_bn || "",
          role: m.role || m.role_en || "", role_bn: m.role_bn || "",
          designation: m.designation || m.designation_en || m.desig_en || "",
          designation_bn: m.designation_bn || m.desig_bn || "",
          photo_url: m.photo_url || m.photo || "",
          bio: m.bio || m.bio_en || "", bio_bn: m.bio_bn || "",
          facebook_url: m.facebook_url || m.facebook || "",
          whatsapp: m.whatsapp || "", email: m.email || "",
          sort_order: m.sort_order != null ? Number(m.sort_order) || 0 : 1,
          is_active: m.is_active !== false, deleted_at: m.deleted_at || null,
          created_at: m.created_at || null, updated_at: m.updated_at || null
        };
      }
      function teamDisplayName(m){
        var n = teamNorm(m);
        return (lang === "bn" ? (n.name_bn || n.name) : (n.name || n.name_bn)) || "";
      }
      function teamSortList(list){
        return (list || []).slice().sort(function(a, b){
          return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
        });
      }
      function loadAdmTeam(force){
        if (admPreview){ if (!admTeam) admTeam = teamDemoSeed(); return; }
        if (!adminToken || admTeamLoading) return;
        if (admTeam && !force) return;
        admTeamLoading = true;
        sbRest("GET", "team_members?select=*&order=sort_order.asc,created_at.asc&limit=500")
        .then(function(r){
          admTeamLoading = false;
          if (r.ok && Array.isArray(r.data)){
            admTeam = r.data.filter(function(x){ return !x.deleted_at; }).map(teamNorm);
            admTeamErr = "";
          } else {
            admTeam = admTeam || [];
            admTeamErr = L("টিম মেম্বার লোড হয়নি: ", "Team members could not be loaded: ") + sbErrText(r);
          }
          if (adminIsOpen() && (admView === "team" || admView === "theme")) renderAdmView();
        }).catch(function(err){
          admTeamLoading = false;
          admTeam = admTeam || [];
          admTeamErr = L("টিম মেম্বার লোড হয়নি: ", "Team members could not be loaded: ") + String((err && err.message) || err);
          if (adminIsOpen() && (admView === "team" || admView === "theme")) renderAdmView();
        });
      }
      function teamFindForEdit(id){
        if (!id || id === "new") return teamBlank(null, (admTeam ? admTeam.length : 0) + 1);
        var m = (admTeam || []).filter(function(x){ return String(x.id) === String(id); })[0];
        if (m) return teamNorm(m);
        var t = (TEAM || []).filter(function(x){ return String(x.id) === String(id); })[0];
        if (t) return teamNorm(t);
        return teamBlank(null, 1);
      }
      function teamField(id, label, val, opts){
        opts = opts || {};
        if (opts.area)
          return '<div class="adm-field full"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="3">' + esc(val || "") + '</textarea></div>';
        return '<div class="adm-field' + (opts.full ? " full" : "") + '"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (opts.type || "text") + '" value="' + esc(val == null ? "" : val) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "") + ' /></div>';
      }
      function teamFormHTML(m){
        m = teamNorm(m);
        var h = '<div class="team-form">';
        if (admTeamErr) h += '<p class="adm-err team-form-err" role="alert">' + esc(admTeamErr) + '</p>';
        if (admPreview) h += '<div class="adm-banner preview" style="margin-bottom:.9rem"><span><span class="pv-tag">PREVIEW</span> ' +
          L("ডিজাইন প্রিভিউ — ডেমো কার্ড। এখানে এডিট করে দেখতে পারবেন, কিন্তু কিছুই সেভ হবে না। আসল তথ্য বসাতে লগইন করুন।",
            "Design Preview — demo cards. You can try editing here, but nothing is saved. Log in to add real details.") + '</span></div>';
        h += '<div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin-bottom:.9rem">' +
          '<span class="team-silhouette" id="tmPhotoSil"' + (m.photo_url ? ' style="display:none"' : "") + '>' + TEAM_ICONS.person + '</span>' +
          '<img class="tm-photo-prev" id="tmPhotoPrev" src="' + esc(vbSafeUrl(m.photo_url)) + '" alt="' + esc(L("টিম মেম্বারের ছবি", "Team member photo")) + '"' + (m.photo_url ? "" : ' style="display:none"') + ' />' +
          '<div class="adm-field" style="flex:1;min-width:14rem;margin:0"><label for="tm-photo-file">' + L("ছবি আপলোড", "Upload photo") + '</label>' +
          '<input type="file" id="tm-photo-file" class="cz-file" accept="image/*" /></div></div>';
        h += '<div class="adm-form-grid">' +
          teamField("tm-photo-url", L("অথবা ছবির URL / পথ", "Or photo URL / path"), m.photo_url, { full: true, ph: "https://…" }) +
          teamField("tm-name-bn", L("নাম (বাংলা)", "Name (Bangla)"), m.name_bn, { ph: L("যেমন: মোঃ হাসান মাহমুদ", "e.g. MD Hasan Mahmud") }) +
          teamField("tm-name-en", L("নাম (English)", "Name (English)"), m.name, { ph: "e.g. MD Hasan Mahmud" }) +
          teamField("tm-role-bn", L("রোল (বাংলা)", "Role (Bangla)"), m.role_bn, { ph: L("যেমন: প্রতিষ্ঠাতা", "e.g. Founder") }) +
          teamField("tm-role-en", L("রোল (English)", "Role (English)"), m.role, { ph: "e.g. Founder" }) +
          teamField("tm-desig-bn", L("পদবি (বাংলা)", "Designation (Bangla)"), m.designation_bn, { ph: L("যেমন: প্রধান নির্বাহী (CEO)", "e.g. Chief Executive (CEO)") }) +
          teamField("tm-desig-en", L("পদবি (English)", "Designation (English)"), m.designation, { ph: "e.g. Chief Executive (CEO)" }) +
          teamField("tm-bio-bn", L("সংক্ষিপ্ত বিবরণ (বাংলা)", "Short bio (Bangla)"), m.bio_bn, { area: true }) +
          teamField("tm-bio-en", L("সংক্ষিপ্ত বিবরণ (English)", "Short bio (English)"), m.bio, { area: true }) +
          teamField("tm-facebook", L("Facebook লিংক", "Facebook link"), m.facebook_url, { ph: "https://www.facebook.com/…" }) +
          teamField("tm-whatsapp", L("WhatsApp নম্বর", "WhatsApp number"), m.whatsapp, { ph: "01XXXXXXXXX" }) +
          teamField("tm-email", L("ইমেইল (ঐচ্ছিক)", "Email (optional)"), m.email, { type: "email", ph: "name@example.com" }) +
          teamField("tm-sort", L("ক্রম (ছোট সংখ্যা আগে দেখাবে)", "Sort order (smaller shows first)"), m.sort_order, { type: "number" }) +
          '</div>' +
          '<label class="cz-check" style="margin-top:.8rem"><input type="checkbox" id="tm-active" ' + (m.is_active ? "checked" : "") + ' /> ' +
          L("ওয়েবসাইটে দেখান (Active)", "Show on website (Active)") + '</label>' +
          '<div style="display:flex;gap:.55rem;flex-wrap:wrap;margin-top:1rem">' +
          '<button type="button" class="adm-btn" data-act="team-save"' + (admTeamSaving ? " disabled" : "") + '>' +
          (admTeamSaving ? L("সেভ হচ্ছে…", "Saving…") : L("কার্ড সেভ করুন", "Save card")) + '</button>' +
          '<button type="button" class="adm-btn ghost" data-act="team-cancel">' + L("বাতিল", "Cancel") + '</button></div></div>';
        return h;
      }
      function vTeam(){
        if (admPreview && !admTeam) admTeam = teamDemoSeed();
        if (!admPreview && admTeam === null) loadAdmTeam(false);
        var list = teamSortList(admTeam || []);
        var h = admPageHead(L("টিম মেম্বার", "Team Members"),
          L("হোমপেজের ফুটারের ঠিক উপরে “আমাদের টিম” সেকশনে প্রতিটি মেম্বারের আলাদা কার্ড দেখায় — ছবি, নাম, রোল, পদবি, বিবরণ, Facebook ও WhatsApp লিংকসহ। যত খুশি কার্ড যোগ করা যাবে। কোনো কার্ড না থাকলে হোমপেজে ৩টি খালি কার্ড দেখায়।",
            "Each member gets their own card in the “Our Team” section directly above the homepage footer — photo, name, role, designation, bio, Facebook and WhatsApp links. Add as many cards as you like. With no cards saved, the homepage shows 3 blank placeholder cards."));
        h += '<div style="display:flex;gap:.55rem;flex-wrap:wrap;margin-top:1rem">' +
          '<button type="button" class="adm-btn" data-act="team-add">' + L("+ টিম মেম্বার কার্ড যোগ করুন", "+ Add team member card") + '</button>' +
          '<button type="button" class="adm-btn ghost" data-act="team-refresh">' + L("↻ রিফ্রেশ", "↻ Refresh") + '</button></div>';
        if (admTeamErr && admTeamEdit === null)
          h += '<div class="adm-banner" style="margin-top:.9rem">' + esc(admTeamErr) + '</div>';
        if (admTeamEdit !== null){
          var editing = teamFindForEdit(admTeamEdit);
          h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' +
            (admTeamEdit === "new"
              ? L("নতুন টিম মেম্বার কার্ড", "New team member card")
              : L("টিম মেম্বার কার্ড এডিট", "Edit team member card") + (teamDisplayName(editing) ? " — " + esc(teamDisplayName(editing)) : "")) +
            '</h3></div>' + teamFormHTML(editing) + '</div>';
        }
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' +
          L("টিম কার্ডসমূহ", "Team cards") + ' (' + bnDigits(list.length) + ')</h3></div>';
        if (admTeamLoading && !list.length)
          h += '<div class="adm-empty">' + L("লোড হচ্ছে…", "Loading…") + '</div>';
        else if (!list.length)
          h += '<div class="adm-empty">' + L("এখনো কোনো টিম কার্ড সেভ করা হয়নি — হোমপেজে ৩টি খালি কার্ড দেখাচ্ছে। উপরের বাটনে প্রথম মেম্বারের ছবি, নাম ও তথ্য যোগ করুন।",
            "No team cards saved yet — the homepage is showing 3 blank cards. Use the button above to add the first member's photo, name and details.") + '</div>';
        else h += list.map(function(m){
          var nm = teamDisplayName(m);
          var sub = [lang === "bn" ? (m.role_bn || m.role) : (m.role || m.role_bn),
                     lang === "bn" ? (m.designation_bn || m.designation) : (m.designation || m.designation_bn)]
                     .filter(Boolean).join(" · ");
          return '<div class="team-adm-row">' +
            (m.photo_url
              ? '<img class="team-adm-thumb" src="' + esc(vbSafeUrl(m.photo_url)) + '" alt="' + esc(nm) + '" />'
              : '<span class="team-silhouette sm">' + TEAM_ICONS.person + '</span>') +
            '<div class="team-adm-mid"><strong>' + esc(nm || L("খালি কার্ড — নাম বসানো হয়নি", "Blank card — no name yet")) + '</strong>' +
            (admPreview ? ' <span class="vb-tag">DEMO</span>' : "") +
            (m.is_active ? ' <span class="vb-tag pub">' + L("দেখাচ্ছে", "Visible") + '</span>'
                         : ' <span class="vb-tag del">' + L("লুকানো", "Hidden") + '</span>') +
            '<span>' + esc(sub || L("রোল / পদবি বসানো হয়নি", "No role / designation yet")) +
            ' · ' + L("ক্রম", "Order") + ' ' + bnDigits(m.sort_order) +
            (m.facebook_url ? ' · Facebook ✓' : "") + (m.whatsapp ? ' · WhatsApp ✓' : "") + (m.email ? ' · Email ✓' : "") +
            '</span></div>' +
            '<button type="button" class="adm-btn ghost sm" data-act="team-edit" data-id="' + esc(m.id) + '">' + L("এডিট", "Edit") + '</button>' +
            '<button type="button" class="adm-btn red sm" data-act="team-del" data-id="' + esc(m.id) + '">' + L("ডিলিট", "Delete") + '</button></div>';
        }).join("");
        h += '</div>';
        return h;
      }
      function vbValidateTeamForm(){
        var ok = true, first = "";
        function bad(id, bn, en){ ok = false; if (!first) first = id; vbFieldError(id, L(bn, en)); }
        ["tm-name-bn","tm-name-en","tm-photo-url","tm-facebook","tm-whatsapp","tm-email","tm-sort"].forEach(vbClearFieldError);
        if (!vbVal("tm-name-bn") && !vbVal("tm-name-en")){
          bad("tm-name-bn", "মেম্বারের নাম দিন (বাংলা বা English যেকোনো একটি)।", "Enter the member's name (Bangla or English).");
          bad("tm-name-en", "মেম্বারের নাম দিন (বাংলা বা English যেকোনো একটি)।", "Enter the member's name (Bangla or English).");
        }
        var fb = vbVal("tm-facebook");
        if (fb && !/^https:\/\/(www\.|m\.)?(facebook\.com|fb\.com)\/\S+$/i.test(fb))
          bad("tm-facebook", "সঠিক Facebook লিংক দিন, যেমন https://www.facebook.com/username", "Enter a valid Facebook link, e.g. https://www.facebook.com/username");
        var wa = vbVal("tm-whatsapp");
        if (wa && !vbValidPhone(wa))
          bad("tm-whatsapp", "সঠিক WhatsApp নম্বর দিন, যেমন 01XXXXXXXXX অথবা +8801XXXXXXXXX।", "Enter a valid WhatsApp number, e.g. 01XXXXXXXXX or +8801XXXXXXXXX.");
        var em = vbVal("tm-email");
        if (em && !vbValidEmail(em))
          bad("tm-email", "সঠিক ইমেইল ঠিকানা দিন, অথবা ঘরটি খালি রাখুন।", "Enter a valid email address, or leave the field blank.");
        if (!vbValidUrl(vbVal("tm-photo-url"), true))
          bad("tm-photo-url", "ছবির URL সঠিক নয় — https://… অথবা assets/… পথ দিন, অথবা ছবি আপলোড করুন।", "Photo URL is invalid — use an https://… URL or assets/… path, or upload a photo.");
        var so = vbVal("tm-sort");
        if (so !== "" && (isNaN(Number(so)) || Number(so) < 0 || Math.floor(Number(so)) !== Number(so)))
          bad("tm-sort", "ক্রম পূর্ণ সংখ্যা হতে হবে — ০ বা তার বেশি।", "Sort order must be a whole number — 0 or more.");
        if (!ok && first){
          var f = document.getElementById(first);
          if (f){ f.focus(); f.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }
        return ok;
      }
      function teamCollect(){
        var so = vbVal("tm-sort");
        return {
          name: vbStrip(vbVal("tm-name-en")), name_bn: vbStrip(vbVal("tm-name-bn")),
          role: vbStrip(vbVal("tm-role-en")), role_bn: vbStrip(vbVal("tm-role-bn")),
          designation: vbStrip(vbVal("tm-desig-en")), designation_bn: vbStrip(vbVal("tm-desig-bn")),
          photo_url: vbVal("tm-photo-url"),
          bio: vbStrip(vbVal("tm-bio-en")), bio_bn: vbStrip(vbVal("tm-bio-bn")),
          facebook_url: vbVal("tm-facebook"), whatsapp: vbVal("tm-whatsapp"),
          email: vbVal("tm-email"),
          sort_order: so === "" ? 1 : parseInt(so, 10),
          is_active: !!(document.getElementById("tm-active") && document.getElementById("tm-active").checked)
        };
      }
      function teamShowErr(msg){
        admTeamErr = msg;
        var form = document.querySelector(".team-form");
        if (form){
          var old = form.querySelector(".team-form-err");
          if (!old){
            old = document.createElement("p");
            old.className = "adm-err team-form-err";
            old.setAttribute("role", "alert");
            form.insertBefore(old, form.firstChild);
          }
          old.textContent = msg;
          old.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        showToast(msg);
      }
      function teamSyncStorefront(){
        TEAM = teamSortList((admTeam || []).filter(function(m){ return m.is_active && !m.deleted_at; }))
          .map(function(m){
            return { id: m.id, name_bn: m.name_bn, name_en: m.name,
              role_bn: m.role_bn, role_en: m.role,
              desig_bn: m.designation_bn, desig_en: m.designation,
              bio_bn: m.bio_bn, bio_en: m.bio, photo: m.photo_url,
              facebook: m.facebook_url, whatsapp: m.whatsapp, email: m.email,
              sort_order: m.sort_order };
          }).filter(function(m){ return m.name_bn || m.name_en; });
        TEAM_LIVE = TEAM.length > 0;
        if (typeof renderTeam === "function") renderTeam();
      }
      function teamSave(){
        if (admTeamSaving) return;
        if (!hasPerm("content.manage")){ showToast(L("টিম মেম্বার এডিট করার অনুমতি নেই", "No permission to edit team members")); return; }
        if (!vbValidateTeamForm()){
          showToast(L("লাল ঘরগুলো ঠিক করুন — ভুল তথ্য সেভ হয় না।", "Fix the highlighted fields — invalid data is never saved."));
          return;
        }
        var rec = teamCollect();
        var editId = admTeamEdit;
        var isNew = !editId || editId === "new";
        var before = isNew ? null : teamFindForEdit(editId);
        if (admPreview){
          admTeam = admTeam || teamDemoSeed();
          if (isNew){
            var demoRec = Object.assign(teamBlank("demo-team-" + Date.now().toString(36), rec.sort_order), rec);
            admTeam.push(demoRec);
          } else {
            var di = -1;
            admTeam.forEach(function(x, i){ if (String(x.id) === String(editId)) di = i; });
            if (di > -1) admTeam[di] = Object.assign({}, admTeam[di], rec);
            else admTeam.push(Object.assign(teamBlank(editId, rec.sort_order), rec));
          }
          admTeam = teamSortList(admTeam);
          admTeamEdit = null; admTeamErr = "";
          if (admView === "theme") tcEdit = "";
          renderAdmView();
          showToast(L("ডিজাইন প্রিভিউ — কার্ডটি শুধু এই প্রিভিউতে বদলেছে, কিছুই সেভ হয়নি। আসল সেভের জন্য লগইন করুন।",
                      "Design Preview — the card changed in this preview only, nothing was saved. Log in to save for real."));
          return;
        }
        if (!adminToken){ teamShowErr(L("আগে লগইন করুন — লগইন ছাড়া কার্ড সেভ হবে না।", "Log in first — cards cannot be saved without login.")); return; }
        admTeamSaving = true;
        var btn = document.querySelector('[data-act="team-save"]');
        if (btn){ btn.disabled = true; btn.textContent = L("সেভ হচ্ছে…", "Saving…"); }
        var req = isNew
          ? sbRest("POST", "team_members", rec, { "Prefer": "return=representation" })
          : sbRest("PATCH", "team_members?id=eq." + encodeURIComponent(editId), rec, { "Prefer": "return=representation" });
        req.then(function(r){
          admTeamSaving = false;
          if (!r.ok){
            teamShowErr(L("কার্ড সেভ হয়নি: ", "Card was NOT saved: ") + sbErrText(r));
            if (btn){ btn.disabled = false; btn.textContent = L("কার্ড সেভ করুন", "Save card"); }
            return;
          }
          var row = Array.isArray(r.data) ? r.data[0] : null;
          var saved = teamNorm(row || Object.assign({}, before || {}, rec, { id: isNew ? null : editId }));
          admTeam = admTeam || [];
          if (isNew) admTeam.push(saved);
          else {
            var i2 = -1;
            admTeam.forEach(function(x, i){ if (String(x.id) === String(editId)) i2 = i; });
            if (i2 > -1) admTeam[i2] = saved; else admTeam.push(saved);
          }
          admTeam = teamSortList(admTeam);
          admTeamEdit = null; admTeamErr = "";
          if (admView === "theme") tcEdit = "";
          if (typeof vbRevision === "function") vbRevision("team", saved.id, isNew ? "create" : "update", before, saved);
          teamSyncStorefront();
          if (typeof dynRefresh === "function") dynRefresh(true);
          showToast(L("টিম কার্ড সেভ হয়েছে — Supabase-এ লাইভ ✓", "Team card saved — live in Supabase ✓"));
          renderAdmView();
        }).catch(function(err){
          admTeamSaving = false;
          teamShowErr(L("কার্ড সেভ হয়নি: ", "Card was NOT saved: ") + String((err && err.message) || err));
          if (btn){ btn.disabled = false; btn.textContent = L("কার্ড সেভ করুন", "Save card"); }
        });
      }
      function teamDelete(id){
        if (!hasPerm("content.manage")){ showToast(L("টিম মেম্বার ডিলিট করার অনুমতি নেই", "No permission to delete team members")); return; }
        var member = (admTeam || []).filter(function(x){ return String(x.id) === String(id); })[0];
        if (!member) return;
        var before = teamNorm(member);
        function removeLocal(){
          admTeam = (admTeam || []).filter(function(x){ return String(x.id) !== String(id); });
          if (String(admTeamEdit) === String(id)) admTeamEdit = null;
        }
        if (admPreview){
          removeLocal();
          if (typeof vbDel !== "undefined"){
            if (!vbDel.rows) vbDel.rows = vbDemoDeleted();
            var demoDel = Object.assign({}, before, { deleted_at: new Date().toISOString(), is_active: false });
            vbDel.rows.unshift({ type: "team", item: demoDel });
          }
          showToast(L("ডেমো কার্ড Deleted-এ গেছে (প্রিভিউ) — Deleted পেজ থেকে Restore করা যাবে।",
                      "Demo card moved to Deleted (preview) — restore it from the Deleted page."));
          renderAdmView();
          return;
        }
        if (!adminToken){ showToast(L("আগে লগইন করুন।", "Log in first.")); return; }
        vbSoftDeleteRemote("team_members", id, { is_active: false }).then(function(r){
          if (!r.ok){
            showToast(L("কার্ড ডিলিট হয়নি: ", "Card was NOT deleted: ") + (r.error || L("অজানা ত্রুটি", "unknown error")));
            return;
          }
          removeLocal();
          if (typeof vbDel !== "undefined" && vbDel.rows)
            vbDel.rows.unshift({ type: "team", item: Object.assign({}, before, { deleted_at: new Date().toISOString(), is_active: false }) });
          if (typeof vbRevision === "function")
            vbRevision("team", id, "soft_delete", before, Object.assign({}, before, { deleted_at: new Date().toISOString(), is_active: false }));
          teamSyncStorefront();
          if (typeof dynRefresh === "function") dynRefresh(true);
          showToast(L("কার্ড Deleted-এ গেছে — ওয়েবসাইটে আর দেখাবে না, Deleted পেজ থেকে Restore করা যাবে ✓",
                      "Card moved to Deleted — hidden from the website, restorable from the Deleted page ✓"));
          renderAdmView();
        });
      }
      function teamHandleClick(act, el){
        if (act.indexOf("team-") !== 0) return false;
        if (act === "team-goto"){ admGo("team"); return true; }
        if (act === "team-add"){
          if (!hasPerm("content.manage")){ showToast(L("টিম মেম্বার যোগ করার অনুমতি নেই", "No permission to add team members")); return true; }
          if (admPreview && !admTeam) admTeam = teamDemoSeed();
          admTeamEdit = "new"; admTeamErr = "";
          if (admView !== "team"){ admView = "team"; renderAdmChrome(); }
          renderAdmView();
          var body = document.getElementById("adminBody"); if (body) body.scrollTop = 0;
          return true;
        }
        if (act === "team-edit"){
          admTeamEdit = el.getAttribute("data-id"); admTeamErr = "";
          renderAdmView();
          var b2 = document.getElementById("adminBody"); if (b2) b2.scrollTop = 0;
          return true;
        }
        if (act === "team-cancel"){
          admTeamEdit = null; admTeamErr = "";
          if (admView === "theme") tcEdit = "";
          renderAdmView();
          return true;
        }
        if (act === "team-save"){ teamSave(); return true; }
        if (act === "team-del"){ teamDelete(el.getAttribute("data-id")); return true; }
        if (act === "team-refresh"){
          admTeam = null; admTeamErr = "";
          loadAdmTeam(true);
          renderAdmView();
          return true;
        }
        return false;
      }

      function campaignView(kind){
        var custs = customersDerived();
        var isMail = kind === "email";
        var h = admPageHead(isMail ? L("ইমেইল ক্যাম্পেইন", "Email Campaign") : L("SMS / WhatsApp ক্যাম্পেইন", "SMS / WhatsApp Campaign"),
          L("আসল কাস্টমার তালিকা থেকে বার্তা পাঠান — কোনো ভুয়া সেন্ডিং নয়; WhatsApp/mail লিংক দিয়ে সরাসরি পাঠাতে পারবেন।", "Send to your real customer list — no fake sending; use the WhatsApp / mail links to send directly."));
        h += '<div class="adm-card" style="margin-top:1rem"><div class="adm-field"><label>' + L("বার্তা লিখুন", "Write your message") + '</label><textarea id="campMsg" rows="4" placeholder="' + L("যেমন: আসসালামু আলাইকুম! Viral Bazar-এ নতুন অফার চলছে…", "e.g. Hello! A new offer is live at Viral Bazar…") + '"></textarea></div>' +
          '<div style="display:flex;gap:.6rem;margin-top:1rem;flex-wrap:wrap"><button type="button" class="adm-btn" data-act="camp-export">' + L("কাস্টমার তালিকা ডাউনলোড (CSV)", "Download customer list (CSV)") + '</button></div></div>';
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3>' + L("প্রাপক", "Recipients") + ' (' + bnDigits(custs.length) + ')</h3></div>' +
          (custs.length ? custs.map(function(c){
            var link = isMail && c.email ? "mailto:" + encodeURIComponent(c.email) : waLink(c.phone);
            return '<div class="top-row"><span class="tn"><strong>' + esc(c.name) + '</strong><span>' + esc(c.phone) + (c.email ? " · " + esc(c.email) : "") + '</span></span><button type="button" class="adm-btn sm" data-act="camp-send" data-link="' + esc(link) + '">' + (isMail ? "Email" : "WhatsApp") + " " + L("পাঠান", "Send") + '</button></div>';
          }).join("") : '<div class="adm-empty">' + L("এখনো কোনো কাস্টমার নেই — অর্ডার এলেই তালিকা তৈরি হবে।", "No customers yet — the list builds as orders come in.") + '</div>') + '</div>';
        return h;
      }
      function vEmailCamp(){ return campaignView("email"); }
      function vSmsCamp(){ return campaignView("sms"); }

      function vSettings(){
        var st = admSettings || {};
        var kind = admView;
        var h = "";
        if (kind === "set-general"){
          h = admPageHead(L("জেনারেল সেটিংস", "General Settings"), "");
          h += vbRestoreBannerHTML("settings") + '<p style="margin:.8rem 0 0">' + vbAutoStatusHTML("settings") + '</p>' + '<div class="adm-card" style="margin-top:1rem"><div class="adm-form-grid">' +
            setField("shop_name", L("দোকানের নাম", "Shop name"), st.shop_name) +
            setField("whatsapp", "WhatsApp", st.whatsapp) +
            setField("facebook", "Facebook URL", st.facebook) +
            setField("email", L("যোগাযোগের ইমেইল", "Contact email"), st.email) +
            setField("address_bn", L("শপের ঠিকানা (বাংলা) — ফুটারে দেখাবে", "Shop address (Bangla) — shown in footer"), st.address_bn !== undefined ? st.address_bn : SETTINGS.shop_address_bn) +
            setField("address_en", L("শপের ঠিকানা (English) — ফুটারে দেখাবে", "Shop address (English) — shown in footer"), st.address_en !== undefined ? st.address_en : SETTINGS.shop_address_en) +
            setField("tagline", L("ট্যাগলাইন", "Tagline"), st.tagline) +
            '</div><button type="button" class="adm-btn" data-act="set-save" style="margin-top:1rem">' + L("সেভ করুন", "Save settings") + '</button></div>';
        } else if (kind === "set-payment"){
          h = admPageHead(L("পেমেন্ট মেথড", "Payment Methods"), "");
          h += vbRestoreBannerHTML("settings") + '<p style="margin:.8rem 0 0">' + vbAutoStatusHTML("settings") + '</p>' + '<div class="adm-card" style="margin-top:1rem">' +
            '<div class="perm-grid" style="grid-template-columns:1fr"><label><input type="checkbox" id="sf-cod" ' + (st.cod !== false ? "checked" : "") + ' /> ' + L("ক্যাশ অন ডেলিভারি (COD) চালু", "Cash on Delivery (COD) enabled") + '</label></div>' +
            '<div class="adm-form-grid" style="margin-top:.6rem">' + setField("bkash", "bKash " + L("মার্চেন্ট নম্বর", "merchant number"), st.bkash) + setField("nagad", "Nagad " + L("মার্চেন্ট নম্বর", "merchant number"), st.nagad) + '</div>' +
            '<p style="font-size:.86rem;color:#66738C;line-height:1.6;margin:.7rem 0 0">' + L("bKash ও Nagad এখন চেকআউটে “শীঘ্রই আসছে” হিসেবে দেখায় — অনলাইন পেমেন্ট চালু না হওয়া পর্যন্ত কাস্টমার শুধু ক্যাশ অন ডেলিভারি ব্যবহার করতে পারবেন। মার্চেন্ট নম্বর এখানে সেভ করে রাখুন, পেমেন্ট চালু হলেই কাজে লাগবে।",
              "bKash and Nagad currently show as “Coming soon” at checkout — until online payment is switched on, customers can only use Cash on Delivery. Save the merchant numbers here so they are ready when payment goes live.") + '</p>' +
            '<button type="button" class="adm-btn" data-act="set-save" style="margin-top:1rem">' + L("সেভ করুন", "Save settings") + '</button></div>';
        } else if (kind === "set-shipping"){
          h = admPageHead(L("শিপিং মেথড", "Shipping Methods"), "");
          h += vbRestoreBannerHTML("settings") + '<p style="margin:.8rem 0 0">' + vbAutoStatusHTML("settings") + '</p>' + '<div class="adm-card" style="margin-top:1rem"><div class="adm-form-grid">' +
            setField("delivery_charge_home_district", L("ডেলিভারি চার্জ — বরিশাল জেলা (৳)", "Delivery charge — Barishal district (৳)"), st.delivery_charge_home_district != null ? st.delivery_charge_home_district : 60, "number") +
            setField("delivery_charge_other_district", L("ডেলিভারি চার্জ — অন্য জেলা (৳)", "Delivery charge — other districts (৳)"), st.delivery_charge_other_district != null ? st.delivery_charge_other_district : 135, "number") +
            '</div><p style="font-size:.86rem;color:#66738C;line-height:1.6;margin:.7rem 0 0">' + L("ডেলিভারি চার্জ এলাকা অনুযায়ী — ওয়েবসাইটে কোনো নির্দিষ্ট চার্জ দেখানো হয় না। Checkout-এ কাস্টমার জেলা বেছে নিলেই সেই এলাকার চার্জ নিজে নিজে যোগ হয়ে যাবে: বরিশাল জেলায় এক রেট, অন্য সব জেলায় আরেক রেট।", "The delivery charge depends on the area — no fixed charge is featured on the website. At checkout, once the customer picks a district, that area's charge is added automatically: one rate for Barishal district, another for every other district.") + '</p><button type="button" class="adm-btn" data-act="set-save" style="margin-top:1rem">' + L("সেভ করুন", "Save settings") + '</button></div>';
        } else {
          h = admPageHead(L("সাইট সেটিংস", "Site Settings"), "");
          h += vbRestoreBannerHTML("settings") + '<p style="margin:.8rem 0 0">' + vbAutoStatusHTML("settings") + '</p>' + '<div class="adm-card" style="margin-top:1rem"><div class="adm-form-grid">' +
            setField("site_title", L("সাইটের শিরোনাম", "Site title"), st.site_title) +
            setField("currency", L("মুদ্রা", "Currency"), st.currency) +
            setField("fb_pixel_id", "Facebook Pixel ID", st.fb_pixel_id) +
            setField("ga_measurement_id", "Google Analytics ID (G-…)", st.ga_measurement_id) +
            '</div><p style="font-size:.86rem;color:#66738C;line-height:1.6;margin:.7rem 0 0">' +
            L("Pixel / Analytics ID বসালে ওয়েবসাইটে PageView, পণ্য দেখা, কার্টে যোগ, চেকআউট শুরু ও অর্ডার — এই ইভেন্টগুলো পাঠানো হবে। খালি রাখলে কোনো ট্র্যাকিং স্ক্রিপ্টই লোড হবে না।",
              "Add a Pixel / Analytics ID and the site will send PageView, product view, add-to-cart, checkout and purchase events. Leave blank and no tracking script loads at all.") + '</p><div class="perm-grid" style="grid-template-columns:1fr;margin-top:.6rem"><label><input type="checkbox" id="sf-maintenance" ' + (st.maintenance ? "checked" : "") + ' /> ' + L("মেইনটেন্যান্স মোড (শুধু রেকর্ডের জন্য — সাইট বন্ধ হবে না)", "Maintenance mode (record only — the store stays open)") + '</label></div>' +
            '<button type="button" class="adm-btn" data-act="set-save" style="margin-top:1rem">' + L("সেভ করুন", "Save settings") + '</button></div>';
        }
        return h;
      }
      function setField(k, label, val, type){
        return '<div class="adm-field"><label>' + label + '</label><input id="sf-' + k + '" type="' + (type || "text") + '" value="' + esc(val != null ? val : "") + '" /></div>';
      }

      function permChecks(selected, prefix){
        return '<div class="perm-grid">' + PERM_DEFS.map(function(p){
          return '<label><input type="checkbox" data-perm="' + prefix + '" value="' + p.k + '" ' + (selected && selected.indexOf(p.k) > -1 ? "checked" : "") + ' /> ' + permLabel(p.k) + '</label>';
        }).join("") + '</div>';
      }
      function vAdmins(){
        var h = admPageHead(L("অ্যাডমিন ম্যানেজমেন্ট", "Admin Management"), L("শুধু Super Admin-ই নতুন অ্যাডমিন যোগ করতে ও permission বদলাতে পারেন। সাধারণ অ্যাডমিনদের নাম সবসময় শুধু “Admin” দেখায়।", "Only the Super Admin can add admins and change permissions. Normal admins are always displayed simply as “Admin”."));
        if (admExtMissing) h += '<div class="adm-banner">' + L("দ্রষ্টব্য: admin-extension.sql এখনো চালানো হয়নি, তাই invite গুলো আপাতত এই ডিভাইসে সেভ হচ্ছে। SQL চালালেই এগুলো Supabase-এ লাইভ হবে।", "Note: admin-extension.sql has not been run yet, so invites are saved on this device for now. They go live in Supabase once the SQL is run.") + '</div>';
        h += '<div class="adm-card" style="margin-top:1rem"><div class="ch"><h3>' + L("নতুন অ্যাডমিন যোগ করুন", "Add a new admin") + '</h3></div>' +
          '<div class="adm-field"><label>' + L("অ্যাডমিনের Gmail / ইমেইল", "Admin's Gmail / email") + '</label><input id="naEmail" type="email" placeholder="someone@gmail.com" /></div>' +
          '<p style="font-size:.86rem;font-weight:700;color:#33415C;margin:.9rem 0 0">' + L("কোন কোন permission দেবেন বেছে নিন:", "Choose the permissions to grant:") + '</p>' + permChecks(["orders.view"], "new") +
          '<button type="button" class="adm-btn" data-act="adm-add" style="margin-top:1rem">' + L("অ্যাডমিন যোগ করুন", "Add admin") + '</button>' +
          '<p style="font-size:.84rem;color:#8A97AC;line-height:1.6;margin:.8rem 0 0">' + L("যোগ করা ব্যক্তি একই ইমেইল দিয়ে সাইন ইন (ইমেইল/পাসওয়ার্ড অথবা Google) করলেই তার permission অনুযায়ী প্যানেল খুলবে। admins.manage ক্ষমতা কাউকে দেওয়া যায় না — সেটা শুধু Super Admin-এর।", "When that person signs in with the same email (password or Google), the panel opens with exactly these permissions. The admins.manage power cannot be granted — it belongs to the Super Admin only.") + '</p></div>';
        h += '<div class="adm-card" style="margin-top:.9rem"><div class="ch"><h3>' + L("বর্তমান অ্যাডমিনগণ", "Current admins") + '</h3></div>';
        h += '<div class="adm-user-row"><span class="adm-avatar">H</span><div style="flex:1;min-width:12rem"><strong style="color:#0A1830">MD Hasan Mahmud</strong> <span class="pill Confirmed">Super Admin</span><br><span style="font-size:.85rem;color:#8A97AC">' + SUPER_EMAIL + ' · ' + L("সব ক্ষমতা", "All power") + '</span></div></div>';
        admAdmins.filter(function(a){ return (a.email || "").toLowerCase() !== SUPER_EMAIL && a.role !== "super_admin"; }).forEach(function(a){
          var perms = a.permissions || [];
          h += '<div class="adm-user-row"><span class="adm-avatar">A</span><div style="flex:1;min-width:14rem"><strong style="color:#0A1830">Admin</strong><br><span style="font-size:.85rem;color:#8A97AC">' + esc(a.email || "") + '</span>' +
            permChecks(perms, "ex-" + a.user_id) +
            '<div style="display:flex;gap:.45rem;margin-top:.6rem;flex-wrap:wrap"><button type="button" class="adm-btn sm" data-act="adm-save" data-id="' + esc(a.user_id || "") + '">' + L("Permission সেভ", "Save permissions") + '</button><button type="button" class="adm-btn red sm" data-act="adm-del" data-id="' + esc(a.user_id || "") + '">' + L("সরিয়ে দিন", "Remove admin") + '</button></div></div></div>';
        });
        if (admInvites.length){
          h += '<div class="ch" style="margin-top:1.2rem"><h3>' + L("আমন্ত্রণ পেন্ডিং (এখনো সাইন ইন করেননি)", "Pending invites (not signed in yet)") + '</h3></div>';
          admInvites.forEach(function(iv, i){
            h += '<div class="adm-user-row"><span class="adm-avatar">A</span><div style="flex:1;min-width:14rem"><strong style="color:#0A1830">Admin</strong> <span class="pill Packed">' + L("পেন্ডিং", "Pending") + '</span><br><span style="font-size:.85rem;color:#8A97AC">' + esc(iv.email || "") + '</span>' +
              permChecks(iv.permissions || [], "inv-" + i) +
              '<div style="display:flex;gap:.45rem;margin-top:.6rem;flex-wrap:wrap"><button type="button" class="adm-btn sm" data-act="inv-save" data-i="' + i + '">' + L("Permission সেভ", "Save permissions") + '</button><button type="button" class="adm-btn red sm" data-act="inv-del" data-i="' + i + '">' + L("আমন্ত্রণ বাতিল", "Cancel invite") + '</button></div></div></div>';
          });
        }
        if (!admAdmins.filter(function(a){ return (a.email || "").toLowerCase() !== SUPER_EMAIL; }).length && !admInvites.length)
          h += '<div class="adm-empty">' + L("Super Admin ছাড়া এখনো কোনো অ্যাডমিন নেই। উপরের ফর্ম দিয়ে যোগ করুন।", "No admins besides the Super Admin yet. Add one with the form above.") + '</div>';
        h += '</div>';
        return h;
      }

      /* ---------- admin actions (delegated) ---------- */
      function openAdmProdEditor(id, returnView){
        if (!hasPerm("products.manage")){ showToast(L("পণ্য যোগ/এডিট করার অনুমতি নেই", "No permission to add or edit products")); return; }
        admProdEdit = id;
        if (typeof vbAuto !== "undefined") delete vbAuto.dismissed.product;
        admProdReturnView = returnView || "products";
        admProdError = "";
        admProdSaving = false;
        admView = "products";
        loadAdmCosts();
        renderAdmChrome(); renderAdmView();
        var body = document.getElementById("adminBody");
        if (body) body.scrollTop = 0;
      }
      function closeAdmProdEditor(){
        admProdEdit = null;
        admProdError = "";
        admProdSaving = false;
        admView = admProdReturnView || "products";
        renderAdmChrome(); renderAdmView();
        var body = document.getElementById("adminBody");
        if (body) body.scrollTop = 0;
      }
      function showAdmProdError(msg){
        admProdError = msg;
        var editor = document.querySelector(".prod-editor");
        if (editor){
          var old = editor.querySelector(".prod-editor-error");
          if (!old){
            old = document.createElement("p");
            old.className = "prod-editor-error";
            old.setAttribute("role", "alert");
            var top = editor.querySelector(".prod-editor-top");
            if (top && top.nextSibling) editor.insertBefore(old, top.nextSibling);
            else editor.insertBefore(old, editor.firstChild);
          }
          old.innerHTML = "<strong>" + L("সেভ হয়নি: ", "Not saved: ") + "</strong>";
          old.appendChild(document.createTextNode(msg));
          old.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        showToast(msg);
      }
      function admGo(view){
        var permMap = { products: "products.view", categories: "products.view", brands: "products.view", variants: "products.view", bulk: "products.manage", inventory: "inventory.manage", orders: "orders.view", refunds: "orders.view", customers: "customers.view", coupons: "marketing.manage", promotions: "marketing.manage", emailcamp: "marketing.manage", smscamp: "marketing.manage", pages: "content.manage", menus: "content.manage", banners: "content.manage", blog: "content.manage", testimonials: "content.manage", team: "content.manage", reports: "reports.view", profit: "reports.view", admins: "__super__" };
        if (view.indexOf("set-") === 0) permMap[view] = "settings.manage";
        if ((view === "theme" || view === "customizer" || view === "api") && !czCanUse()){ showToast(L("এই অংশের অনুমতি নেই — content বা settings permission লাগবে", "No permission — content or settings permission required")); return; }
        if (view === "backup" && !(hasPerm("settings.manage") || hasPerm("reports.view"))){ showToast(L("এই অংশের অনুমতি নেই — settings বা reports permission লাগবে", "No permission — settings or reports permission required")); return; }
        if (view === "history" && !(hasPerm("settings.manage") || hasPerm("content.manage") || hasPerm("reports.view"))){ showToast(L("এই অংশের অনুমতি নেই", "No permission for this section")); return; }
        if (view === "deleted" && !(hasPerm("products.view") || hasPerm("content.manage"))){ showToast(L("এই অংশের অনুমতি নেই", "No permission for this section")); return; }
        if (permMap[view] && !hasPerm(permMap[view])){ showToast(L("এই অংশের অনুমতি নেই", "No permission for this section")); return; }
        admView = view;
        admProdEdit = null;
        admProdError = "";
        admProdSaving = false;
        if (view === "coupons") loadAdmCoupons();
        if (view === "products" || view === "profit") loadAdmCosts();
        if (view === "profit") loadProfitData(false);
        if (view === "history" && vbHist.rows === null) vbLoadHistory();
        if (view === "deleted" && vbDel.rows === null) vbLoadDeleted();
        if (view === "team") loadAdmTeam(false);
        if (view === "testimonials" && admRR.rows === null) loadAdmReviewShots(false);
        if (view === "backup") loadProfitData(false);
        document.getElementById("admSidebar").classList.remove("open");
        renderAdmChrome(); renderAdmView();
        document.getElementById("adminBody").scrollTop = 0;
      }
      function checkedPerms(prefix){
        var out = [];
        document.querySelectorAll('input[type="checkbox"][data-perm="' + prefix + '"]:checked').forEach(function(cb){ out.push(cb.value); });
        return out;
      }
      function findAdmOrder(id){
        return adminOrders.filter(function(o){ return (o.order_code || o.id) === id; })[0] ||
          orders.filter(function(o){ return o.id === id; })[0] || null;
      }
      function admOrderToInvoice(o){
        var c = o.customer || {};
        return { id: o.order_code || o.id, date: o.date || o.created_at, status: o.status, total: orderTotal(o), subtotal: o.subtotal, discount: o.discount != null ? o.discount : o.discount_amount, coupon_code: o.coupon_code || "", delivery: o.delivery != null ? o.delivery : o.delivery_charge,
          items: (o.items || o.order_items || []).map(function(it){ return { name_bn: it.name_bn || it.name || "", name_en: it.name_en || it.name || "", qty: it.qty || it.quantity || 1, price: it.price != null ? it.price : (it.unit_price || 0), size: it.size || "", colour_bn: it.colour_bn || "", colour_en: it.colour_en || it.colour || it.color || "" }; }),
          customer: { name: o.customer_name || c.name || "", phone: orderCustPhone(o), email: orderCustEmail(o), address: o.address || c.address || "", area: o.area || c.area || "", district: o.district || c.district || "", landmark: o.landmark || c.landmark || "", note: o.note || c.note || "" } };
      }
      function admLabelHTML(o){
        var inv = admOrderToInvoice(o);
        var c = inv.customer;
        return '<div style="padding:1.6rem"><div style="border:2px dashed #33415C;border-radius:10px;padding:1.2rem 1.3rem;max-width:26rem;margin:0 auto;color:#17233B">' +
          '<strong style="font-size:1.15rem">Viral Bazar</strong><br>' +
          '<span style="font-size:.85rem;color:#66738C">' + L("শিপিং লেবেল", "Shipping label") + '</span><hr style="border:0;border-top:1px solid #E4E9F2;margin:.7rem 0">' +
          '<strong>' + esc(c.name) + '</strong><br>' + esc(c.phone) + '<br>' + esc([c.address, c.area, c.district].filter(Boolean).join(", ")) + '<br>' +
          '<hr style="border:0;border-top:1px solid #E4E9F2;margin:.7rem 0">' +
          L("অর্ডার", "Order") + ': <strong>' + esc(inv.id) + '</strong><br>' +
          'COD: <strong style="font-size:1.2rem">' + taka(inv.total) + '</strong><br>' +
          '<span style="font-size:.82rem;color:#66738C">' + esc(orderItemsText(o)) + '</span></div></div>';
      }
