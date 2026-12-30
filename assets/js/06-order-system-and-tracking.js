/* ============================================================
   Viral Bazar — 06-order-system-and-tracking.js
   Order placement via Supabase Edge Functions, order tracking, invoice + PDF.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- order system connection (Supabase Edge Functions) ---------- */
      function osConfigured(){
        var c = SETTINGS.order_system || {};
        return !!(c.supabaseUrl && c.supabaseAnonKey && c.functionsBaseUrl);
      }
      function osBase(){ return SETTINGS.order_system.functionsBaseUrl.replace(/\/$/, ""); }
      function osHeaders(token){
        return { "Content-Type": "application/json", "apikey": SETTINGS.order_system.supabaseAnonKey, "Authorization": "Bearer " + (token || SETTINGS.order_system.supabaseAnonKey) };
      }
      var STATUS_STEPS = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered"];
      function normStatus(o){
        var st = String((o && o.status) || "Pending");
        var map = { new: "Pending", pending: "Pending", confirmed: "Confirmed", packed: "Packed",
          dispatched: "Shipped", shipped: "Shipped", delivered: "Delivered",
          cancelled: "Cancelled", canceled: "Cancelled", returned: "Returned", "sent via whatsapp": "Pending" };
        if (map[st.toLowerCase()]) st = map[st.toLowerCase()];
        return (STATUS_STEPS.indexOf(st) > -1 || st === "Cancelled" || st === "Returned") ? st : "Pending";
      }
      function statusLabel(st){
        var map = { Pending: "st_pending", Confirmed: "st_confirmed", Packed: "st_packed", Shipped: "st_shipped", Delivered: "st_delivered", Cancelled: "st_cancelled", Returned: "st_returned" };
        return s(map[st] || "st_pending");
      }
      function timelineHTML(status){
        if (status === "Cancelled" || status === "Returned") return '<br><span class="tl-note">' + statusLabel(status) + '</span>';
        var idx = STATUS_STEPS.indexOf(status); if (idx < 0) idx = 0;
        return '<div class="timeline">' + STATUS_STEPS.map(function(st, i){
          return '<div class="tl-step' + (i <= idx ? " done" : "") + (i === idx ? " now" : "") + '"><span class="tl-dot"></span><span class="tl-lab">' + statusLabel(st) + '</span></div>';
        }).join("") + '</div>';
      }
      function miniTimelineHTML(status){
        if (status === "Cancelled" || status === "Returned") return '<span class="tl-note">' + statusLabel(status) + '</span>';
        var idx = STATUS_STEPS.indexOf(status); if (idx < 0) idx = 0;
        return '<span class="tl-mini" aria-hidden="true">' + STATUS_STEPS.map(function(st, i){
          return '<i class="' + (i < idx ? "done" : (i === idx ? "now" : "")) + '"></i>';
        }).join("") + '</span>';
      }
      /* Idempotency hardening (Admin Ops Phase 2): the key is bound to a
         signature of this exact checkout (items + phone + district +
         coupon) and persisted on the device, so a reload, a lost
         response or a retry of the SAME checkout reuses the key and the
         server returns the original order instead of a duplicate.
         Changing the cart (saveCart/exitBuyNow) or finishing an order
         clears it; editing phone/district/coupon changes the signature
         and mints a fresh key. Keys expire after 24 hours. */
      var pendingIdem = null;
      function resetIdem(){
        pendingIdem = null;
        try { localStorage.removeItem("vb_idem_v1"); } catch(e){}
      }
      function idemSig(d){
        var items = activeItems().map(function(it){
          return String(it.id) + "x" + it.qty + ":" + (it.size || "") + ":" + (it.colour_hex || it.colour || "");
        }).sort().join(",");
        return [items, (d && d.phone) || "", (d && d.district) || "",
          appliedCoupon ? appliedCoupon.code : ""].join("|");
      }
      function newIdemKey(){
        var rand = "";
        try {
          var buf = new Uint8Array(12);
          (window.crypto || {}).getRandomValues(buf);
          rand = Array.prototype.map.call(buf, function(b){ return ("0" + b.toString(16)).slice(-2); }).join("");
        } catch(e){ rand = Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 8); }
        return "vb-" + Date.now().toString(36) + "-" + rand;
      }
      function idemKey(d){
        var sig = idemSig(d);
        if (pendingIdem && pendingIdem.sig === sig) return pendingIdem.key;
        var saved = lsGet("vb_idem_v1", null);
        if (saved && saved.key && saved.sig === sig && saved.ts &&
            Date.now() - saved.ts < 24 * 60 * 60 * 1000){
          pendingIdem = saved;
          return saved.key;
        }
        pendingIdem = { key: newIdemKey(), sig: sig, ts: Date.now() };
        lsSet("vb_idem_v1", pendingIdem);
        return pendingIdem.key;
      }
      function buildOrder(id, d, sub, del, tot, status, server){
        return {
          id: id, date: new Date().toISOString(),
          items: activeItems().map(sanitizeItem).filter(Boolean).map(function(it){
            var pr = prodById(it.id);
            return { id: pr.id, name_bn: pr.name_bn, name_en: pr.name_en, price: pr.price, qty: it.qty, v: it.v, size: it.size || "", colour_bn: it.colour_bn || "", colour_en: it.colour || "", colour: it.colour || "", colour_hex: it.colour_hex || "" };
          }),
          subtotal: sub, delivery: del, total: tot,
          discount: Math.max(0, sub + del - tot),
          coupon_code: appliedCoupon ? appliedCoupon.code : "",
          payment_method: (d && d.payment_method) || "cod",
          idempotency_key: pendingIdem ? pendingIdem.key : "",
          customer: d, status: status, server: !!server,
          email: d.email || "", email_status: d.email ? "sending" : "none"
        };
      }
      function serverPlaceOrder(d, done){
        /* Signed in: send the customer's own token so the server can
           verify it and attach the order to the account
           (orders.user_id). Refresh first if it is about to expire;
           guests keep the anonymous path exactly as before. */
        var fresh = (typeof ensureCustFresh === "function")
          ? ensureCustFresh() : Promise.resolve(null);
        fresh.then(function(token){ serverPlaceOrderWithToken(d, done, token); },
          function(){ serverPlaceOrderWithToken(d, done, null); });
      }
      function serverPlaceOrderWithToken(d, done, custTok){
        var del = deliveryChargeFor(d.district);
        var qSnap = (typeof currentServerQuote === "function") ? currentServerQuote() : null;
        var payload = {
          idempotency_key: idemKey(d),
          source: "storefront",
          /* Server quote snapshot for reconciliation only — the server
             recomputes every amount and never trusts these numbers. */
          quote: qSnap ? { subtotal: qSnap.subtotal, discount: qSnap.discount,
            delivery_charge: qSnap.delivery_charge, total: qSnap.total } : null,
          address_id: (typeof selectedAddressId !== "undefined" && selectedAddressId) ? selectedAddressId : null,
          items: activeItems().map(sanitizeItem).filter(Boolean).map(function(it){
            var pr = prodById(it.id);
            var variantParts = [it.colour || "", it.size || ""].filter(Boolean);
            return { product_id: pr.id, name: pr.name_en, colour: it.colour || "", size: it.size || "", variant: variantParts.join(" / "), quantity: it.qty, unit_price: pr.price };
          }),
          customer: { name: d.name, phone: d.phone, email: d.email || "" },
          email: d.email || "",
          customer_email: d.email || "",
          user_id: (custTok && custUser && custUser.id) || null,
          customer_id: (custTok && custUser && custUser.id) || null,
          district: d.district, area: d.area, thana: d.area, upazila: d.area, address: d.address,
          landmark: d.landmark || "", note: d.note || "",
          delivery_zone: isHomeDistrict(d.district) ? "home_district" : "other_district",
          delivery_charge: del,
          payment_method: d.payment_method || "cod",
          coupon_code: appliedCoupon ? appliedCoupon.code : null,
          coupon: appliedCoupon ? { code: appliedCoupon.code, type: appliedCoupon.type, value: appliedCoupon.value } : null,
          discount: couponDiscountFor(activeSubtotal()),
          discount_amount: couponDiscountFor(activeSubtotal()),
          subtotal: activeSubtotal(),
          language: lang
        };
        osFetch("/create-order", payload, custTok || undefined)
        .then(function(r){
          /* Token rejected (expired between check and send): refresh
             once and resend the SAME payload/idempotency key, so the
             server can never create a duplicate from the retry. */
          if (r.status === 401 && custTok &&
              typeof refreshCustSession === "function"){
            return refreshCustSession().then(function(ok){
              if (!ok || !custToken) return r;
              payload.user_id = (custUser && custUser.id) || null;
              payload.customer_id = payload.user_id;
              return osFetch("/create-order", payload, custToken);
            });
          }
          return r;
        })
        .then(function(r){
          if (r.netErr) return done(null, "__BACKEND_NOT_READY__");
          if (!r.ok){
            /* 404 = Edge Function / schema not deployed yet -> WhatsApp fallback, never lose the order. */
            if (r.status === 404) return done(null, "__BACKEND_NOT_READY__");
            var msg = String(r.data.error || r.data.message || "");
            var code = String(r.data.code || r.data.error_code || "").toUpperCase();
            if (/PHONE_OTP_REQUIRED/.test(msg)) return done(null, "__PHONE_OTP__");
            if (/not found|function.*not|does not exist/i.test(msg)) return done(null, "__BACKEND_NOT_READY__");
            if (r.status === 429 || code === "RATE_LIMITED")
              return done(null, L("একটু বেশি চেষ্টা হয়ে গেছে — কিছুক্ষণ অপেক্ষা করে আবার অর্ডার করুন।",
                "Too many attempts — please wait a little, then place the order again."));
            if (code === "INSUFFICIENT_STOCK" || /stock/i.test(msg)) return done(null, s("err_stock"));
            if (code === "COUPON_INVALID" || /coupon/i.test(msg))
              return done(null, L("কুপনটি এখন আর কার্যকর নয় — কুপন সরিয়ে আবার অর্ডার করুন।",
                "This coupon is no longer valid — remove it and place the order again."));
            if (code === "VALIDATION" || /phone|valid/i.test(msg)) return done(null, s("err_validation"));
            return done(null, s("err_server"));
          }
          var sub = typeof r.data.subtotal === "number" ? r.data.subtotal : activeSubtotal();
          var dch = typeof r.data.delivery_charge === "number" ? r.data.delivery_charge : del;
          var tot = typeof r.data.total === "number" ? r.data.total : (typeof r.data.total_amount === "number" ? r.data.total_amount : sub + dch);
          var code = r.data.order_code || r.data.order_id || r.data.code || genOrderId();
          var placed = buildOrder(code, d, sub, dch, tot, normStatus({ status: r.data.status || "Pending" }), true);
          /* Idempotent replay: the server returned the original order for
             this key — that is success, never a second order. */
          if (r.data.duplicate === true || r.data.idempotent_replay === true) placed.duplicate = true;
          if (r.data.email_sent === true || r.data.email_status === "sent") placed.email_status = "sent";
          done(placed, null);
        })
        .catch(function(){ done(null, "__BACKEND_NOT_READY__"); });
      }
      function setPlacing(on){
        var btn = document.getElementById("checkoutBtn");
        btn.disabled = !!on;
        var sp = btn.querySelector("span");
        if (sp) sp.textContent = on ? s("placing") : s("place_order");
      }

      /* ---------- track order ---------- */
      var trackState = null;
      function openTrack(){ closeCart(); closeWish(); closeOrders(); closeAdmin(); closeAccount(); document.getElementById("trackDrawer").classList.add("show"); renderTrackResult(); syncOverlay(); }
      function closeTrack(){ document.getElementById("trackDrawer").classList.remove("show"); syncOverlay(); }
      function trackResultHTML(o, source){
        var st = normStatus(o);
        var itemsHtml = (o.items || []).map(function(it){
          return esc(lang === "bn" ? (it.name_bn || it.name || "") : (it.name_en || it.name || "")) + " × " + bnDigits(it.qty || 1);
        }).join("<br>");
        return '<div class="order-card"><span class="oid">' + esc(o.id) + '</span>' +
          (o.date || o.created_at ? ' <span class="odate">· ' + fmtDate(o.date || o.created_at) + '</span>' : '') +
          '<br><span class="ostatus">' + s("status_lbl") + ': ' + statusLabel(st) + '</span>' + timelineHTML(st) +
          (itemsHtml ? '<p class="oitems">' + itemsHtml + '</p>' : '') +
          (o.total ? '<p class="ototal">' + s("total") + ": " + taka(o.total) + " (" + s("cod_title") + ')</p>' : '') +
          (source === "local" ? '<p class="track-hint">' + s("track_local_note") + '</p>' : '') +
          '<div class="oactions"><button type="button" class="mini-btn" id="trackInvoice">' + s("invoice_btn") + '</button>' +
          '<button type="button" class="mini-btn" id="trackInvoicePdf">' + s("invoice_pdf_btn") + '</button></div></div>';
      }
      var trackSetupPending = false;
      function renderTrackResult(){
        var el = document.getElementById("trackResult");
        var html = "";
        if (trackSetupPending) html += '<div style="margin-top:1rem;padding:.85rem .95rem;border:1px solid var(--border);border-radius:6px;background:var(--bg-soft);line-height:1.7;font-size:.93rem"><strong style="display:block;font-family:var(--font-display);font-size:1.05rem;color:var(--ink-soft);margin-bottom:.3rem">' + s("setup_pending_title") + '</strong>' + s("track_setup_pending") + '</div>';
        if (trackState) html += trackResultHTML(trackState.order, trackState.source);
        el.innerHTML = html;
        var ti = document.getElementById("trackInvoice");
        if (ti) ti.addEventListener("click", function(){ if (trackState) openInvoice(trackState.order); });
        var tp = document.getElementById("trackInvoicePdf");
        if (tp) tp.addEventListener("click", function(){ if (trackState) downloadInvoicePDF(trackState.order, this); });
      }
      function findLocalOrder(id, phone){
        for (var i = 0; i < orders.length; i++){
          if (orders[i].id.toLowerCase() === id.toLowerCase() && orders[i].customer && normalizePhone(orders[i].customer.phone) === phone) return orders[i];
        }
        return null;
      }
      function doTrack(){
        var id = document.getElementById("tOrderId").value.trim();
        var phone = normalizePhone(document.getElementById("tPhone").value);
        var err = document.getElementById("trackErr");
        err.style.display = "none"; trackState = null; trackSetupPending = false; renderTrackResult();
        if (!id || !validPhone(phone)){ err.textContent = s("track_err_input"); err.style.display = "block"; return; }
        if (osConfigured()){
          var btn = document.getElementById("trackBtn");
          btn.disabled = true; btn.textContent = s("track_searching");
          osFetch("/track-order", { order_id: id, phone: phone })
          .then(function(r){
            btn.disabled = false; btn.textContent = s("track_btn");
            if (r.netErr) r = { ok: false, status: 404, data: {} };
            if (r.status === 404){
              /* Function not deployed yet — friendly setup notice + local-device fallback. */
              trackSetupPending = true;
              var lf = findLocalOrder(id, phone);
              if (lf) trackState = { order: lf, source: "local" };
              renderTrackResult();
              return;
            }
            var o = r.data.order || r.data;
            if (r.ok && o && (o.order_code || o.id || o.status)){
              trackState = { order: Object.assign({}, o, { id: o.order_code || o.id, items: o.items || o.order_items || [], total: (typeof o.total === "number" ? o.total : o.total_amount), customer: o.customer || { name: o.customer_name || "", phone: o.customer_phone || o.phone || phone, email: o.customer_email || o.email || "", address: o.address || "", area: o.area || "", district: o.district || "", landmark: o.landmark || "", note: o.note || "" } }), source: "server" };
              renderTrackResult();
            } else { err.textContent = s("track_notfound"); err.style.display = "block"; }
          })
          .catch(function(){
            btn.disabled = false; btn.textContent = s("track_btn");
            trackSetupPending = true;
            var lf2 = findLocalOrder(id, phone);
            if (lf2) trackState = { order: lf2, source: "local" };
            renderTrackResult();
          });
          return;
        }
        var found = findLocalOrder(id, phone);
        if (!found){ err.textContent = s("track_notfound"); err.style.display = "block"; return; }
        trackState = { order: found, source: "local" };
        renderTrackResult();
      }

      /* ---------- invoice + real client-side PDF ----------
         PDFs are rendered from the same HTML the customer sees, with
         Hind Siliguri already loaded in the page, then captured to an
         A4 canvas and saved as a real .pdf file. Rendering Bangla in
         the browser first keeps conjuncts/shaping correct. Wholesale
         cost is never part of an invoice object or document. */
      var invoiceOrder = null;
      var pdfLibPromises = {};
      function pdfLoadScript(src){
        if (pdfLibPromises[src]) return pdfLibPromises[src];
        pdfLibPromises[src] = new Promise(function(resolve, reject){
          var existing = document.querySelector('script[src="' + src + '"]');
          if (existing && existing.getAttribute("data-loaded") === "1"){ resolve(); return; }
          var script = existing || document.createElement("script");
          script.src = src;
          script.async = true;
          script.onload = function(){ script.setAttribute("data-loaded", "1"); resolve(); };
          script.onerror = function(){ delete pdfLibPromises[src]; reject(new Error("PDF library could not be loaded")); };
          if (!existing) document.head.appendChild(script);
        });
        return pdfLibPromises[src];
      }
      function pdfEnsureLibs(){
        return Promise.all([
          pdfLoadScript("assets/js/vendor-html2canvas.min.js"),
          pdfLoadScript("assets/js/vendor-jspdf.umd.min.js")
        ]).then(function(){
          if (!window.html2canvas || !(window.jspdf && window.jspdf.jsPDF)) throw new Error("PDF library unavailable");
        });
      }
      function pdfSafeFilename(name){
        return String(name || "viral-bazar.pdf").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
      }
      function pdfWaitForAssets(root){
        var waits = [];
        if (document.fonts && document.fonts.load){
          waits.push(document.fonts.load('400 16px "Hind Siliguri"'));
          waits.push(document.fonts.load('600 16px "Hind Siliguri"'));
          waits.push(document.fonts.load('700 16px "Hind Siliguri"'));
          waits.push(document.fonts.load('600 16px "Inter"'));
          if (document.fonts.ready) waits.push(document.fonts.ready);
        }
        root.querySelectorAll("img").forEach(function(img){
          if (img.complete && img.naturalWidth) return;
          waits.push(new Promise(function(resolve){
            img.onload = resolve;
            img.onerror = resolve;
            setTimeout(resolve, 4000);
          }));
        });
        return Promise.all(waits).then(function(){
          return new Promise(function(resolve){ requestAnimationFrame(function(){ requestAnimationFrame(resolve); }); });
        });
      }
      function downloadHTMLAsPDF(html, filename, btn){
        var originalText = btn ? btn.textContent : "";
        if (btn){ btn.disabled = true; btn.textContent = L("PDF তৈরি হচ্ছে…", "Preparing PDF…"); }
        var host = document.createElement("div");
        host.setAttribute("aria-hidden", "true");
        host.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;background:#fff;z-index:-1;pointer-events:none";
        host.innerHTML = '<div class="pdf-sheet">' + html + '</div>';
        document.body.appendChild(host);
        function cleanup(){
          host.remove();
          if (btn){ btn.disabled = false; btn.textContent = originalText; }
        }
        return pdfEnsureLibs()
          .then(function(){ return pdfWaitForAssets(host); })
          .then(function(){
            return window.html2canvas(host.firstElementChild, {
              scale: 2,
              backgroundColor: "#ffffff",
              useCORS: true,
              logging: false,
              windowWidth: 794
            });
          })
          .then(function(canvas){
            var JsPDF = window.jspdf.jsPDF;
            var pdf = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
            var pageW = 210, pageH = 297;
            var imgH = canvas.height * pageW / canvas.width;
            var imgData = canvas.toDataURL("image/jpeg", 0.96);
            var y = 0, page = 0;
            while (y < imgH - 0.5){
              if (page > 0) pdf.addPage();
              pdf.addImage(imgData, "JPEG", 0, -y, pageW, imgH, undefined, "FAST");
              y += pageH;
              page++;
            }
            pdf.save(pdfSafeFilename(filename));
            cleanup();
            showToast(L("PDF ডাউনলোড হয়েছে ✓", "PDF downloaded ✓"));
            return true;
          })
          .catch(function(err){
            cleanup();
            showToast(L("PDF তৈরি করা যায়নি: ", "Could not create the PDF: ") + String((err && err.message) || err || "unknown error"));
            return false;
          });
      }
      function invoiceNum(v, fallback){
        var n = Number(v);
        return isFinite(n) ? n : (fallback || 0);
      }
      function invoiceNormalize(o){
        o = o || {};
        var c = o.customer || {};
        var rawItems = o.items || o.order_items || [];
        var items = rawItems.map(function(it){
          it = it || {};
          var qty = invoiceNum(it.qty != null ? it.qty : it.quantity, 1) || 1;
          var price = invoiceNum(it.price != null ? it.price : it.unit_price, 0);
          return {
            name_bn: it.name_bn || it.name || it.name_en || "",
            name_en: it.name_en || it.name || it.name_bn || "",
            qty: qty,
            price: price,
            size: it.size || "",
            colour_bn: it.colour_bn || "",
            colour_en: it.colour_en || it.colour || it.color || ""
          };
        });
        var itemSubtotal = items.reduce(function(sum, it){ return sum + it.price * it.qty; }, 0);
        var subtotal = o.subtotal != null ? invoiceNum(o.subtotal, itemSubtotal) : itemSubtotal;
        var discount = invoiceNum(o.discount != null ? o.discount : o.discount_amount, 0);
        var fallbackDel = deliveryChargeFor(o.district || c.district) || 0;
        var delivery = o.delivery != null ? invoiceNum(o.delivery, fallbackDel)
          : (o.delivery_charge != null ? invoiceNum(o.delivery_charge, fallbackDel) : fallbackDel);
        var total = o.total != null ? invoiceNum(o.total, 0)
          : (o.total_amount != null ? invoiceNum(o.total_amount, 0) : Math.max(0, subtotal - discount) + delivery);
        return {
          id: o.order_code || o.id || "",
          date: o.date || o.created_at || new Date().toISOString(),
          status: o.status || "Pending",
          items: items,
          subtotal: subtotal,
          discount: discount,
          coupon_code: o.coupon_code || "",
          delivery: delivery,
          total: total,
          customer: {
            name: o.customer_name || c.name || "",
            phone: o.customer_phone || o.phone || c.phone || "",
            email: o.customer_email || o.email || c.email || "",
            address: o.address || c.address || "",
            area: o.area || c.area || "",
            district: o.district || c.district || "",
            landmark: o.landmark || c.landmark || "",
            note: o.note || c.note || ""
          }
        };
      }
      function invoiceHTML(rawOrder){
        var o = invoiceNormalize(rawOrder);
        var c = o.customer;
        var addr = [c.address, c.area, c.district ? districtName(c.district) : ""].filter(Boolean).join(", ");
        if (c.landmark) addr += " (" + c.landmark + ")";
        var rows = o.items.map(function(it){
          var vt = itemVariantText({ colour: it.colour_en || "", colour_bn: it.colour_bn || "", size: it.size || "" });
          var name = lang === "bn" ? (it.name_bn || it.name_en) : (it.name_en || it.name_bn);
          return '<tr><td><strong>' + esc(name) + '</strong>' +
            (vt ? '<span class="inv-variant">' + esc(vt) + '</span>' : '') +
            '</td><td class="num">' + bnDigits(it.qty) + '</td><td class="num">' + taka(it.price) +
            '</td><td class="num"><strong>' + taka(it.price * it.qty) + '</strong></td></tr>';
        }).join("");
        if (!rows) rows = '<tr><td colspan="4">' + L("পণ্যের তথ্য পাওয়া যায়নি", "Item details unavailable") + '</td></tr>';
        return '<div class="inv-head">' +
          '<div class="inv-brand"><img src="assets/img-1.png" alt="Viral Bazar logo" /><div>' +
            '<h3>Viral Bazar</h3><p>WhatsApp: ' + esc(SETTINGS.whatsapp_display) + '<br>' + esc(SETTINGS.facebook) + '</p></div></div>' +
          '<div class="inv-meta"><strong>' + s("invoice_title") + '</strong>' +
            '<p>' + s("order_id_lbl") + ': <b>' + esc(o.id) + '</b><br>' + s("inv_date") + ': ' + fmtDate(o.date) + '</p></div></div>' +
          '<div class="inv-cust"><div><h4>' + s("customer_lbl") + '</h4><p>' +
            (c.name ? '<strong>' + esc(c.name) + '</strong><br>' : '') +
            (c.phone ? esc(c.phone) + '<br>' : '') +
            (c.email ? esc(c.email) + '<br>' : '') +
            (addr ? esc(addr) : '') +
            (c.note ? '<br>' + s("note_lbl") + ': ' + esc(c.note) : '') +
          '</p></div><span class="inv-status">' + statusLabel(normStatus(o)) + '</span></div>' +
          '<table><thead><tr><th>' + s("order_items") + '</th><th class="num">' + s("qty_lbl") + '</th><th class="num">' + s("price_lbl") + '</th><th class="num">' + s("total") + '</th></tr></thead><tbody>' + rows + '</tbody></table>' +
          '<div class="inv-totals">' +
            '<div><span>' + s("subtotal") + '</span><span>' + taka(o.subtotal) + '</span></div>' +
            (o.discount ? '<div><span>' + L("কুপন ছাড়", "Coupon discount") + (o.coupon_code ? " (" + esc(o.coupon_code) + ")" : "") + '</span><span>−' + taka(o.discount) + '</span></div>' : '') +
            '<div><span>' + s("delivery_lbl") + (c.district ? " (" + deliveryZoneLabel(c.district) + ")" : "") + '</span><span>' + taka(o.delivery) + '</span></div>' +
            '<div class="grand"><span>' + s("total") + '</span><span>' + taka(o.total) + '</span></div>' +
          '</div>' +
          '<div class="inv-cod"><span>' + s("pay_on_delivery") + ' (' + s("cod_title") + ')</span><span>' + taka(o.total) + '</span></div>' +
          '<p class="inv-thanks">' + s("inv_thanks") + '<br>WhatsApp: ' + esc(SETTINGS.whatsapp_display) + '</p>';
      }
      function openInvoice(o){
        invoiceOrder = invoiceNormalize(o);
        document.getElementById("invoiceBody").innerHTML = invoiceHTML(invoiceOrder);
        document.getElementById("invoiceWrap").classList.add("show");
        syncDrawerA11y();
      }
      function closeInvoice(){ document.getElementById("invoiceWrap").classList.remove("show"); syncDrawerA11y(); }
      function downloadInvoicePDF(order, btn){
        var o = invoiceNormalize(order || invoiceOrder);
        if (!o.id){ showToast(L("ইনভয়েসের অর্ডার পাওয়া যায়নি", "Invoice order not found")); return Promise.resolve(false); }
        return downloadHTMLAsPDF(invoiceHTML(o), "viral-bazar-invoice-" + String(o.id).replace(/^#/, "") + ".pdf", btn);
      }
      function downloadInvoice(btn){ return downloadInvoicePDF(invoiceOrder, btn); }

