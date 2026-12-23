/* ============================================================
   Viral Bazar — 04-product-detail.js
   Product detail sub-page (#product/<id>) and product share links.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- product detail sub-page (#product/<id>) ---------- */
      var pdId = null, pdQty = 1, pdVariant = 0, pdSize = "", pdImg = 0;
      var pdRevRating = 0, pdReviews = null, pdRevSource = "local", pdRevLoading = false, pdRevMsg = null;
      function pdLocalReviews(id){
        var all = lsGet("vb_reviews_v1", {});
        return (all && Array.isArray(all[id])) ? all[id] : [];
      }
      function pdSaveLocalReview(id, rev){
        var all = lsGet("vb_reviews_v1", {}); if (!all || typeof all !== "object") all = {};
        all[id] = [rev].concat(Array.isArray(all[id]) ? all[id] : []);
        lsSet("vb_reviews_v1", all);
      }
      function pdNormReview(row){
        var approved = true;
        if (row.is_approved !== undefined) approved = !!row.is_approved;
        else if (row.approved !== undefined) approved = !!row.approved;
        else if (row.status !== undefined) approved = /^(approved|published|live)$/i.test(String(row.status));
        return {
          name: row.customer_name || row.name || row.author_name || row.author || "Customer",
          rating: Math.max(0, Math.min(5, Number(row.rating) || 0)),
          text: row.comment || row.text || row.review || row.body || "",
          date: row.created_at || row.date || "",
          synced: true, pending: !approved, approved: approved
        };
      }
      function pdFetchReviews(id){
        if (pdRevLoading) return;
        if (!osConfigured()){ pdReviews = pdLocalReviews(id); pdRevSource = "local"; return; }
        pdRevLoading = true;
        var local = pdLocalReviews(id);
        sbRest("GET", "product_reviews?select=*&product_id=eq." + encodeURIComponent(id) + "&order=created_at.desc&limit=50")
        .then(function(r){
          pdRevLoading = false;
          if (String(pdId) !== String(id)) return;
          if (r.ok && Array.isArray(r.data)){
            var server = r.data.map(pdNormReview).filter(function(x){ return x.approved; });
            /* Keep this device's not-yet-approved reviews visible to
               their author (labelled pending); drop duplicates once
               the approved server copy appears. */
            var mine = local.filter(function(x){
              return !server.some(function(sv){ return sv.name === x.name && sv.text === x.text && Number(sv.rating) === Number(x.rating); });
            });
            pdReviews = server.concat(mine);
            pdRevSource = mine.length ? "mixed" : "server";
          } else { pdReviews = local; pdRevSource = "local"; }
          renderProductPage(true);
        })
        .catch(function(){
          pdRevLoading = false;
          if (String(pdId) !== String(id)) return;
          pdReviews = local; pdRevSource = "local";
          renderProductPage(true);
        });
      }
      function pdSubmitReview(pr){
        var nameEl = document.getElementById("pdRevName");
        var textEl = document.getElementById("pdRevText");
        var btn = document.getElementById("pdRevSubmit");
        var name = nameEl ? nameEl.value.trim() : "";
        var text = textEl ? textEl.value.trim() : "";
        if (name.length < 2 || pdRevRating < 1 || text.length < 3){
          pdRevMsg = { cls: "err", text: s("pd_review_err") };
          renderProductPage(true); return;
        }
        if (btn) btn.disabled = true;
        var rev = { name: name, rating: pdRevRating, text: text, date: new Date().toISOString(), synced: false, pending: true };
        function done(savedOnServer){
          rev.synced = !!savedOnServer;
          rev.pending = true; /* public only after approval */
          pdSaveLocalReview(pr.id, rev);
          if (!Array.isArray(pdReviews)) pdReviews = [];
          pdReviews = [rev].concat(pdReviews.filter(function(x){ return !(x.name === rev.name && x.text === rev.text); }));
          if (savedOnServer && pdRevSource === "local") pdRevSource = "mixed";
          pdRevRating = 0;
          pdRevMsg = { cls: "ok", text: savedOnServer ? s("pd_review_saved_server") : s("pd_review_saved_local") };
          renderProductPage(true);
          var n2 = document.getElementById("pdRevName"); if (n2) n2.value = "";
          var t2 = document.getElementById("pdRevText"); if (t2) t2.value = "";
        }
        if (!osConfigured()){ done(false); return; }
        var payloads = [
          { product_id: pr.id, customer_name: name, rating: pdRevRating, comment: text, is_approved: false },
          { product_id: pr.id, customer_name: name, rating: pdRevRating, comment: text },
          { product_id: pr.id, name: name, rating: pdRevRating, text: text }
        ];
        (function attempt(i){
          sbRest("POST", "product_reviews", payloads[i], { "Prefer": "return=minimal" })
          .then(function(r){
            if (r.ok) done(true);
            else if (i + 1 < payloads.length && (r.status === 400 || r.status === 404 || r.status === 422)) attempt(i + 1);
            else done(false);
          })
          .catch(function(){ if (i + 1 < payloads.length) attempt(i + 1); else done(false); });
        })(0);
      }
      function pdReviewsHTML(pr){
        var list = Array.isArray(pdReviews) ? pdReviews : [];
        var approvedList = list.filter(function(r){ return r.synced && !r.pending; });
        var avg = 0, count = approvedList.length;
        if (count) avg = approvedList.reduce(function(a, r){ return a + (Number(r.rating) || 0); }, 0) / count;
        var h = '<section class="pd-sec" id="pdReviews"><h2>' + s("pd_reviews") + '</h2>' +
          '<div class="pd-rev-head">' +
            (avg ? '<span class="pd-rev-avg">' + bnDigits(avg.toFixed(1)) + '</span><span><span class="stars" style="color:#e3be2b;letter-spacing:2px;font-size:18px">' + starStr(avg) + '</span><br><span style="color:var(--vb-muted,#7a6e68);font-size:13.5px">' + bnDigits(count) + ' ' + s("reviews") + '</span></span>' : '') +
          '</div>' +
          '<p class="pd-rev-src">' + (pdRevSource === "server" ? s("pd_reviews_server") : s("pd_reviews_local")) + '</p>';
        if (pdReviews === null) h += '<p class="pd-rev-src">…</p>';
        else if (!approvedList.length) h += '<p style="margin-top:16px;font-size:15px">' + s("pd_no_reviews") + '</p>';
        if (list.length) h += '<div class="pd-rev-list">' + list.map(function(r){
          var initial = esc(String(r.name || "C").trim().charAt(0).toUpperCase() || "C");
          return '<article class="pd-rev"><div class="rh"><span class="av" aria-hidden="true">' + initial + '</span>' +
            '<span><span class="rn">' + esc(r.name) + '</span>' + (r.pending ? '<span class="pd-rev-badge">' + (r.synced ? s("pd_review_pending") : s("pd_review_device")) + '</span>' : '') + (r.date ? '<br><span class="rd">' + fmtDate(r.date) + '</span>' : '') + '</span>' +
            '<span class="rs" aria-label="' + bnDigits(r.rating) + '/5">' + starStr(r.rating) + '</span></div>' +
            '<p>' + esc(r.text) + '</p></article>';
        }).join("") + '</div>';
        h += '<form class="pd-rev-form" id="pdRevForm"><h3>' + s("pd_write_review") + '</h3>' +
          '<p class="sub">' + s("pd_review_sub") + '</p>' +
          '<label for="pdRevName">' + s("pd_your_name") + '</label>' +
          '<input id="pdRevName" type="text" autocomplete="name" />' +
          '<label>' + s("pd_your_rating") + '</label>' +
          '<div class="pd-star-row" role="radiogroup" aria-label="' + s("pd_your_rating") + '">' +
            [1,2,3,4,5].map(function(n){
              return '<button type="button" data-pd-star="' + n + '" class="' + (n <= pdRevRating ? "on" : "") + '" aria-label="' + n + '/5">★</button>';
            }).join("") +
          '</div>' +
          '<label for="pdRevText">' + s("pd_your_review") + '</label>' +
          '<textarea id="pdRevText" rows="3" placeholder="' + esc(s("pd_review_ph")) + '"></textarea>' +
          '<button type="submit" class="pd-rev-submit" id="pdRevSubmit">' + s("pd_submit_review") + '</button>' +
          (pdRevMsg ? '<p class="pd-form-msg ' + pdRevMsg.cls + '" role="status">' + esc(pdRevMsg.text) + '</p>' : '') +
          '</form></section>';
        return h;
      }
      /* ---------- product share link (#product/<sku-or-id>) ----------
         Public link only: product name + selling price. Wholesale cost
         never enters the share text, the URL, or any customer surface. */
      function prodKey(p){ return p && p.sku ? String(p.sku) : String(p && p.id); }
      function prodByKey(key){
        if (key == null) return null;
        var k = String(key);
        return PRODUCTS.find(function(x){ return String(x.id) === k; }) ||
               PRODUCTS.find(function(x){ return x.sku && String(x.sku) === k; }) || null;
      }
      function productShareUrl(p){ return VB_SITE_URL + "#product/" + encodeURIComponent(prodKey(p)); }
      function copyTextFallback(text){
        try {
          var ta = document.createElement("textarea");
          ta.value = text; ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand("copy");
          ta.remove(); return ok;
        } catch(e){ return false; }
      }
      function shareProduct(p){
        if (!p) return;
        var url = productShareUrl(p);
        var title = pname(p);
        var text = title + " — " + taka(p.price) + " · Viral Bazar";
        function copied(){
          if (navigator.clipboard && navigator.clipboard.writeText){
            navigator.clipboard.writeText(url).then(function(){ showToast(s("link_copied")); },
              function(){ showToast(copyTextFallback(url) ? s("link_copied") : s("link_copy_failed")); });
          } else showToast(copyTextFallback(url) ? s("link_copied") : s("link_copy_failed"));
        }
        if (navigator.share){
          navigator.share({ title: title, text: text, url: url }).catch(function(err){
            if (err && err.name === "AbortError") return;
            copied();
          });
        } else copied();
      }
      function renderProductPage(keepScroll){
        var page = document.getElementById("productPage");
        var pr = prodById(pdId);
        if (!page || !pr) return;
        var scroll = keepScroll ? page.scrollTop : 0;
        var oldName = document.getElementById("pdRevName");
        var oldText = document.getElementById("pdRevText");
        var keepName = oldName ? oldName.value : "", keepText = oldText ? oldText.value : "";
        var off = offPct(pr), st = stockInfo(pr), sizes = productSizes(pr), imgs = productImages(pr);
        if (pdImg >= imgs.length) pdImg = 0;
        if (sizes.length && sizes.indexOf(pdSize) < 0) pdSize = defaultSize(pr);
        var maxQty = st.n !== null ? Math.max(0, st.n) : 99;
        if (pdQty > maxQty) pdQty = Math.max(1, maxQty);
        if (pdQty < 1) pdQty = 1;
        var cols = productColours(pr);
        if (pdVariant >= cols.length) pdVariant = 0;
        var wished = wishlist[pr.id] ? " wished" : "";
        var related = PRODUCTS.filter(function(x){ return String(x.id) !== String(pr.id); })
          .sort(function(a, b){
            var ca = a.cat === pr.cat ? 0 : 1, cb = b.cat === pr.cat ? 0 : 1;
            return ca !== cb ? ca - cb : (a.pop || 99) - (b.pop || 99);
          }).slice(0, 4);
        var desc = (lang === "bn" ? (pr.desc_long_bn || pr.desc_bn || pr.desc_en) : (pr.desc_long_en || pr.desc_en || pr.desc_bn)) || "";
        page.innerHTML = '<div class="pd-wrap">' +
          '<button type="button" class="pd-back" id="pdBack">' + s("pd_back") + '</button>' +
          '<p class="pd-crumb">' + s("pd_home") + ' · ' + s("pd_products") + ' · ' + esc(catLabel(pr.cat)) + ' · <strong>' + esc(pname(pr)) + '</strong></p>' +
          '<div class="pd-grid">' +
            '<div><div class="pd-media">' +
              '<img src="' + esc(vbSafeUrl(imgs[pdImg])) + '" alt="' + esc(pname(pr)) + '" width="1200" height="1200" loading="eager" fetchpriority="high" decoding="async" data-ph="' + esc(pr.cat) + '" />' +
              (off > 0 ? '<span class="off-badge">−' + bnDigits(off) + '%</span>' : '') +
              '<div class="p-actions"><button type="button" class="p-act' + wished + '" id="pdWish" aria-label="' + s("wishlist") + ': ' + esc(pname(pr)) + '">' + ICONS.heart + '</button></div>' +
              (!pr.in_stock ? '<span class="oos">' + s("out_of_stock") + '</span>' : '') +
            '</div>' +
            (imgs.length > 1 ? '<div class="pd-thumbs">' + imgs.map(function(u, i){
              return '<button type="button" data-pd-thumb="' + i + '" class="' + (i === pdImg ? "on" : "") + '" aria-label="' + esc(pname(pr)) + ' ' + (i + 1) + '"><img src="' + esc(vbSafeUrl(u)) + '" alt="' + esc(pname(pr)) + '" data-ph="' + esc(pr.cat) + '" /></button>';
            }).join("") + '</div>' : '') +
            '</div>' +
            '<div>' +
              '<p class="pd-cat">' + esc(catLabel(pr.cat)) + '</p>' +
              '<h1 class="pd-name">' + esc(pname(pr)) + '</h1>' +
              ((pr.rating && pr.reviews) ? '<div class="pd-rating"><span class="stars">' + starStr(pr.rating) + '</span><strong>' + bnDigits(Number(pr.rating).toFixed(1)) + '</strong><span>(' + bnDigits(pr.reviews) + ' ' + s("reviews") + ')</span></div>' : '') +
              '<div class="pd-price"><span class="now">' + taka(pr.price) + '</span>' +
                (off > 0 ? '<span class="old">' + taka(pr.old_price) + '</span><span class="off">−' + bnDigits(off) + '%</span>' : '') + '</div>' +
              '<p><span class="pd-stock ' + st.cls + '"><span class="dot"></span>' + esc(st.label) + '</span></p>' +
              (sizes.length ? '<div class="pd-opt"><span class="lab">' + s("pd_size") + ': <span>' + esc(pdSize) + '</span></span>' +
                '<div class="pd-sizes">' + sizes.map(function(sz){
                  return '<button type="button" data-pd-size="' + esc(sz) + '" class="' + (sz === pdSize ? "on" : "") + '" aria-pressed="' + (sz === pdSize) + '">' + esc(sz) + '</button>';
                }).join("") + '</div></div>' : '') +
              (cols.length ? '<div class="pd-opt"><span class="lab">' + s("select_colour") + ' <span>' + esc(colourLabelOf(cols[pdVariant])) + '</span></span>' +
                '<div class="pd-colours">' + cols.map(function(c, i){
                  return '<button type="button" class="sw' + (i === pdVariant ? " on" : "") + '" style="background:' + vbSafeHex(c.hex, "#999999") + '" data-pd-swatch="' + i + '" aria-label="' + s("colour") + ' ' + esc(colourLabelOf(c)) + '" aria-pressed="' + (i === pdVariant) + '"></button>';
                }).join("") + '</div></div>' : '') +
              '<div class="pd-qtyrow"><span class="lab" style="font-weight:700;font-size:14px">' + s("pd_qty") + '</span>' +
                '<span class="pd-qty"><button type="button" id="pdDec" aria-label="' + s("qty_minus") + '" ' + (pdQty <= 1 ? "disabled" : "") + '>−</button>' +
                '<strong id="pdQtyNum">' + bnDigits(pdQty) + '</strong>' +
                '<button type="button" id="pdInc" aria-label="' + s("qty_plus") + '" ' + (!pr.in_stock || pdQty >= maxQty ? "disabled" : "") + '>+</button></span>' +
                (st.n !== null && pr.in_stock ? '<span class="pd-qty-note">' + s("pd_only") + bnDigits(st.n) + ' ' + s("pd_available") + '</span>' : '') +
              '</div>' +
              '<div class="pd-actions">' +
                '<button type="button" class="pd-add" id="pdAdd" ' + (!pr.in_stock ? "disabled" : "") + '>' + ICONS.bag + s("add_to_cart") + '</button>' +
                '<button type="button" class="pd-order" id="pdOrder" ' + (!pr.in_stock ? "disabled" : "") + '>' + s("buy_now") + '</button>' +
              '</div>' +
              '<button type="button" class="pd-wa" id="pdWa">' + s("order_this") + '</button>' +
              '<button type="button" class="pd-share" id="pdShare">' + ICONS.share + s("share_link") + '</button>' +
              '<div class="pd-info">' +
                '<div><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/><path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>' +
                  '<span><strong>' + s("pd_delivery_t") + '</strong>' + deliveryAreaText() + ' — ' + deliveryPickText() + '<br>' + s("cod_desc") + '</span></div>' +
                '<div><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>' +
                  '<span><strong>' + s("pd_checked_t") + '</strong>' + s("pd_checked_d") + '</span></div>' +
                '<div><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/></svg>' +
                  '<span><strong>' + s("pd_return_t") + '</strong>' + s("pd_return_d") + '</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<section class="pd-sec"><h2>' + s("pd_desc") + '</h2>' +
            '<p class="pd-desc">' + esc(desc) + '</p>' +
            '<dl class="pd-specs">' +
              '<div><dt>' + s("foot_cats") + '</dt><dd>' + esc(catLabel(pr.cat)) + '</dd></div>' +
              '<div><dt>' + s("pd_in_stock") + '</dt><dd>' + esc(st.label) + '</dd></div>' +
              (sizes.length ? '<div><dt>' + s("size_lbl") + '</dt><dd>' + esc(sizes.join(", ")) + '</dd></div>' : '') +
              (cols.length ? '<div><dt>' + s("colour") + '</dt><dd>' + esc(cols.map(function(c){ return colourLabelOf(c); }).join(", ")) + '</dd></div>' : '') +
              (pr.sku ? '<div><dt>SKU</dt><dd>' + esc(pr.sku) + '</dd></div>' : '') +
            '</dl></section>' +
          pdReviewsHTML(pr) +
          (related.length ? '<section class="pd-related"><h2 style="font-size:22px;margin:0 0 16px">' + s("pd_related") + '</h2>' +
            '<div class="grid" id="pdRelated">' + related.map(function(p){ return cardHTML(p, false, false); }).join("") + '</div></section>' : '') +
        '</div>';
        /* restore review form drafts + scroll */
        var nEl = document.getElementById("pdRevName"); if (nEl && keepName) nEl.value = keepName;
        var tEl = document.getElementById("pdRevText"); if (tEl && keepText) tEl.value = keepText;
        page.scrollTop = scroll;
        /* related card rating rows (same as storefront enhance) */
        page.querySelectorAll("#pdRelated .p-card").forEach(function(card){
          var addBtn = card.querySelector("[data-add]");
          var rp = addBtn ? prodById(addBtn.getAttribute("data-add")) : null;
          var nameEl = card.querySelector(".p-name");
          if (!rp || !rp.rating || !rp.reviews || !nameEl || card.querySelector(".vb-rating")) return;
          var r = document.createElement("div");
          r.className = "vb-rating";
          r.innerHTML = '<span class="vb-star" aria-hidden="true">★</span><strong>' + bnDigits(Number(rp.rating).toFixed(1)) + '</strong><span>(' + bnDigits(rp.reviews) + ')</span>';
          nameEl.insertAdjacentElement("afterend", r);
        });
        /* events */
        document.getElementById("pdBack").addEventListener("click", function(){ closeProductPage(false); });
        var wishBtn = document.getElementById("pdWish");
        if (wishBtn) wishBtn.addEventListener("click", function(){ toggleWish(pr.id); renderProductPage(true); });
        page.querySelectorAll("[data-pd-thumb]").forEach(function(b){
          b.addEventListener("click", function(){ pdImg = parseInt(b.getAttribute("data-pd-thumb"), 10) || 0; renderProductPage(true); });
        });
        page.querySelectorAll("[data-pd-size]").forEach(function(b){
          b.addEventListener("click", function(){ pdSize = b.getAttribute("data-pd-size"); renderProductPage(true); });
        });
        page.querySelectorAll("[data-pd-swatch]").forEach(function(b){
          b.addEventListener("click", function(){
            pdVariant = parseInt(b.getAttribute("data-pd-swatch"), 10) || 0;
            swatchSel[pr.id] = pdVariant;
            renderProductPage(true);
          });
        });
        document.getElementById("pdDec").addEventListener("click", function(){ if (pdQty > 1){ pdQty--; renderProductPage(true); } });
        document.getElementById("pdInc").addEventListener("click", function(){ if (pdQty < maxQty){ pdQty++; renderProductPage(true); } });
        document.getElementById("pdAdd").addEventListener("click", function(){
          if (addToCart(pr.id, pdQty, pdVariant, false, pdSize)){ openCart(); showStep(1); }
        });
        document.getElementById("pdOrder").addEventListener("click", function(){ buyNow(pr.id, pdQty, pdVariant, pdSize); });
        document.getElementById("pdWa").addEventListener("click", function(){
          var rvWa = resolveVariant(pr, pdVariant, pdSize);
          var vtWa = itemVariantText(rvWa);
          var msg = s("order_hello") + "\n\n• " + pname(pr) + (vtWa ? " (" + vtWa + ")" : "") + " × " + pdQty + " — " + taka(pr.price * pdQty);
          window.open(waLink(SETTINGS.whatsapp, msg), "_blank");
        });
        document.getElementById("pdShare").addEventListener("click", function(){ shareProduct(pr); });
        page.querySelectorAll("[data-pd-star]").forEach(function(b){
          b.addEventListener("click", function(){
            pdRevRating = parseInt(b.getAttribute("data-pd-star"), 10) || 0;
            page.querySelectorAll("[data-pd-star]").forEach(function(x){
              x.classList.toggle("on", parseInt(x.getAttribute("data-pd-star"), 10) <= pdRevRating);
            });
          });
        });
        var form = document.getElementById("pdRevForm");
        if (form) form.addEventListener("submit", function(e){ e.preventDefault(); pdSubmitReview(pr); });
        var rel = document.getElementById("pdRelated");
        if (rel) rel.addEventListener("click", function(e){
          if (!e.target.closest) return;
          var swb = e.target.closest("button[data-swatch]");
          if (swb){ swatchSel[swb.getAttribute("data-swatch")] = parseInt(swb.getAttribute("data-swatch-idx"), 10); renderProductPage(true); return; }
          var sh = e.target.closest("button[data-share]");
          if (sh){ shareProduct(prodById(sh.getAttribute("data-share"))); return; }
          var bn = e.target.closest("button[data-buynow]");
          if (bn && !bn.disabled){ buyNow(bn.getAttribute("data-buynow"), 1); return; }
          var w = e.target.closest("button[data-wish]");
          var a = e.target.closest("button[data-add]");
          var q = e.target.closest("[data-qv]");
          if (w){ toggleWish(w.getAttribute("data-wish")); renderProductPage(true); }
          else if (a && !a.disabled) addToCart(a.getAttribute("data-add"));
          else if (q) openProductPage(q.getAttribute("data-qv"));
        });
      }
      function openProductPage(id){
        var pr = prodById(id); if (!pr) return;
        var page = document.getElementById("productPage");
        var same = String(pdId) === String(pr.id) && page && !page.hidden;
        if (!same){
          pdId = pr.id; pdQty = 1; pdVariant = swatchSel[pr.id] || 0;
          pdSize = defaultSize(pr); pdImg = 0; pdRevRating = 0;
          pdReviews = null; pdRevSource = "local"; pdRevMsg = null;
        }
        page.hidden = false;
        document.body.style.overflow = "hidden";
        var target = "#product/" + encodeURIComponent(prodKey(pr));
        if (window.location.hash !== target) window.location.hash = target;
        renderProductPage(same);
        if (!same) page.scrollTop = 0;
        seoSetProduct(pr);
        if (!same) vbTrack("ViewContent", { currency: "BDT", value: pr.price,
          content_ids: [String(pr.id)], content_type: "product", content_name: pr.name_en,
          contents: [{ id: String(pr.id), name: pr.name_en, quantity: 1, item_price: pr.price }] });
        if (pdReviews === null) pdFetchReviews(pr.id);
      }
      function closeProductPage(fromHash){
        var page = document.getElementById("productPage");
        if (!page || page.hidden) return;
        page.hidden = true;
        document.body.style.overflow = "";
        seoSetHome();
        if (!fromHash && (window.location.hash || "").indexOf("#product/") === 0) window.location.hash = "#products";
      }
      function pdRoute(){
        var m = (window.location.hash || "").match(/^#product\/(.+)$/);
        if (m){
          var id = m[1];
          try { id = decodeURIComponent(id); } catch(e){}
          var found = prodByKey(id);
          if (found) openProductPage(found.id);
        } else closeProductPage(true);
      }

