/* ============================================================
   Viral Bazar — 08-growth-features.js
   Analytics hooks (Pixel/GA), coupons, payment options.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ============================================================
         Growth features (2026-12-15): coupons, analytics hooks,
         payment options, abandoned-cart leads, customer account,
         per-product SEO. Everything degrades honestly: no fake
         coupon, no fake payment, no analytics script at all until
         the admin saves a Pixel / GA id.
         ============================================================ */
      var VB_SITE_URL = "https://viral-bazar.pages.dev/";
      function vbAnonAuth(){ return { "Authorization": "Bearer " + (custToken || SETTINGS.order_system.supabaseAnonKey) }; }

      /* ---------- analytics (Facebook Pixel + Google Analytics) ---------- */
      var analyticsState = { pixelId: "", gaId: "", pageViewSent: false, pending: [] };
      function validPixelId(v){ return /^[0-9]{5,20}$/.test(String(v || "").trim()); }
      function validGaId(v){ return /^(G-[A-Z0-9]{4,20}|UA-[0-9]{4,12}-[0-9]{1,4})$/i.test(String(v || "").trim()); }
      function initAnalytics(){
        var pixel = String(SETTINGS.fb_pixel_id || "").trim();
        var ga = String(SETTINGS.ga_measurement_id || "").trim().toUpperCase();
        var changed = false;
        if (validPixelId(pixel) && analyticsState.pixelId !== pixel){
          if (!window.fbq){
            var fbq = window.fbq = function(){ fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
            if (!window._fbq) window._fbq = fbq;
            fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
            var fs = document.createElement("script"); fs.async = true;
            fs.src = "https://connect.facebook.net/en_US/fbevents.js";
            document.head.appendChild(fs);
          }
          window.fbq("init", pixel);
          analyticsState.pixelId = pixel; changed = true;
        }
        if (validGaId(ga) && analyticsState.gaId !== ga){
          if (!window.gtag){
            window.dataLayer = window.dataLayer || [];
            window.gtag = function(){ window.dataLayer.push(arguments); };
            window.gtag("js", new Date());
            var gs = document.createElement("script"); gs.async = true;
            gs.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga);
            document.head.appendChild(gs);
          }
          window.gtag("config", ga);
          analyticsState.gaId = ga; changed = true;
        }
        if (changed){
          if (!analyticsState.pageViewSent){
            analyticsState.pageViewSent = true;
            if (window.fbq) window.fbq("track", "PageView");
            /* GA sends its first page_view from the config call above. */
          }
          var queued = analyticsState.pending.splice(0, analyticsState.pending.length);
          queued.forEach(function(ev){ vbTrack(ev[0], ev[1]); });
        }
      }
      function vbTrack(event, params){
        params = params || {};
        if (!analyticsState.pixelId && !analyticsState.gaId){
          if (analyticsState.pending.length < 20) analyticsState.pending.push([event, params]);
          return;
        }
        try { if (analyticsState.pixelId && window.fbq) window.fbq("track", event, params); } catch(e){}
        try {
          if (analyticsState.gaId && window.gtag){
            var map = { PageView: "page_view", ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", Purchase: "purchase" };
            var gaParams = { currency: params.currency || "BDT", value: params.value || 0 };
            if (params.content_ids) gaParams.items = params.content_ids.map(function(id, i){
              var c = (params.contents && params.contents[i]) || {};
              return { item_id: String(id), item_name: c.name || "", price: c.item_price || 0, quantity: c.quantity || 1 };
            });
            if (params.transaction_id) gaParams.transaction_id = params.transaction_id;
            if (event === "PageView" && !analyticsState.pageViewSent) return;
            window.gtag("event", map[event] || event, gaParams);
          }
        } catch(e){}
      }
      function cartTrackParams(extra){
        var contents = activeItems().map(function(it){
          var pr = prodById(it.id);
          return { id: String(it.id), name: pr ? pr.name_en : "", quantity: it.qty, item_price: pr ? pr.price : 0 };
        });
        var p = { currency: "BDT", value: Math.max(0, activeSubtotal() - couponDiscountFor(activeSubtotal())),
          content_ids: contents.map(function(c){ return c.id; }), contents: contents,
          num_items: activeItems().reduce(function(n, it){ return n + it.qty; }, 0), content_type: "product" };
        if (extra) for (var k in extra) p[k] = extra[k];
        return p;
      }

      /* ---------- coupons ---------- */
      var appliedCoupon = lsGet("vb_coupon_v1", null);
      if (!appliedCoupon || !appliedCoupon.code) appliedCoupon = null;
      var couponMsgState = null; /* {kind:"ok"|"err", text:""} */
      function couponDiscountFor(sub){
        if (!appliedCoupon || !sub) return 0;
        if (appliedCoupon.expires_at && new Date(appliedCoupon.expires_at).getTime() < Date.now()) return 0;
        if (appliedCoupon.min_order && sub < appliedCoupon.min_order) return 0;
        var d = appliedCoupon.type === "percent"
          ? Math.round(sub * Math.min(100, Number(appliedCoupon.value) || 0) / 100)
          : Math.round(Number(appliedCoupon.value) || 0);
        if (appliedCoupon.max_discount) d = Math.min(d, Math.round(appliedCoupon.max_discount));
        return Math.max(0, Math.min(d, sub));
      }
      function normCouponRow(row){
        if (!row) return null;
        function pick(keys){ for (var i = 0; i < keys.length; i++) if (row[keys[i]] !== undefined && row[keys[i]] !== null && row[keys[i]] !== "") return row[keys[i]]; return null; }
        var type = String(pick(["type", "discount_type", "kind"]) || "").toLowerCase();
        var value = pick(["value", "discount_value", "amount", "discount"]);
        if (!type) type = (row.discount_percent != null || row.percent != null) ? "percent" : "fixed";
        if (value === null) value = pick(["discount_percent", "percent", "discount_amount"]);
        if (type.indexOf("percent") > -1 || type === "%") type = "percent"; else type = "fixed";
        return {
          code: String(row.code || "").toUpperCase(),
          type: type, value: Number(value) || 0,
          min_order: Number(pick(["min_order", "min_order_amount", "min_subtotal", "minimum_order"]) || 0),
          max_discount: Number(pick(["max_discount", "max_discount_amount", "cap"]) || 0) || null,
          expires_at: pick(["expires_at", "expiry", "expiry_date", "valid_until", "ends_at"]),
          usage_limit: pick(["usage_limit", "max_uses", "use_limit", "limit"]),
          used_count: Number(pick(["used_count", "usage_count", "times_used", "uses"]) || 0),
          active: !(row.is_active === false || row.active === false || String(row.status || "").toLowerCase() === "inactive")
        };
      }
      function couponErrText(reason, c){
        if (reason === "expired") return L("এই কুপনটির মেয়াদ শেষ হয়ে গেছে।", "This coupon has expired.");
        if (reason === "inactive") return L("এই কুপনটি এখন সক্রিয় নয়।", "This coupon is not active right now.");
        if (reason === "limit") return L("এই কুপনটির ব্যবহারের সীমা শেষ হয়ে গেছে।", "This coupon has reached its usage limit.");
        if (reason === "min") return L("এই কুপনের জন্য কমপক্ষে " + taka(c.min_order) + " টাকার অর্ডার লাগবে।", "This coupon needs a minimum order of " + taka(c.min_order) + ".");
        if (reason === "network") return L("কুপনটি যাচাই করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "Could not verify the coupon — check your connection and try again.");
        return L("এই কুপন কোডটি সঠিক নয়।", "This coupon code is not valid.");
      }
      function paintCouponUI(){
        var sub = activeSubtotal(), disc = couponDiscountFor(sub);
        document.querySelectorAll("[data-coupon-label]").forEach(function(el){
          el.textContent = L("কুপন কোড", "Coupon code");
        });
        ["Cart", "Checkout"].forEach(function(which){
          var inp = document.getElementById("couponInput" + which);
          var btn = document.getElementById("couponApply" + which);
          var msg = document.getElementById("couponMsg" + which);
          if (btn) btn.textContent = L("প্রয়োগ করুন", "Apply");
          if (inp && document.activeElement !== inp) inp.value = appliedCoupon ? appliedCoupon.code : inp.value;
          if (!msg) return;
          if (appliedCoupon && disc > 0){
            msg.className = "coupon-msg show ok";
            msg.innerHTML = "✓ " + esc(appliedCoupon.code) + " — " +
              L("আপনি সাশ্রয় করছেন ", "you save ") + "<strong>" + taka(disc) + "</strong> " +
              '<button type="button" class="coupon-remove" data-coupon-remove>' + L("সরান", "Remove") + "</button>";
          } else if (appliedCoupon && appliedCoupon.min_order && sub < appliedCoupon.min_order){
            msg.className = "coupon-msg show err";
            msg.innerHTML = esc(couponErrText("min", appliedCoupon)) + " " +
              '<button type="button" class="coupon-remove" data-coupon-remove>' + L("সরান", "Remove") + "</button>";
          } else if (couponMsgState){
            msg.className = "coupon-msg show " + couponMsgState.kind;
            msg.textContent = couponMsgState.text;
          } else {
            msg.className = "coupon-msg"; msg.textContent = "";
          }
        });
        var lbl = document.getElementById("discountLbl"), lbl2 = document.getElementById("discountLbl2");
        var txt = L("কুপন ছাড়", "Coupon discount") + (appliedCoupon ? " (" + appliedCoupon.code + ")" : "");
        if (lbl) lbl.textContent = txt;
        if (lbl2) lbl2.textContent = txt;
      }
      function setCouponMsg(kind, text){ couponMsgState = text ? { kind: kind, text: text } : null; paintCouponUI(); }
      function applyCouponCode(raw){
        var code = String(raw || "").trim().toUpperCase();
        if (!code){ setCouponMsg("err", L("আগে কুপন কোডটি লিখুন।", "Enter a coupon code first.")); return; }
        if (!activeItems().length){ setCouponMsg("err", L("কার্টে পণ্য যোগ করে তারপর কুপন প্রয়োগ করুন।", "Add a product to the cart, then apply the coupon.")); return; }
        /* Demo code exists only inside the admin Design Preview. */
        if (typeof admPreview !== "undefined" && admPreview && code === "DEMO10"){
          appliedCoupon = { code: "DEMO10", type: "percent", value: 10, min_order: 0, max_discount: null, expires_at: null, demo: true };
          couponMsgState = null; updateTotals();
          showToast(L("ডেমো কুপন প্রয়োগ হয়েছে (শুধু প্রিভিউ)", "Demo coupon applied (preview only)"));
          return;
        }
        var btns = [document.getElementById("couponApplyCart"), document.getElementById("couponApplyCheckout")];
        btns.forEach(function(b){ if (b) b.disabled = true; });
        setCouponMsg("ok", L("কুপন যাচাই হচ্ছে…", "Checking coupon…"));
        var pattern = code.replace(/[%_]/g, "");
        var couponPath = "coupons?select=*&code=ilike." + encodeURIComponent(pattern) + "&limit=1";
        /* Preflight-free first (apikey in query, no custom headers) so
           coupon checks also work inside webviews that block preflights. */
        sbFetchCore(sbWithKey(sbBase() + "/rest/v1/" + couponPath), { method: "GET" })
        .then(sbParse)
        .catch(function(){ return sbRest("GET", couponPath, undefined, vbAnonAuth()); })
        .then(function(r){
          if (!r.ok || !Array.isArray(r.data)){
            return sbRest("GET", couponPath, undefined, vbAnonAuth()).then(function(r2){ return r2; }, function(){ return r; });
          }
          return r;
        })
        .then(function(r){
          btns.forEach(function(b){ if (b) b.disabled = false; });
          if (!r.ok || !Array.isArray(r.data)){ setCouponMsg("err", couponErrText("network")); return; }
          var c = r.data.length ? normCouponRow(r.data[0]) : null;
          if (!c || c.code !== code || !(c.value > 0)){ setCouponMsg("err", couponErrText("invalid")); return; }
          if (!c.active){ setCouponMsg("err", couponErrText("inactive", c)); return; }
          if (c.expires_at && new Date(c.expires_at).getTime() < Date.now()){ setCouponMsg("err", couponErrText("expired", c)); return; }
          if (c.usage_limit !== null && c.usage_limit !== undefined && Number(c.usage_limit) > 0 && c.used_count >= Number(c.usage_limit)){
            setCouponMsg("err", couponErrText("limit", c)); return;
          }
          if (c.min_order && activeSubtotal() < c.min_order){ setCouponMsg("err", couponErrText("min", c)); return; }
          appliedCoupon = { code: c.code, type: c.type, value: c.value, min_order: c.min_order,
            max_discount: c.max_discount, expires_at: c.expires_at };
          lsSet("vb_coupon_v1", appliedCoupon);
          couponMsgState = null;
          updateTotals();
          if (checkoutStep === 3) buildReview();
          showToast(L("কুপন প্রয়োগ হয়েছে ✓", "Coupon applied ✓"));
        })
        .catch(function(){
          btns.forEach(function(b){ if (b) b.disabled = false; });
          setCouponMsg("err", couponErrText("network"));
        });
      }
      function removeCoupon(){
        appliedCoupon = null; lsSet("vb_coupon_v1", null);
        ["couponInputCart", "couponInputCheckout"].forEach(function(id){
          var el = document.getElementById(id); if (el) el.value = "";
        });
        setCouponMsg("ok", L("কুপন সরানো হয়েছে।", "Coupon removed."));
        updateTotals();
        if (checkoutStep === 3) buildReview();
      }

      /* ---------- payment options (COD live; bKash/Nagad coming soon) ---------- */
      function paintPaymentOptions(){
        document.querySelectorAll('.pay-opt.is-soon input[type="radio"]').forEach(function(r){ r.disabled = true; r.checked = false; });
        var cod = document.querySelector('input[name="payment"][value="cod"]');
        if (cod && !document.querySelector('input[name="payment"]:checked')) cod.checked = true;
        var lbl = document.getElementById("payMethodLbl");
        if (lbl) lbl.textContent = L("পেমেন্টের মাধ্যম", "Payment method");
        document.querySelectorAll("[data-soon-badge]").forEach(function(el){
          el.textContent = L("শীঘ্রই আসছে", "Coming soon");
        });
        var bk = document.getElementById("bkashNote"), ng = document.getElementById("nagadNote");
        if (bk) bk.textContent = SETTINGS.bkash_number
          ? L("bKash মার্চেন্ট নম্বর: " + SETTINGS.bkash_number + " — অনলাইন পেমেন্ট এখনো চালু হয়নি, আপাতত ক্যাশ অন ডেলিভারি ব্যবহার করুন।",
              "bKash merchant number: " + SETTINGS.bkash_number + " — online payment is not active yet, please use Cash on Delivery for now.")
          : L("bKash-এ অনলাইন পেমেন্ট এখনো চালু হয়নি — আপাতত ক্যাশ অন ডেলিভারি ব্যবহার করুন।",
              "Online payment with bKash is not active yet — please use Cash on Delivery for now.");
        if (ng) ng.textContent = SETTINGS.nagad_number
          ? L("Nagad মার্চেন্ট নম্বর: " + SETTINGS.nagad_number + " — অনলাইন পেমেন্ট এখনো চালু হয়নি, আপাতত ক্যাশ অন ডেলিভারি ব্যবহার করুন।",
              "Nagad merchant number: " + SETTINGS.nagad_number + " — online payment is not active yet, please use Cash on Delivery for now.")
          : L("Nagad-এ অনলাইন পেমেন্ট এখনো চালু হয়নি — আপাতত ক্যাশ অন ডেলিভারি ব্যবহার করুন।",
              "Online payment with Nagad is not active yet — please use Cash on Delivery for now.");
        var note = document.getElementById("leadNote"), opt = document.getElementById("leadOptLbl");
        if (note) note.textContent = L("চেকআউট শেষ না করে চলে গেলে, আপনার ইমেইল বা মোবাইল নম্বরসহ এই কার্টটি সেভ করে আমরা একটি রিমাইন্ডার পাঠাতে পারি।",
          "If you leave checkout unfinished, we may save this cart with your email or mobile number so we can send you a reminder.");
        if (opt) opt.textContent = L("অর্ডার শেষ না করলে এই কার্টের কথা মনে করিয়ে দিন", "Remind me about this cart if I do not finish ordering");
      }

