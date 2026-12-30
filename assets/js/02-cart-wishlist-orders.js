/* ============================================================
   Viral Bazar — 02-cart-wishlist-orders.js
   Stock/sizes/gallery helpers, persistent state, cart, wishlist, orders, toast.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- stock, sizes, gallery ---------- */
      function prodOver(id){ var over = lsGet("vb_prod_over", {}); return (over && over[id]) || {}; }
      function productStock(p){
        if (!p) return 0;
        if (typeof p.stock === "number" && isFinite(p.stock)) return Math.max(0, p.stock);
        var o = prodOver(p.id);
        if (typeof o.stock === "number") return Math.max(0, o.stock);
        return p.in_stock ? null : 0; /* null = in stock, exact count unknown */
      }
      function stockInfo(p){
        var n = productStock(p);
        if (!p.in_stock || n === 0) return { n: 0, cls: "no", label: s("pd_out_stock"), short: s("out_of_stock") };
        if (n !== null && n <= 5) return { n: n, cls: "low", label: s("pd_low_stock") + bnDigits(n) + " " + s("pd_left"), short: s("pd_low_stock") + bnDigits(n) + " " + s("pd_left") };
        if (n !== null) return { n: n, cls: "ok", label: s("pd_in_stock") + " · " + bnDigits(n) + " " + s("pd_available"), short: s("pd_in_stock") + " · " + bnDigits(n) };
        return { n: null, cls: "ok", label: s("pd_in_stock"), short: s("pd_in_stock") };
      }
      function parseSizes(v){
        if (Array.isArray(v)) return v.map(function(x){ return String(x && typeof x === "object" ? (x.size || x.label || x.name || x.value || "") : x).trim(); }).filter(Boolean);
        if (typeof v === "string" && v.trim()) return v.split(/[,/|]/).map(function(x){ return x.trim(); }).filter(Boolean);
        return [];
      }
      function productSizes(p){
        if (!p) return [];
        var own = parseSizes(p.sizes || p.size_options);
        if (own.length) return own;
        var vr = variantRows(p);
        if (vr){ var vs = parseSizes(vr.sizes || vr.size_options); if (vs.length) return vs; }
        if (Array.isArray(p.variants)){
          var seen = [], out = [];
          p.variants.forEach(function(x){
            var sz = x && typeof x === "object" ? String(x.size || "").trim() : "";
            if (sz && seen.indexOf(sz) < 0){ seen.push(sz); out.push(sz); }
          });
          return out;
        }
        return [];
      }
      function defaultSize(p){ var sz = productSizes(p); if (!sz.length) return ""; return sz.indexOf("M") > -1 ? "M" : sz[Math.min(1, sz.length - 1)]; }
      function productCardImage(p){
        if (!p) return "";
        var raw = p.img || p.image_url || "";
        /* A freshly auto-optimized upload wins even for a known SKU
           (Hasan replaced the photo); the card is its 600px twin. */
        if (vbIsUploadedProductImage(raw)) return vbProductCardUrl(raw);
        return localProductImageForSku(p.sku || p.id, false) ||
          preferLocalProductImage(raw, false);
      }
      function productFullImage(p){
        if (!p) return "";
        var raw = p.img || p.image_url || "";
        if (vbIsUploadedProductImage(raw)) return vbProductFullUrl(raw);
        return localProductImageForSku(p.sku || p.id, true) ||
          p.img_full || preferLocalProductImage(raw, true);
      }
      function productImages(p){
        var imgs = [], main = productFullImage(p), card = productCardImage(p);
        if (main) imgs.push(main);
        if (Array.isArray(p.images)) p.images.forEach(function(im){
          var u = typeof im === "object" && im ? (im.url || im.image_url || im.src || "") : im;
          /* The known SKU's Storage copy and 600px card copy are the
             same photo as the local full image — never load them as
             extra gallery thumbnails. Genuine extra gallery photos
             (including future admin uploads) are preserved. */
          if (!u || u === card || u === main) return;
          /* The 600px card twin of an uploaded main photo is the
             same photo, not an extra gallery image. */
          if (vbIsUploadedProductImage(u) && vbProductFullUrl(u) === main) return;
          if (localProductImageForSku(p.sku || p.id, true) &&
              localProductImageForUrl(u, true) === main) return;
          if (imgs.indexOf(u) < 0) imgs.push(u);
        });
        return imgs.length ? imgs : [main || card || ""];
      }

      /* ---------- persistent state ---------- */
      function lsGet(k, fb){ try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch(e){ return fb; } }
      function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
      var cartItems = lsGet("vb_cart_v2", []);
      if (!Array.isArray(cartItems)) cartItems = [];
      cartItems = cartItems.filter(function(it){ var pr = prodById(it.id); return pr && pr.in_stock && it.qty > 0; });
      var wishArr = lsGet("vb_wishlist_v2", []);
      var wishlist = {}; wishArr.forEach(function(id){ wishlist[id] = true; });
      var orders = lsGet("vb_orders_v1", []);
      if (!Array.isArray(orders)) orders = [];
      var activeCat = "all";
      var searchQuery = "";
      var sortMode = "featured";
      var checkoutStep = 1;
      var lastOrder = null;

      function variantHex(p, v){ var cols = productColours(p); var c = cols[v] || cols[0]; return c ? (c.hex || "") : ""; }
      function variantLabel(p, v){ var cols = productColours(p); if (!cols.length) return ""; return s("colour") + ": " + colourLabelOf(cols[v] || cols[0]); }
      /* Resolve a requested variant/size against the product's REAL
         options. Anything the product does not offer becomes empty,
         so invented size/colour can never reach cart or checkout. */
      function resolveVariant(pr, variant, size){
        var cols = productColours(pr), sizes = productSizes(pr);
        var idx = (typeof variant === "number" && variant >= 0 && variant < cols.length) ? variant
          : ((swatchSel[pr.id] || 0) < cols.length ? (swatchSel[pr.id] || 0) : 0);
        var c = cols.length ? cols[idx] : null;
        var sz = sizes.length ? (sizes.indexOf(size) > -1 ? size : defaultSize(pr)) : "";
        return { v: cols.length ? idx : 0, size: sz,
          colour: c ? c.name_en : "", colour_bn: c ? c.name_bn : "", colour_hex: c ? (c.hex || "") : "" };
      }
      function itemVariantText(it){
        var parts = [];
        var cname = lang === "bn" ? (it.colour_bn || it.colour || "") : (it.colour || it.colour_bn || "");
        if (cname) parts.push(s("colour") + ": " + cname);
        if (it.size) parts.push(s("size_lbl") + ": " + it.size);
        return parts.join(" · ");
      }
      function sanitizeItem(it){
        var pr = prodById(it.id); if (!pr) return null;
        var cols = productColours(pr), sizes = productSizes(pr);
        var c = null;
        if (cols.length){
          c = cols.filter(function(x){ return (it.colour_hex && x.hex === it.colour_hex) || (it.colour && x.name_en === it.colour); })[0]
            || cols[it.v] || cols[0];
        }
        return { id: pr.id, v: c ? cols.indexOf(c) : 0, qty: Math.max(1, parseInt(it.qty, 10) || 1),
          size: sizes.length && sizes.indexOf(it.size) > -1 ? it.size : (sizes.length ? defaultSize(pr) : ""),
          colour: c ? c.name_en : "", colour_bn: c ? c.name_bn : "", colour_hex: c ? (c.hex || "") : "" };
      }
      /* Order Now isolation: checkoutItems holds the single buy-now
         item; null means normal cart checkout. The cart is never
         touched by a buy-now order. */
      var checkoutItems = null;
      function activeItems(){ return checkoutItems || cartItems; }
      function itemsSubtotal(items){ return items.reduce(function(sum, it){ var pr = prodById(it.id); return sum + (pr ? pr.price * it.qty : 0); }, 0); }
      function activeSubtotal(){ return itemsSubtotal(activeItems()); }
      function exitBuyNow(){ checkoutItems = null; resetIdem(); }
      function stockCapToast(pr){
        var n = productStock(pr);
        showToast(n !== null ? (s("stock_cap_n") + bnDigits(n) + s("stock_cap_left")) : s("stock_cap"));
      }
      function cartQtyFor(id){ return cartItems.reduce(function(n, it){ return String(it.id) === String(id) ? n + it.qty : n; }, 0); }
      function saveCart(){
        lsSet("vb_cart_v2", cartItems.concat(
          (typeof vbPendingCart !== "undefined" && Array.isArray(vbPendingCart)) ? vbPendingCart : []));
        resetIdem();
        /* Signed in: mirror to the account (debounced, in 09). */
        if (typeof scheduleWishCartPush === "function") scheduleWishCartPush();
      }
      function saveWish(){
        lsSet("vb_wishlist_v2", Object.keys(wishlist).map(function(k){ return /^\d+$/.test(k) ? Number(k) : k; }));
        if (typeof scheduleWishCartPush === "function") scheduleWishCartPush();
      }
      function saveOrders(){ lsSet("vb_orders_v1", orders); }

      /* ---------- cart ---------- */
      function cartCountTotal(){ return cartItems.reduce(function(n, it){ return n + it.qty; }, 0); }
      function cartSubtotal(){ return itemsSubtotal(cartItems); }
      function findCartIdx(id, v, size, colourKey){
        for (var i = 0; i < cartItems.length; i++){
          var it = cartItems[i];
          if (String(it.id) === String(id) && (it.size || "") === (size || "") &&
              ((it.colour_hex || it.colour || "") === (colourKey || ""))) return i;
        }
        return -1;
      }
      function addToCart(id, qty, variant, silent, size, opts){
        var pr = prodById(id); if (!pr || !pr.in_stock) return false;
        var want = Math.max(1, parseInt(qty, 10) || 1);
        var rv = resolveVariant(pr, variant, size);
        if (opts && (opts.colour || opts.colour_hex)){
          var cols = productColours(pr);
          var match = cols.filter(function(x){ return (opts.colour_hex && x.hex === opts.colour_hex) || (opts.colour && x.name_en === opts.colour); })[0];
          if (match){ rv.v = cols.indexOf(match); rv.colour = match.name_en; rv.colour_bn = match.name_bn; rv.colour_hex = match.hex || ""; }
        }
        /* Stock cap: total in cart for this product (all variants)
           must never exceed known stock. */
        var stock = productStock(pr);
        if (stock !== null){
          var room = stock - cartQtyFor(pr.id);
          if (room <= 0){ stockCapToast(pr); return false; }
          if (want > room){ want = room; stockCapToast(pr); }
        }
        var idx = findCartIdx(pr.id, rv.v, rv.size, rv.colour_hex || rv.colour);
        if (idx > -1) cartItems[idx].qty += want;
        else cartItems.push({ id: pr.id, v: rv.v, qty: want, size: rv.size, colour: rv.colour, colour_bn: rv.colour_bn, colour_hex: rv.colour_hex });
        leadOrderPlaced = false;
        saveCart(); updateCartBadge(); renderCart();
        vbTrack("AddToCart", { currency: "BDT", value: pr.price * want,
          content_ids: [String(pr.id)], content_type: "product",
          contents: [{ id: String(pr.id), name: pr.name_en, quantity: want, item_price: pr.price }] });
        if (!silent) showToast(s("added"));
        return true;
      }
      function setQtyAt(idx, qty){
        if (idx < 0 || idx >= cartItems.length) return;
        if (qty <= 0) { cartItems.splice(idx, 1); showToast(s("removed")); }
        else {
          var it = cartItems[idx], pr = prodById(it.id);
          var stock = pr ? productStock(pr) : null;
          if (stock !== null){
            var others = cartQtyFor(it.id) - it.qty;
            var cap = Math.max(1, stock - others);
            if (qty > cap){ qty = cap; if (pr) stockCapToast(pr); }
          }
          it.qty = qty;
        }
        saveCart(); updateCartBadge(); renderCart();
      }
      function clearCart(){ cartItems = []; saveCart(); updateCartBadge(); renderCart(); showToast(s("cart_cleared")); }
      function updateCartBadge(){
        var n = cartCountTotal(), el = document.getElementById("cartCount");
        el.textContent = bnDigits(n); el.style.display = n > 0 ? "flex" : "none";
        if (typeof syncAccountLive === "function") syncAccountLive();
      }
      /* Delivery charge depends on the customer's district
         (Steadfast zone rates for a standard parcel picked up in
         Barishal): Barishal district = home rate, every other
         district = other rate. Admin can edit both rates in shop
         settings (delivery_charge_home_district /
         delivery_charge_other_district); defaults ৳60 / ৳135.
         No fixed charge is featured anywhere else on the site —
         it is only calculated here, at checkout. */
      function deliveryRate(v, fallback){
        var n = Number(v);
        return isFinite(n) && n >= 0 ? n : fallback;
      }
      function deliveryHomeCharge(){ return deliveryRate(SETTINGS.delivery_charge_home_district, 60); }
      function deliveryOtherCharge(){ return deliveryRate(SETTINGS.delivery_charge_other_district, 135); }
      function isHomeDistrict(district){
        var d = String(district || "").trim().toLowerCase();
        return d === "barishal" || d === "barisal" || d === "বরিশাল";
      }
      function selectedDistrict(){
        var el = document.getElementById("cDistrict");
        return el ? el.value : "";
      }
      /* null until a district is chosen — checkout then shows a
         "pick your district" note instead of an amount. */
      function deliveryChargeFor(district){
        if (!district) return null;
        return isHomeDistrict(district) ? deliveryHomeCharge() : deliveryOtherCharge();
      }
      function deliveryCharge(){ return deliveryChargeFor(selectedDistrict()); }
      function deliveryAreaText(){
        return L("ডেলিভারি চার্জ এলাকা অনুযায়ী", "Delivery charge depends on your area");
      }
      function deliveryPickText(){
        return L("জেলা বেছে নিলে ডেলিভারি চার্জ দেখাবে", "Pick your district to see the delivery charge");
      }
      function deliveryZoneLabel(district){
        if (!district) return deliveryPickText();
        return L(districtName(district) + " জেলা", districtName(district) + " district");
      }
      /* Old saved texts may still carry a fixed-charge claim
         (a flat amount, an inside/outside-Dhaka price pair, or
         "same charge everywhere") — never
         render those anywhere (footer, announcement, hero, pages).
         Standing rule (Hasan, 2026-12-21/22): no fixed delivery
         charge is featured on the site; the charge depends on the
         customer's area and is calculated at checkout only. */
      function vbHasFixedDeliveryClaim(v){
        var t = String(v || "");
        if (!t) return false;
        if (/\{charge\}/i.test(t)) return true;
        /* money amount tied to delivery/charge, either order */
        if (/(delivery|ডেলিভারি|charge|চার্জ)[^.!?।\n]{0,70}(৳|tk\.?|bdt|টাকা)\s*[0-9০-৯]/i.test(t)) return true;
        if (/(৳|tk\.?|bdt)\s*[0-9০-৯][^.!?।\n]{0,70}(delivery|ডেলিভারি|inside|outside|ঢাকা|charge|চার্জ)/i.test(t)) return true;
        if (/[0-9০-৯]+\s*(টাকা|৳)[^.!?।\n]{0,70}(ডেলিভারি|ঢাকা|চার্জ)/.test(t)) return true;
        /* inside/outside Dhaka delivery pricing, with or without ৳ */
        if (/(inside|outside)\s+dhaka/i.test(t) && /(charge|delivery|৳|tk\.?|[0-9])/i.test(t)) return true;
        if (/ঢাকার\s*(ভিতরে|ভেতরে|বাইরে)/.test(t) && /(চার্জ|ডেলিভারি|৳|টাকা|[০-৯0-9])/.test(t)) return true;
        if (/(same|একই)\s+(delivery\s+)?(charge|চার্জ)/i.test(t)) return true;
        if (/সারা বাংলাদেশে\s*(একই\s*)?ডেলিভারি চার্জ/.test(t)) return true;
        /* legacy flat amounts named as the delivery charge */
        if (/(delivery charge|ডেলিভারি চার্জ)/i.test(t) && /(\b(60|120|130|135)\b|৬০|১২০|১৩০|১৩৫)/.test(t)) return true;
        return false;
      }
      /* Remove only the offending clause(s); keep the rest of the
         text (e.g. a COD line followed by a fixed-charge clause
         keeps only the COD part). When
         nothing safe remains, use the neutral fallback. */
      function vbScrubFixedDeliveryText(v, bn, fallback){
        var t = String(v || "");
        if (!vbHasFixedDeliveryClaim(t)) return t;
        var segs = t.replace(/([.!?।])\s+/g, "$1\n").split(/\s*(?:[·|\n]|,)\s*/);
        var kept = segs.filter(function(seg){
          return seg && seg.trim() && !vbHasFixedDeliveryClaim(seg);
        }).map(function(seg){ return seg.trim().replace(/[.!?।]+$/, ""); });
        var out = kept.join(" · ").trim();
        if (!out || out.length < 8 || vbHasFixedDeliveryClaim(out))
          return fallback || (bn ? "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি" : "Cash on delivery all over Bangladesh");
        return out;
      }
      function scrubDeliveryNoteText(v, bn){
        var t = String(v || "");
        if (!t.trim())
          return bn ? "ডেলিভারি চার্জ এলাকা অনুযায়ী" : "Delivery charge depends on your area";
        return vbScrubFixedDeliveryText(t, bn,
          bn ? "ডেলিভারি চার্জ এলাকা অনুযায়ী" : "Delivery charge depends on your area");
      }
      function scrubDeliveryNoteSettings(){
        SETTINGS.delivery_note_bn = scrubDeliveryNoteText(SETTINGS.delivery_note_bn, true);
        SETTINGS.delivery_note_en = scrubDeliveryNoteText(SETTINGS.delivery_note_en, false);
      }
      function paintDeliveryUI(){
        var dist = selectedDistrict();
        var del = deliveryChargeFor(dist);
        var note = document.getElementById("deliveryZoneNote");
        if (note) note.textContent = del === null
          ? deliveryAreaText() + " — " + deliveryPickText()
          : deliveryAreaText() + " — " + deliveryZoneLabel(dist) + ": " + taka(del);
        ["delZoneLbl", "delZoneLbl2"].forEach(function(id){
          var el = document.getElementById(id);
          if (el) el.textContent = dist ? "(" + deliveryZoneLabel(dist) + ")" : "";
        });
        var bn = document.getElementById("buyNowNote");
        if (bn){ bn.style.display = checkoutItems ? "block" : "none"; bn.textContent = s("buy_now_note"); }
      }
      function updateTotals(){
        var items = activeItems();
        var sub = itemsSubtotal(items);
        var del = items.length ? deliveryCharge() : 0;
        var disc = couponDiscountFor(sub);
        /* Admin Ops Phase 2 — server-authoritative quote: when a fresh
           cart_quote response matches the current items/district/coupon,
           its subtotal, discount and delivery win over the local display
           math. Without one (offline, preview, RPC not deployed yet) the
           local numbers show exactly as before and a quote is requested
           in the background; create-order re-verifies server-side either
           way, so the client total is never trusted. */
        var q = (typeof currentServerQuote === "function") ? currentServerQuote() : null;
        if (q && items.length){
          sub = q.subtotal;
          disc = q.discount;
          if (del !== null) del = q.delivery_charge;
        } else if (items.length && typeof scheduleServerQuote === "function"){
          scheduleServerQuote();
        }
        var tot = taka(Math.max(0, sub - disc) + (del || 0));
        var delText = !items.length ? taka(0) : (del === null ? deliveryPickText() : taka(del));
        var a = document.getElementById("subTotal"); if (a) a.textContent = taka(sub);
        var b = document.getElementById("delChargeLbl");
        if (b){ b.textContent = delText; b.style.fontSize = del === null && items.length ? ".85em" : ""; b.style.color = del === null && items.length ? "var(--muted)" : ""; }
        var c = document.getElementById("grandTotal"); if (c) c.textContent = tot;
        var d = document.getElementById("grandTotal2"); if (d) d.textContent = tot;
        var a2 = document.getElementById("subTotal2"); if (a2) a2.textContent = taka(sub);
        var b2 = document.getElementById("delChargeLbl2");
        if (b2){ b2.textContent = delText; b2.style.fontSize = del === null && items.length ? ".85em" : ""; b2.style.color = del === null && items.length ? "var(--muted)" : ""; }
        [["discountRow", "discountAmt"], ["discountRow2", "discountAmt2"]].forEach(function(pair){
          var row = document.getElementById(pair[0]), amt = document.getElementById(pair[1]);
          if (row) row.style.display = disc > 0 ? "flex" : "none";
          if (amt) amt.textContent = "−" + taka(disc);
        });
        paintDeliveryUI();
        paintCouponUI();
        if (typeof paintQuoteNotes === "function") paintQuoteNotes();
      }
