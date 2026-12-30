/* ============================================================
   Viral Bazar — 05-checkout.js
   Drawers, checkout steps, district + thana/upazila search.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- drawers ---------- */
      function anyDrawerOpen(){ return document.getElementById("drawer").classList.contains("show") || document.getElementById("wishDrawer").classList.contains("show") || document.getElementById("ordersDrawer").classList.contains("show") || document.getElementById("trackDrawer").classList.contains("show") || document.getElementById("adminDrawer").classList.contains("show") || document.getElementById("accountDrawer").classList.contains("show"); }
      /* Hidden drawers/modals/sidebar must not be keyboard-focusable
         or exposed to assistive tech while closed. */
      function syncDrawerA11y(){
        [["drawer","show"],["wishDrawer","show"],["ordersDrawer","show"],["trackDrawer","show"],
         ["accountDrawer","show"],["adminDrawer","show"],["confirmWrap","show"],["invoiceWrap","show"],
         ["vbSidebar","open"]].forEach(function(pair){
          var el = document.getElementById(pair[0]); if (!el) return;
          var open = el.classList.contains(pair[1]);
          el.setAttribute("aria-hidden", open ? "false" : "true");
          try { el.inert = !open; } catch(e){}
          if (open) el.removeAttribute("inert"); else el.setAttribute("inert", "");
        });
      }
      function syncOverlay(){
        var open = anyDrawerOpen();
        document.getElementById("overlay").classList.toggle("show", open);
        var pd = document.getElementById("productPage");
        document.body.style.overflow = (open || (pd && !pd.hidden)) ? "hidden" : "";
        syncDrawerA11y();
      }
      function openCart(){ closeWish(); closeOrders(); closeTrack(); closeAdmin(); closeAccount(); document.getElementById("drawer").classList.add("show"); syncOverlay(); }
      function closeCart(){ captureCartLead(false); if (checkoutItems) exitBuyNow(); document.getElementById("drawer").classList.remove("show"); syncOverlay(); }
      function openWish(){ closeCart(); closeOrders(); closeTrack(); closeAdmin(); closeAccount(); renderWish(); document.getElementById("wishDrawer").classList.add("show"); syncOverlay(); }
      function closeWish(){ document.getElementById("wishDrawer").classList.remove("show"); syncOverlay(); }
      function openOrders(){ closeCart(); closeWish(); closeTrack(); closeAdmin(); closeAccount(); renderOrders(); document.getElementById("ordersDrawer").classList.add("show"); syncOverlay(); }
      function closeOrders(){ document.getElementById("ordersDrawer").classList.remove("show"); syncOverlay(); }
      function closeConfirm(){ document.getElementById("confirmWrap").classList.remove("show"); syncDrawerA11y(); }

      /* ---------- checkout steps ---------- */
      function showStep(n){
        if (n > 1 && !activeItems().length) n = 1;
        checkoutStep = n;
        document.getElementById("cartView").style.display = n === 1 ? "block" : "none";
        document.getElementById("detailsView").style.display = n === 2 ? "block" : "none";
        document.getElementById("reviewView").style.display = n === 3 ? "block" : "none";
        document.getElementById("footCart").style.display = n === 1 ? "block" : "none";
        document.getElementById("footDetails").style.display = n === 2 ? "block" : "none";
        document.getElementById("footReview").style.display = n === 3 ? "block" : "none";
        document.getElementById("cartFoot").style.display = activeItems().length ? "block" : "none";
        document.getElementById("drawerTitle").textContent = n === 1 ? s("your_cart") : (n === 2 ? s("checkout_title") : s("confirm_title"));
        document.querySelectorAll("[data-step-ind]").forEach(function(el){
          var i = parseInt(el.getAttribute("data-step-ind"), 10);
          el.classList.toggle("on", i === n); el.classList.toggle("done", i < n);
        });
        if (n === 2){
          prefillCheckoutFromProfile();
          var sig = activeItems().map(function(it){ return it.id + "x" + it.qty; }).join(",");
          if (analyticsState.checkoutSig !== sig){
            analyticsState.checkoutSig = sig;
            vbTrack("InitiateCheckout", cartTrackParams());
          }
          scheduleCartLead();
        }
        if (n === 3){ buildReview(); scheduleCartLead(); }
        else if (typeof vbInlineRemove === "function") vbInlineRemove();
        updateTotals();
        document.querySelector("#drawer .drawer-body").scrollTop = 0;
      }
      function normalizePhone(raw){
        /* Bangla-keyboard digits (০১…) become ASCII first, so a number
           typed in Bangla validates and saves exactly like 01… */
        var bn = "০১২৩৪৫৬৭৮৯";
        var d = String(raw || "").replace(/[০-৯]/g, function(c){ return String(bn.indexOf(c)); })
          .replace(/[^0-9+]/g, "");
        if (d.indexOf("+880") === 0) d = "0" + d.slice(4);
        else if (d.indexOf("880") === 0) d = "0" + d.slice(3);
        return d;
      }
      function validPhone(raw){ return /^01[3-9][0-9]{8}$/.test(normalizePhone(raw)); }
      function districtName(en){ var d = DISTRICTS.filter(function(x){ return x[0] === en; })[0]; return d ? (lang === "bn" ? d[1] : d[0]) : en; }
      /* ---------- checkout district + thana/upazila search (offline) ---------- */
      function locNorm(v){ return String(v || "").toLowerCase().replace(/['’`.-]/g, " ").replace(/\s+/g, " ").trim(); }
      function locMatch(items, q){
        var nq = locNorm(q);
        if (!nq) return items.slice();
        var starts = [], contains = [];
        items.forEach(function(it){
          var en = locNorm(it[0]), bn = String(it[1] || "");
          if (en.indexOf(nq) === 0 || bn.indexOf(String(q).trim()) === 0) starts.push(it);
          else if (en.indexOf(nq) > -1 || bn.indexOf(String(q).trim()) > -1) contains.push(it);
        });
        return starts.concat(contains);
      }
      function locItemHTML(it, kind){
        var primary = lang === "bn" ? it[1] : it[0];
        var secondary = lang === "bn" ? it[0] : it[1];
        return '<button type="button" class="loc-item" role="option" data-loc-kind="' + kind +
          '" data-loc-en="' + esc(it[0]) + '" data-loc-bn="' + esc(it[1]) + '"><span>' + esc(primary) +
          '</span><small>' + esc(secondary) + '</small></button>';
      }
      function paintLocList(kind){
        var isDist = kind === "district";
        var input = document.getElementById(isDist ? "cDistrictSearch" : "cArea");
        var list = document.getElementById(isDist ? "districtList" : "areaList");
        if (!input || !list) return;
        var items;
        if (isDist) items = DISTRICTS;
        else {
          var dist = document.getElementById("cDistrict").value;
          items = dist && UPAZILAS[dist] ? UPAZILAS[dist] : [];
          if (!dist){
            list.innerHTML = '<div class="loc-empty">' + L("আগে উপরে আপনার জেলা বেছে নিন — তারপর সেই জেলার সব থানা/উপজেলা এখানে আসবে।", "Pick your district above first — then all its thanas/upazilas appear here.") + '</div>';
            list.hidden = false; input.setAttribute("aria-expanded", "true"); positionLocList(input, list); return;
          }
        }
        var q = input.value;
        /* When the field already holds the chosen value, show the full list. */
        var chosen = isDist ? document.getElementById("cDistrict").value : (input.getAttribute("data-value") || "");
        if (chosen && (locNorm(q) === locNorm(chosen) || DISTRICTS.concat(items).some(function(it){ return it[0] === chosen && q === it[1]; }))) q = "";
        var found = locMatch(items, q);
        list.innerHTML = found.length
          ? found.map(function(it){ return locItemHTML(it, kind); }).join("")
          : '<div class="loc-empty">' + (isDist
              ? L("এই নামে কোনো জেলা পাওয়া যায়নি — বানান দেখে আবার লিখুন।", "No district matches — check the spelling and try again.")
              : L("এই নামে থানা/উপজেলা পাওয়া যায়নি — তালিকা থেকে বেছে নিন, অথবা নিজের এলাকার নাম লিখে রাখুন।", "No thana/upazila matches — pick from the list, or keep your typed area name.")) + '</div>';
        list.hidden = false; input.setAttribute("aria-expanded", "true"); positionLocList(input, list);
      }
      function positionLocList(input, list){
        try {
          var rect = input.getBoundingClientRect();
          var spaceBelow = window.innerHeight - rect.bottom;
          list.classList.toggle("loc-up", spaceBelow < 290 && rect.top > 290);
        } catch(e){}
      }
      function hideLocList(kind){
        var list = document.getElementById(kind === "district" ? "districtList" : "areaList");
        var input = document.getElementById(kind === "district" ? "cDistrictSearch" : "cArea");
        if (list) list.hidden = true;
        if (input) input.setAttribute("aria-expanded", "false");
      }
      function setDistrictSelection(en, clearArea){
        var hidden = document.getElementById("cDistrict");
        var input = document.getElementById("cDistrictSearch");
        var row = DISTRICTS.filter(function(x){ return x[0] === en; })[0];
        hidden.value = row ? row[0] : "";
        input.value = row ? (lang === "bn" ? row[1] : row[0]) : input.value;
        input.classList.remove("invalid");
        var err = document.getElementById("errDistrict");
        if (err) err.classList.remove("show");
        if (clearArea){
          var area = document.getElementById("cArea");
          area.value = ""; area.removeAttribute("data-value");
        }
        paintLocHints();
        hidden.dispatchEvent(new Event("change", { bubbles: true }));
      }
      function setAreaSelection(en, bn){
        var area = document.getElementById("cArea");
        area.value = lang === "bn" ? bn : en;
        area.setAttribute("data-value", en);
        area.classList.remove("invalid");
        var err = document.getElementById("errArea");
        if (err) err.classList.remove("show");
      }
      function paintLocHints(){
        var dh = document.getElementById("districtHint"), ah = document.getElementById("areaHint");
        var dist = document.getElementById("cDistrict") ? document.getElementById("cDistrict").value : "";
        if (dh) dh.textContent = L("৬৪ জেলা — বাংলা বা English-এ নাম লিখে খুঁজুন, তারপর জেলায় চাপ দিন।", "64 districts — type in English or Bangla, then tap your district.");
        if (ah) ah.textContent = dist
          ? L(districtName(dist) + " জেলার থানা/উপজেলা — নাম লিখে খুঁজুন বা তালিকা থেকে বেছে নিন।", "Thanas/upazilas of " + dist + " — type to search or pick from the list.")
          : L("আগে জেলা বেছে নিন — সেই জেলার থানা/উপজেলা এখানে আসবে।", "Choose your district first — its thanas/upazilas will appear here.");
        var ds = document.getElementById("cDistrictSearch");
        if (ds) ds.placeholder = s("sel_district");
        var ar = document.getElementById("cArea");
        if (ar) ar.placeholder = s("ph_area");
      }
      function syncLocDisplay(){
        var dist = document.getElementById("cDistrict").value;
        if (dist){
          var row = DISTRICTS.filter(function(x){ return x[0] === dist; })[0];
          if (row) document.getElementById("cDistrictSearch").value = lang === "bn" ? row[1] : row[0];
        }
        var area = document.getElementById("cArea");
        var av = area.getAttribute("data-value");
        if (av && dist && UPAZILAS[dist]){
          var arow = UPAZILAS[dist].filter(function(x){ return x[0] === av; })[0];
          if (arow) area.value = lang === "bn" ? arow[1] : arow[0];
        }
        paintLocHints();
      }
      function bindLocSearch(){
        [["district", "cDistrictSearch", "districtList"], ["area", "cArea", "areaList"]].forEach(function(cfg){
          var kind = cfg[0], input = document.getElementById(cfg[1]), list = document.getElementById(cfg[2]);
          if (!input || !list || input.getAttribute("data-loc-bound")) return;
          input.setAttribute("data-loc-bound", "1");
          input.addEventListener("focus", function(){ paintLocList(kind); });
          input.addEventListener("click", function(){ paintLocList(kind); });
          input.addEventListener("input", function(){
            if (kind === "district"){
              var hidden = document.getElementById("cDistrict");
              var exact = DISTRICTS.filter(function(x){ return locNorm(x[0]) === locNorm(input.value) || x[1] === input.value.trim(); })[0];
              if (exact) {
                setDistrictSelection(exact[0], hidden.value !== exact[0]);
                /* Exact typed match = chosen: close the dropdown
                   instead of reopening the full 64-district list
                   over the totals (2026-12-24 glitch fix). Tapping
                   the field again still opens the full list. */
                hideLocList(kind); return;
              }
              else if (hidden.value) { hidden.value = ""; paintLocHints(); paintDeliveryUI(); updateTotals(); }
            } else {
              var dist = document.getElementById("cDistrict").value;
              var items = dist && UPAZILAS[dist] ? UPAZILAS[dist] : [];
              var exactA = items.filter(function(x){ return locNorm(x[0]) === locNorm(input.value) || x[1] === input.value.trim(); })[0];
              if (exactA) { input.setAttribute("data-value", exactA[0]); hideLocList(kind); return; }
              else input.removeAttribute("data-value");
            }
            paintLocList(kind);
          });
          input.addEventListener("keydown", function(e){
            var items = Array.prototype.slice.call(list.querySelectorAll(".loc-item"));
            var idx = items.findIndex(function(el){ return el.classList.contains("active"); });
            if (e.key === "ArrowDown" || e.key === "ArrowUp"){
              e.preventDefault();
              if (list.hidden) paintLocList(kind);
              items = Array.prototype.slice.call(list.querySelectorAll(".loc-item"));
              if (!items.length) return;
              idx = e.key === "ArrowDown" ? Math.min(items.length - 1, idx + 1) : Math.max(0, idx - 1);
              items.forEach(function(el, i){ el.classList.toggle("active", i === idx); });
              items[idx].scrollIntoView({ block: "nearest" });
            } else if (e.key === "Enter"){
              if (!list.hidden && items.length){
                e.preventDefault();
                (items[idx > -1 ? idx : 0]).click();
              }
            } else if (e.key === "Escape"){ hideLocList(kind); }
          });
          input.addEventListener("blur", function(){ setTimeout(function(){ hideLocList(kind); }, 160); });
          list.addEventListener("mousedown", function(e){ e.preventDefault(); });
          list.addEventListener("click", function(e){
            var btn = e.target.closest ? e.target.closest(".loc-item") : null;
            if (!btn) return;
            var en = btn.getAttribute("data-loc-en"), bn = btn.getAttribute("data-loc-bn");
            if (kind === "district"){
              var changed = document.getElementById("cDistrict").value !== en;
              setDistrictSelection(en, changed);
              hideLocList("district");
              document.getElementById("cArea").focus();
              paintLocList("area");
            } else {
              setAreaSelection(en, bn);
              hideLocList("area");
              document.getElementById("cAddr").focus();
            }
          });
        });
        document.addEventListener("click", function(e){
          if (!e.target.closest || !e.target.closest(".loc-wrap")){ hideLocList("district"); hideLocList("area"); }
        });
      }
      function fieldError(inputId, errId, bad, msg){
        var inp = document.getElementById(inputId), err = document.getElementById(errId);
        if (inp) inp.classList.toggle("invalid", !!bad);
        if (err) { err.textContent = bad ? msg : ""; err.classList.toggle("show", !!bad); }
        return !bad;
      }
      function collectDetails(){
        return {
          name: document.getElementById("cName").value.trim().replace(/\s+/g, " "),
          phone: normalizePhone(document.getElementById("cPhone").value),
          email: document.getElementById("cEmail").value.trim().toLowerCase(),
          district: document.getElementById("cDistrict").value,
          area: (document.getElementById("cArea").getAttribute("data-value") || document.getElementById("cArea").value.trim()),
          address: document.getElementById("cAddr").value.trim(),
          landmark: document.getElementById("cLandmark").value.trim(),
          note: document.getElementById("cNote").value.trim(),
          payment_method: (typeof selectedPaymentMethod === "function") ? selectedPaymentMethod() : "cod"
        };
      }
      function validateDetails(focus){
        var d = collectDetails(); var ok = true, firstBad = null;
        function chk(inputId, errId, bad, msg){ var r = fieldError(inputId, errId, bad, msg); if (!r) { ok = false; if (!firstBad) firstBad = inputId; } }
        chk("cName", "errName", d.name.length < 3 || d.name.length > 80 || !/[A-Za-z\u0980-\u09FF]/.test(d.name), s("err_name"));
        chk("cPhone", "errPhone", !validPhone(d.phone), s("err_phone"));
        chk("cEmail", "errEmail", !!d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email), s("err_email"));
        chk("cDistrictSearch", "errDistrict", !d.district || !DISTRICTS.some(function(x){ return x[0] === d.district; }), s("err_district"));
        chk("cArea", "errArea", d.area.length < 2 || d.area.length > 80, s("err_area"));
        chk("cAddr", "errAddr", d.address.length < 8 || d.address.length > 300, s("err_addr"));
        if (!ok && focus && firstBad) { var el = document.getElementById(firstBad); if (el) el.focus(); }
        return ok ? d : null;
      }
      function orderSummaryHTML(d, showCustomer){
        var rows = activeItems().map(function(it){
          var pr = prodById(it.id);
          var vt = itemVariantText(it);
          return '<div class="sum-item"><span>' + esc(pname(pr)) + '<br><span style="color:var(--muted);font-size:.85rem">' + (it.colour_hex ? '<span class="var-dot" style="background:' + vbSafeHex(it.colour_hex) + '"></span>' : '') + (vt ? esc(vt) + ' · ' : '') + s("qty_lbl") + ' ' + bnDigits(it.qty) + '</span></span><strong>' + taka(pr.price * it.qty) + '</strong></div>';
        }).join("");
        var del = deliveryChargeFor(d ? d.district : "");
        var subT = activeSubtotal(), discT = couponDiscountFor(subT);
        var qT = (typeof currentServerQuote === "function") ? currentServerQuote() : null;
        if (qT){ subT = qT.subtotal; discT = qT.discount; if (del !== null) del = qT.delivery_charge; }
        var grandT = Math.max(0, subT - discT) + (del || 0);
        var html = (checkoutItems ? '<p class="buy-now-note">' + s("buy_now_note") + '</p>' : '') +
          '<div class="sum-box"><p style="margin:0 0 .4rem;font-weight:700">' + s("order_items") + '</p>' + rows +
          '<div class="sr"><span>' + s("subtotal") + '</span><span>' + taka(subT) + '</span></div>' +
          (discT > 0 ? '<div class="sr" style="color:#0b6b4a;font-weight:600"><span>' + L("কুপন ছাড়", "Coupon discount") + " (" + esc(appliedCoupon.code) + ')</span><span>−' + taka(discT) + '</span></div>' : "") +
          '<div class="sr"><span>' + s("delivery_lbl") + (d && d.district ? " (" + deliveryZoneLabel(d.district) + ")" : "") + '</span><span>' + (del === null ? deliveryPickText() : taka(del)) + '</span></div>' +
          '<div class="sr total"><span>' + s("pay_on_delivery") + '</span><span>' + taka(grandT) + '</span></div></div>';
        if (showCustomer && d){
          var addr = d.address + ", " + d.area + ", " + districtName(d.district);
          if (d.landmark) addr += " (" + d.landmark + ")";
          html += '<div class="sum-box"><p style="margin:0 0 .4rem;font-weight:700">' + s("customer_lbl") + '</p>' +
            '<div class="sr"><span>' + s("order_name") + '</span><span>' + esc(d.name) + '</span></div>' +
            '<div class="sr"><span>' + s("order_phone") + '</span><span>' + esc(d.phone) + '</span></div>' +
            (d.email ? '<div class="sr"><span>' + s("email_lbl") + '</span><span>' + esc(d.email) + '</span></div>' : '') +
            '<div class="sr"><span>' + s("order_addr") + '</span><span style="text-align:right;max-width:60%">' + esc(addr) + '</span></div>' +
            (d.note ? '<div class="sr"><span>' + s("note_lbl") + '</span><span style="text-align:right;max-width:60%">' + esc(d.note) + '</span></div>' : '') +
            '<div class="sr"><span>' + s("cod_title") + '</span><span>' + taka(grandT) + '</span></div></div>';
        }
        return html;
      }
      function buildReview(){
        var d = collectDetails();
        document.getElementById("reviewView").innerHTML = orderSummaryHTML(d, true);
        if (typeof vbInlineCheck === "function") vbInlineCheck(d.phone);
        if (typeof scheduleServerQuote === "function") scheduleServerQuote();
      }
      function genOrderId(){
        var id;
        do { id = "VB-" + Math.floor(100000 + Math.random() * 900000); } while (orders.some(function(o){ return o.id === id; }));
        return id;
      }
      function orderWaMessage(o){
        var lines = [s("order_hello"), "", s("order_id_lbl") + ": " + o.id, ""];
        o.items.forEach(function(it){
          var vt = itemVariantText(it);
          lines.push("• " + (lang === "bn" ? it.name_bn : it.name_en) + (vt ? " (" + vt + ")" : "") + " × " + it.qty + " — " + taka(it.price * it.qty));
        });
        lines.push("");
        lines.push(s("subtotal") + ": " + taka(o.subtotal));
        if (o.discount) lines.push(L("কুপন ছাড়", "Coupon discount") + (o.coupon_code ? " (" + o.coupon_code + ")" : "") + ": −" + taka(o.discount));
        lines.push(s("delivery_lbl") + (o.customer && o.customer.district ? " (" + deliveryZoneLabel(o.customer.district) + ")" : "") + ": " + taka(o.delivery));
        lines.push(s("order_total") + ": " + taka(o.total) + " (" + s("cod_title") + ")");
        lines.push("");
        lines.push(s("order_name") + ": " + o.customer.name);
        lines.push(s("order_phone") + ": " + o.customer.phone);
        if (o.customer.email) lines.push(s("email_lbl") + ": " + o.customer.email);
        var addr = o.customer.address + ", " + o.customer.area + ", " + districtName(o.customer.district);
        if (o.customer.landmark) addr += " (" + o.customer.landmark + ")";
        lines.push(s("order_addr") + ": " + addr);
        if (o.customer.note) lines.push(s("note_lbl") + ": " + o.customer.note);
        return lines.join("\n");
      }
      var placingOrder = false;
      function placeOrder(){
        if (placingOrder) return; /* double-tap / double-click guard */
        if (!activeItems().length) { showStep(1); return; }
        var d = validateDetails(true);
        if (!d) { showStep(2); return; }
        var errEl = document.getElementById("orderErr");
        /* Local stock re-check (offline-safe): never send an order the
           known stock cannot fill. The server re-checks atomically. */
        var overStock = activeItems().some(function(it){
          var pr = prodById(it.id), st = pr ? productStock(pr) : null;
          return st !== null && it.qty > st;
        });
        if (overStock){
          if (errEl){ errEl.textContent = s("err_stock"); errEl.style.display = "block"; }
          return;
        }
        placingOrder = true;
        function finish(o){
          placingOrder = false;
          resetIdem(); /* this checkout is done — next order gets a fresh key */
          if (typeof maybeSaveCheckoutAddress === "function") maybeSaveCheckoutAddress(d);
          if (analyticsState.lastPurchaseId !== String(o.id)){
            analyticsState.lastPurchaseId = String(o.id);
            vbTrack("Purchase", cartTrackParams({ value: o.total, transaction_id: String(o.id) }));
          }
          markLeadConverted(o);
          orders.push(o); saveOrders(); updateOrdersBadge(); renderOrders();
          lastOrder = o;
          appliedCoupon = null; lsSet("vb_coupon_v1", null); couponMsgState = null;
          analyticsState.checkoutSig = "";
          if (checkoutItems){ exitBuyNow(); }
          else { cartItems = []; saveCart(); }
          updateCartBadge(); renderCart();
          if (custUser) refreshCustData();
          closeCart(); showStep(1);
          showConfirmation(o);
          if (o.customer && o.customer.email && o.email_status !== "sent") sendOrderEmail(o, "order_confirmation");
        }
        if (osConfigured()){
          if (errEl) errEl.style.display = "none";
          setPlacing(true);
          /* Fresh server quote immediately before ordering: if the server
             says stock cannot fill this cart, stop here with a clear
             message instead of a failed order. A failed quote never
             blocks ordering — create-order verifies everything itself. */
          var quoteReady = (typeof fetchServerQuote === "function")
            ? fetchServerQuote(true) : Promise.resolve(null);
          quoteReady.then(function(q){
            if (q && q.warnings && q.warnings.some(function(w){ return w && w.code === "INSUFFICIENT_STOCK"; })){
              setPlacing(false); placingOrder = false;
              if (errEl){ errEl.textContent = s("err_stock"); errEl.style.display = "block"; }
              updateTotals();
              return;
            }
            serverPlaceOrder(d, function(o, err){
              setPlacing(false);
              if (err === "__BACKEND_NOT_READY__"){
                /* Backend schema/functions not deployed yet — never lose the order:
                   fall back to the WhatsApp flow + local My Orders save. */
                var fDel = deliveryChargeFor(d.district), fSub = activeSubtotal(), fDisc = couponDiscountFor(fSub);
                var localOrder = buildOrder(genOrderId(), d, fSub, fDel, Math.max(0, fSub - fDisc) + fDel, "Pending", false);
                localOrder.fallback = true;
                finish(localOrder);
                return;
              }
              if (err === "__PHONE_OTP__"){
                placingOrder = false;
                vbPhoneOtp(d.phone, function(){ document.getElementById("checkoutBtn").click(); });
                return;
              }
              if (err){ placingOrder = false; if (errEl) { errEl.textContent = err; errEl.style.display = "block"; } return; }
              finish(o);
            });
          });
          return;
        }
        var del = deliveryChargeFor(d.district), sub = activeSubtotal(), disc = couponDiscountFor(sub);
        finish(buildOrder(genOrderId(), d, sub, del, Math.max(0, sub - disc) + del, "Pending", false));
      }
      function emailStatusHTML(o){
        var email = (o.customer && o.customer.email) || o.email || "";
        if (!email) return "";
        var inner;
        if (o.email_status === "sent") inner = "✓ " + s("email_sent") + "<strong>" + esc(email) + "</strong>";
        else if (o.email_status === "failed") inner = o.server ? s("email_failed") : s("email_failed_wa");
        else inner = s("email_sending");
        return '<p class="confirm-email" id="confirmEmailStatus" role="status">' + inner + '</p>';
      }
      function updateConfirmEmail(o){
        var el = document.getElementById("confirmEmailStatus");
        if (el && lastOrder && String(lastOrder.id) === String(o.id)) el.outerHTML = emailStatusHTML(o);
      }
      /* Confirmation email is sent server-side only (Resend key lives in
         Supabase secrets, never in this page). Status is reported honestly:
         "sent" only when the function confirms it. */
      function sendOrderEmail(o, kind){
        var email = (o.customer && o.customer.email) || o.email || "";
        if (!email || !osConfigured()) return;
        o.email_status = "sending"; updateConfirmEmail(o); saveOrders();
        osFetch("/send-order-email", {
          order_id: o.id, email: email, type: kind || "order_confirmation",
          customer_name: o.customer ? o.customer.name : "", phone: o.customer ? o.customer.phone : "",
          status: o.status, subtotal: o.subtotal, delivery_charge: o.delivery, total: o.total,
          items: (o.items || []).map(function(it){
            return { product_id: it.id, name: it.name_en, colour: it.colour_en, size: it.size || "", quantity: it.qty, unit_price: it.price };
          })
        })
        .then(function(r){
          var sent = !!(r.ok && !(r.data && (r.data.sent === false || r.data.email_sent === false || r.data.error)));
          o.email_status = sent ? "sent" : "failed";
          if (!sent) o.email_error = String((r.data && (r.data.error || r.data.message)) || ("HTTP " + (r.status || 0)));
          saveOrders(); updateConfirmEmail(o); renderOrders();
        })
        .catch(function(){
          o.email_status = "failed"; saveOrders(); updateConfirmEmail(o); renderOrders();
        });
      }
      function showConfirmation(o){
        var waUrl = waLink(SETTINGS.whatsapp, orderWaMessage(o));
        var itemsHtml = o.items.map(function(it){
          return '<div class="sum-item"><span>' + esc(lang === "bn" ? it.name_bn : it.name_en) + ' × ' + bnDigits(it.qty) + '</span><strong>' + taka(it.price * it.qty) + '</strong></div>';
        }).join("");
        document.getElementById("confirmBody").innerHTML =
          '<div class="confirm-check"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>' +
          '<h3>' + (o.fallback ? L("WhatsApp-এ পাঠালেই অর্ডার সম্পূর্ণ হবে", "Send on WhatsApp to complete your order") : s("order_placed")) + '</h3>' +
          '<p style="margin:.5rem 0 0;color:var(--muted);line-height:1.7">' + (o.server ? s("order_placed_sub2") : s("order_placed_sub")) + '</p>' +
          (o.fallback ? '<p style="margin:.7rem 0 0;padding:.7rem .85rem;border:1px solid var(--border);border-radius:6px;background:var(--bg-soft);line-height:1.7;font-size:.93rem">' + s("order_fallback_note") + '</p>' : '') +
          emailStatusHTML(o) +
          '<p style="margin:1rem 0 0"><strong>' + s("order_id_lbl") + ':</strong> <span style="font-family:var(--font-display);font-size:1.15rem;font-weight:700;color:var(--accent)">' + esc(o.id) + '</span></p>' +
          '<div class="sum-box">' + itemsHtml +
          (o.discount ? '<div class="sr" style="color:#0b6b4a;font-weight:600"><span>' + L("কুপন ছাড়", "Coupon discount") + (o.coupon_code ? " (" + esc(o.coupon_code) + ")" : "") + '</span><span>−' + taka(o.discount) + '</span></div>' : "") +
          '<div class="sr"><span>' + s("delivery_lbl") + (o.customer && o.customer.district ? " (" + deliveryZoneLabel(o.customer.district) + ")" : "") + '</span><span>' + taka(o.delivery) + '</span></div>' +
          '<div class="sr total"><span>' + s("pay_on_delivery") + '</span><span>' + taka(o.total) + '</span></div></div>' +
          '<div class="confirm-actions">' +
          '<button type="button" class="btn btn-primary" id="confirmInvoice">' + s("invoice_btn") + '</button>' +
          '<button type="button" class="btn btn-outline" id="confirmInvoicePdf">' + s("invoice_pdf_btn") + '</button>' +
          '<a class="btn" style="background:var(--wa);color:#fff" href="' + esc(vbSafeUrl(waUrl)) + '" target="_blank" rel="noreferrer">' + s("send_wa") + '</a>' +
          '<a class="btn btn-outline" href="tel:+8801325252615">' + s("call_us") + ': ' + esc(SETTINGS.whatsapp_display) + '</a>' +
          '<button type="button" class="btn btn-primary" id="confirmContinue">' + s("continue_shopping") + '</button></div>';
        document.getElementById("confirmWrap").classList.add("show"); syncDrawerA11y();
        document.getElementById("confirmContinue").addEventListener("click", closeConfirm);
        document.getElementById("confirmInvoice").addEventListener("click", function(){ openInvoice(o); });
        document.getElementById("confirmInvoicePdf").addEventListener("click", function(){ downloadInvoicePDF(o, this); });
      }