function renderCart(){
        var view = document.getElementById("cartView");
        var foot = document.getElementById("cartFoot");
        if (!cartItems.length){
          view.innerHTML = '<div class="cart-empty">' + s("cart_empty") + '<br><button type="button" class="btn btn-primary shop-now-btn" id="emptyShopBtn">' + s("shop_now_btn") + '</button></div>';
          foot.style.display = "none";
          var eb = document.getElementById("emptyShopBtn");
          if (eb) eb.addEventListener("click", function(){ closeCart(); document.getElementById("products").scrollIntoView({ behavior: "smooth" }); });
          return;
        }
        foot.style.display = "block";
        view.innerHTML = cartItems.map(function(it, idx){
          var pr = prodById(it.id);
          return '<div class="c-item"><img src="' + esc(vbSafeUrl(productCardImage(pr))) + '" alt="' + esc(pname(pr)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(pr.cat) + '" data-phclass="c-ph" />' +
            '<div class="c-info"><p class="c-name">' + esc(pname(pr)) + '</p>' +
            (itemVariantText(it) ? '<p class="c-price">' + (it.colour_hex ? '<span class="var-dot" style="background:' + vbSafeHex(it.colour_hex) + '"></span>' : '') + esc(itemVariantText(it)) + '</p>' : '') +
            '<p class="c-price">' + taka(pr.price) + ' × ' + bnDigits(it.qty) + ' = <strong>' + taka(pr.price * it.qty) + '</strong></p>' +
            '<div class="qty-row"><button type="button" class="qty-btn" data-dec="' + idx + '" aria-label="' + s("qty_minus") + '">−</button><strong>' + bnDigits(it.qty) + '</strong>' +
            '<button type="button" class="qty-btn" data-inc="' + idx + '" aria-label="' + s("qty_plus") + '"' + (productStock(pr) !== null && cartQtyFor(it.id) >= productStock(pr) ? ' disabled title="' + esc(s("stock_cap")) + '"' : '') + '>+</button>' +
            '<button type="button" class="rm-btn" data-rm="' + idx + '">' + ICONS.trash + s("remove") + '</button></div></div></div>';
        }).join("");
        updateTotals();
      }
      function buyNow(id, qty, variant, size){
        var pr = prodById(id); if (!pr || !pr.in_stock) return;
        var want = Math.max(1, parseInt(qty, 10) || 1);
        var stock = productStock(pr);
        if (stock !== null){
          if (stock <= 0){ stockCapToast(pr); return; }
          if (want > stock){ want = stock; stockCapToast(pr); }
        }
        var rv = resolveVariant(pr, variant, size);
        checkoutItems = [{ id: pr.id, v: rv.v, qty: want, size: rv.size, colour: rv.colour, colour_bn: rv.colour_bn, colour_hex: rv.colour_hex }];
        resetIdem();
        leadOrderPlaced = false;
        closeQV(); closeWish();
        openCart();
        showStep(2);
      }

      /* ---------- wishlist ---------- */
      function wishCountTotal(){ return Object.keys(wishlist).length; }
      function toggleWish(id){
        if (wishlist[id]) { delete wishlist[id]; showToast(s("wish_removed")); }
        else { wishlist[id] = true; showToast(s("wish_added")); }
        saveWish(); updateWishBadge(); renderWish(); renderProducts(); renderFeatured();
      }
      function updateWishBadge(){
        var n = wishCountTotal(), el = document.getElementById("wishCount");
        el.textContent = bnDigits(n); el.style.display = n > 0 ? "flex" : "none";
        if (typeof syncAccountLive === "function") syncAccountLive();
      }
      function renderWish(){
        var body = document.getElementById("wishBody");
        var ids = Object.keys(wishlist);
        if (!ids.length){ body.innerHTML = '<div class="cart-empty">' + s("wish_empty") + '</div>'; return; }
        body.innerHTML = ids.filter(function(id){ return !!prodById(id); }).map(function(id){
          var pr = prodById(id);
          return '<div class="c-item"><img src="' + esc(vbSafeUrl(productCardImage(pr))) + '" alt="' + esc(pname(pr)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(pr.cat) + '" data-phclass="c-ph" />' +
            '<div class="c-info"><p class="c-name">' + esc(pname(pr)) + '</p>' +
            '<p class="c-price"><strong>' + taka(pr.price) + '</strong>' + (offPct(pr) > 0 ? ' <span style="text-decoration:line-through">' + taka(pr.old_price) + '</span>' : '') + '</p>' +
            '<div class="qty-row"><button type="button" class="mini-btn" data-wadd="' + pr.id + '" ' + (!pr.in_stock ? "disabled" : "") + '>' + s("add_to_cart") + '</button>' +
            '<button type="button" class="mini-btn" data-wbuy="' + pr.id + '" ' + (!pr.in_stock ? "disabled" : "") + '>' + s("buy_now") + '</button>' +
            '<button type="button" class="rm-btn" data-wrm="' + pr.id + '">' + ICONS.trash + s("remove") + '</button></div></div></div>';
        }).join("");
      }

      /* ---------- orders ---------- */
      function updateOrdersBadge(){
        var el = document.getElementById("ordersCount"); if (!el) return;
        el.textContent = bnDigits(orders.length); el.style.display = orders.length > 0 ? "flex" : "none";
      }
      function fmtDate(iso){
        try { var d = new Date(iso); return bnDigits(d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" })); } catch(e){ return ""; }
      }
      function renderOrders(){
        var body = document.getElementById("ordersBody");
        var banner = custUser
          ? '<div class="orders-signin"><p>' + L("সাইন ইন করা আছে: ", "Signed in as ") + "<strong>" +
            esc(custUser.email || (typeof custPhoneDisplay === "function" ? custPhoneDisplay() : "") || "") + "</strong></p>" +
            '<button type="button" class="mini-btn" data-acct-open>' + L("আমার অ্যাকাউন্ট ও সার্ভার অর্ডার", "My account & server orders") + "</button></div>"
          : '<div class="orders-signin"><p>' + L("অ্যাকাউন্টে সাইন ইন করলে সব ডিভাইস থেকে আপনার অর্ডার দেখতে পাবেন। অ্যাকাউন্ট ছাড়াও অর্ডার করা যাবে।",
              "Sign in to see your orders from any device. You can always order without an account too.") + "</p>" +
            '<button type="button" class="mini-btn" data-acct-open>' + L("সাইন ইন / অ্যাকাউন্ট তৈরি", "Sign in / Create account") + "</button></div>";
        if (!orders.length){ body.innerHTML = banner + '<div class="cart-empty">' + s("no_orders") + '</div>'; return; }
        body.innerHTML = banner + orders.slice().reverse().map(function(o){
          var st = normStatus(o);
          var itemsHtml = o.items.map(function(it){
            var vt2 = itemVariantText({ colour: it.colour_en || it.colour || "", colour_bn: it.colour_bn || "", size: it.size || "" });
            return esc(lang === "bn" ? it.name_bn : it.name_en) + (vt2 ? " (" + esc(vt2) + ")" : "") + " × " + bnDigits(it.qty) + " — " + taka(it.price * it.qty);
          }).join("<br>");
          return '<div class="order-card"><span class="oid">' + esc(o.id) + '</span> <span class="odate">· ' + fmtDate(o.date) + '</span>' +
            '<br><span class="ostatus">' + s("status_lbl") + ': ' + statusLabel(st) + '</span>' + miniTimelineHTML(st) +
            '<p class="oitems">' + itemsHtml + '</p>' +
            '<p class="ototal">' + s("total") + ": " + taka(o.total) + " (" + s("cod_title") + ')</p>' +
            ((o.customer && o.customer.email) ? '<p class="oitems">' + s("email_lbl") + ': ' + esc(o.customer.email) + ' · ' +
              (o.email_status === "sent" ? "✓ " + L("ইমেইল পাঠানো হয়েছে", "Email sent") :
               o.email_status === "failed" ? L("ইমেইল পাঠানো যায়নি", "Email could not be sent") :
               L("ইমেইল পাঠানো হচ্ছে…", "Email sending…")) + '</p>' : '') +
            '<div class="oactions"><button type="button" class="mini-btn" data-reorder="' + esc(o.id) + '">' + s("reorder") + '</button>' +
            '<button type="button" class="mini-btn" data-ask="' + esc(o.id) + '">' + s("ask_order") + '</button>' +
            '<button type="button" class="mini-btn" data-invoice="' + esc(o.id) + '">' + s("invoice_btn") + '</button>' +
            '<button type="button" class="mini-btn" data-invoice-pdf="' + esc(o.id) + '">' + s("invoice_pdf_btn") + '</button></div></div>';
        }).join("");
      }

      /* ---------- toast ---------- */
      var toastTimer = null;
      function showToast(msg){
        var el = document.getElementById("toast");
        el.textContent = msg; el.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function(){ el.classList.remove("show"); }, 2400);
      }

