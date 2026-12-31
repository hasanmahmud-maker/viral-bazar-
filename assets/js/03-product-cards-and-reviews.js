/* ============================================================
   Viral Bazar — 03-product-cards-and-reviews.js
   Product cards, homepage sections, testimonials, real customer reviews, quick view.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- product cards ---------- */
      function cardHTML(p, eager, dark){
        var off = offPct(p);
        var cardImg = productCardImage(p), fullImg = productFullImage(p);
        var wished = !!wishlist[p.id];
        var cols = productColours(p);
        var sel = Math.min(swatchSel[p.id] || 0, Math.max(0, cols.length - 1));
        var swHTML = cols.map(function(c, i){
          return '<button type="button" class="sw' + (i === sel ? " on" : "") + '" style="background:' + vbSafeHex(c.hex, "#999999") + '" data-swatch="' + esc(p.id) + '" data-swatch-idx="' + i + '" aria-label="' + s("colour") + ': ' + esc(colourLabelOf(c)) + '"></button>';
        }).join("");
        var titleClass = dark ? 'text-paper hover:text-btnNeutral' : 'text-ink hover:text-taupe';
        var priceClass = dark ? 'text-paper' : 'text-ink';
        var oldClass = dark ? 'text-paper/45' : 'text-taupe';
        var cartBtn = dark ? 'btn-cart-dark' : 'btn-cart';
        var orderBtn = dark ? 'btn-order-dark' : 'btn-order';
        var badge = off > 0 ? '-' + bnDigits(off) + '%' : (p.badge || '');
        return '<article class="product-card flex flex-col min-w-0">' +
          '<div class="product-img-wrap relative aspect-[4/4.6] overflow-hidden cursor-pointer mb-3.5 ' + (dark ? 'bg-espresso' : 'bg-surface') + '">' +
            '<button type="button" class="block w-full h-full p-0" data-qv="' + esc(p.id) + '" aria-label="' + esc(pname(p)) + '">' +
            (cardImg ? '<img src="' + esc(vbSafeUrl(cardImg)) + '" alt="' + esc(pname(p)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(p.cat) + '"' + (fullImg && fullImg !== cardImg ? ' data-full="' + esc(fullImg) + '"' : '') + ' class="w-full h-full object-cover" />' : '<span class="ph">' + esc(pname(p)) + '</span>') +
            '</button>' +
            (badge ? '<span class="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase pointer-events-none ' + (dark ? 'bg-obsidian/80 text-paper' : 'bg-paper/90 text-ink') + '">' + esc(badge) + '</span>' : '') +
            (!p.in_stock ? '<span class="oos">' + s("out_of_stock") + '</span>' : '') +
          '</div>' +
          '<div class="flex items-start justify-between gap-2 mb-1">' +
            '<h3 class="text-[13px] font-medium leading-snug truncate cursor-pointer transition-colors ' + titleClass + '" title="' + esc(pname(p)) + '"><button type="button" class="truncate max-w-full text-left" data-qv="' + esc(p.id) + '">' + esc(pname(p)) + '</button></h3>' +
            '<button type="button" data-wish="' + esc(p.id) + '" aria-label="' + s("wishlist") + ': ' + esc(pname(p)) + '" class="shrink-0 mt-0.5 ' + (dark ? 'text-paper/70 hover:text-paper' : 'text-ink/60 hover:text-ink') + '">' +
              '<svg class="w-4 h-4' + (wished ? ' fill-current' : '') + '" fill="' + (wished ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>' +
            '</button>' +
          '</div>' +
          '<div class="flex items-center gap-2 text-[13px] mb-3.5">' +
            '<span class="font-semibold ' + priceClass + '">' + taka(p.price) + '</span>' +
            (off > 0 ? '<span class="text-xs line-through ' + oldClass + '">' + taka(p.old_price) + '</span><span class="text-[11px] text-taupe">-' + bnDigits(off) + '%</span>' : '') +
          '</div>' +
          (cols.length ? '<div class="swatches" role="group" aria-label="' + s("select_colour") + '">' + swHTML + '</div>' : '') +
          '<div class="mt-auto grid grid-cols-2 gap-2">' +
            '<button type="button" ' + (!p.in_stock ? 'disabled ' : '') + 'class="' + cartBtn + ' py-2.5 px-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase flex items-center justify-center gap-1.5 disabled:opacity-40" data-add="' + esc(p.id) + '" aria-label="' + s("add_to_cart") + ': ' + esc(pname(p)) + '"><span>' + s("add_to_cart") + '</span></button>' +
            '<button type="button" ' + (!p.in_stock ? 'disabled ' : '') + 'class="' + orderBtn + ' py-2.5 px-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase flex items-center justify-center disabled:opacity-40" data-buynow="' + esc(p.id) + '" aria-label="' + s("buy_now") + ': ' + esc(pname(p)) + '"><span>' + s("buy_now") + '</span></button>' +
          '</div>' +
        '</article>';
      }
      /* ---------- Trending: rotate through every product in random order ---------- */
      var TREND_EVERY_MS = 4000;
      var trendIds = [], trendQueue = [], trendBusy = false, trendSeen = true, trendHover = false, trendTouchedAt = 0;
      function nextTrendIds(){
        var picks = [], guard = 0;
        while (picks.length < 4 && guard++ < 3){
          while (trendQueue.length && picks.length < 4){
            var id = trendQueue.pop();
            if (prodById(id) && picks.indexOf(id) < 0) picks.push(id);
          }
          if (picks.length < 4){ /* everything has had a turn: reshuffle */
            trendQueue = PRODUCTS.map(function(p){ return p.id; });
            for (var i = trendQueue.length - 1; i > 0; i--){
              var j = Math.floor(Math.random() * (i + 1)), t = trendQueue[i];
              trendQueue[i] = trendQueue[j]; trendQueue[j] = t;
            }
          }
        }
        return picks;
      }
      function rotateTrending(){
        var grid = document.getElementById("trendGrid");
        /* Hold still while a customer is looking closely or tapping, or cannot see it. */
        if (!grid || trendBusy || document.hidden || !trendSeen || trendHover ||
            Date.now() - trendTouchedAt < 8000 || PRODUCTS.length <= 4) return;
        var ids = nextTrendIds();
        trendBusy = true;
        /* load the next pictures first so the cards do not flash empty */
        var probe = document.createElement("div");
        probe.innerHTML = ids.map(function(id){ return cardHTML(prodById(id), true, true); }).join("");
        var waits = Array.prototype.map.call(probe.querySelectorAll("img"), function(img){
          return new Promise(function(done){
            if (img.complete) return done();
            img.onload = img.onerror = done;
          });
        });
        Promise.race([Promise.all(waits), new Promise(function(done){ setTimeout(done, 2500); })]).then(function(){
          grid.style.transition = "opacity .35s ease";
          grid.style.opacity = "0";
          setTimeout(function(){
            trendIds = ids; renderFeatured();
            grid.style.opacity = "1"; trendBusy = false;
          }, 350);
        });
      }
      (function startTrending(){
        var grid = document.getElementById("trendGrid"); if (!grid) return;
        grid.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse") trendHover = true; });
        grid.addEventListener("pointerleave", function(){ trendHover = false; });
        grid.addEventListener("pointerdown", function(){ trendTouchedAt = Date.now(); });
        if (window.IntersectionObserver){
          trendSeen = false;
          new IntersectionObserver(function(entries){ trendSeen = entries[entries.length - 1].isIntersecting; }).observe(grid);
        }
        setInterval(rotateTrending, TREND_EVERY_MS);
      })();
      function renderFeatured(){
        var feat = (trendIds.length ? trendIds : FEATURED_IDS).map(function(id){ return prodById(id); }).filter(Boolean).slice(0, 4);
        var grid = document.getElementById("trendGrid") || document.getElementById("featGrid");
        var sig = lang + "|" + feat.map(function(p){ return p.id + ":" + p.price + ":" + (wishlist[p.id] ? 1 : 0); }).join(",");
        if (grid && grid.getAttribute("data-sig") !== sig){ grid.setAttribute("data-sig", sig); grid.innerHTML = feat.map(function(p, i){ return cardHTML(p, i < 4, true); }).join(""); }
        var sec = document.getElementById("vbTrending") || document.getElementById("featSec");
        if (sec) sec.hidden = !feat.length;
      }
      function visibleProducts(){
        var list = PRODUCTS.slice();
        if (activeCat !== "all") list = list.filter(function(p){ return p.cat === activeCat; });
        if (searchQuery){
          var q = searchQuery.toLowerCase();
          list = list.filter(function(p){
            return p.name_bn.toLowerCase().indexOf(q) > -1 || p.name_en.toLowerCase().indexOf(q) > -1 ||
              p.desc_bn.toLowerCase().indexOf(q) > -1 || p.desc_en.toLowerCase().indexOf(q) > -1 ||
              catLabel(p.cat).toLowerCase().indexOf(q) > -1;
          });
        }
        if (sortMode === "priceAsc") list.sort(function(a,b){ return a.price - b.price; });
        else if (sortMode === "priceDesc") list.sort(function(a,b){ return b.price - a.price; });
        else if (sortMode === "popular") list.sort(function(a,b){ return a.pop - b.pop; });
        return list;
      }
      var ALL_PRODUCTS_PREVIEW = 12;
      var showAllProducts = false;
      function addListToggleButton(grid){
        var wrap = document.createElement("div");
        wrap.style.cssText = "grid-column:1/-1;display:flex;justify-content:center;padding:1.5rem 0 .5rem";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.id = showAllProducts ? "showLessProducts" : "loadAllProducts";
        btn.textContent = showAllProducts ? "Show less" : "Load all products";
        btn.style.cssText = "background:#E7E2DC;color:#1A1A1A;border:0;cursor:pointer;padding:1rem 2.5rem;font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase";
        btn.addEventListener("click", function(){
          showAllProducts = !showAllProducts; renderProducts();
          /* after closing the long list, return the customer to its start */
          if (!showAllProducts) document.getElementById("products").scrollIntoView({ block: "start" });
        });
        wrap.appendChild(btn);
        grid.appendChild(wrap);
      }
      function renderProducts(){
        var shown = visibleProducts();
        var grid = document.getElementById("grid");
        document.getElementById("prodCount").textContent = bnDigits(shown.length) + " " + s(shown.length === 1 ? "showing_one" : "showing");
        var note = document.getElementById("searchNote");
        if (searchQuery){
          note.style.display = "block";
          note.innerHTML = s("search_for") + ' <strong>"' + esc(searchQuery) + '"</strong> · <button type="button" id="clearSearch">' + s("clear_search") + '</button>';
          var cb = document.getElementById("clearSearch");
          if (cb) cb.addEventListener("click", function(){ setSearch(""); });
        } else note.style.display = "none";
        if (!shown.length){
          if (!PRODUCTS.length && !searchQuery && dynLoadState === "loading"){
            grid.innerHTML = '<p class="empty-note">' + s("products_loading") + '</p>'; return;
          }
          if (!PRODUCTS.length && !searchQuery && dynLoadState === "failed"){
            grid.innerHTML = '<p class="empty-note">' + s("products_load_failed") +
              ' <button type="button" id="dynRetryBtn" class="btn btn-primary" style="margin-top:.6rem">' + s("products_retry") + '</button></p>';
            var rb = document.getElementById("dynRetryBtn");
            if (rb) rb.addEventListener("click", function(){
              dynLoadState = "loading"; dynRetryCount = 0; renderProducts();
              if (typeof dynRefresh === "function") dynRefresh(true);
            });
            return;
          }
          grid.innerHTML = '<p class="empty-note">' + s(!PRODUCTS.length && !searchQuery ? "products_coming" : "no_products") + '</p>'; return;
        }
        /* Unfiltered "All Products" starts with the first few; a category, search or
           filter narrows the list, so every match is shown there. */
        var canCollapse = activeCat === "all" && !searchQuery &&
          shown.length === PRODUCTS.length && shown.length > ALL_PRODUCTS_PREVIEW;
        var collapsed = canCollapse && !showAllProducts;
        var list = collapsed ? shown.slice(0, ALL_PRODUCTS_PREVIEW) : shown;
        grid.innerHTML = list.map(function(p, i){ return cardHTML(p, i < 4, false); }).join("");
        if (canCollapse) addListToggleButton(grid);
      }
      function renderFilters(){
        var keys = ["all"].concat(Object.keys(CATS));
        document.getElementById("filters").innerHTML = keys.map(function(k){
          var label = k === "all" ? s("all") : catLabel(k);
          return '<button type="button" class="' + (activeCat === k ? "on" : "") + '" data-cat="' + esc(k) + '">' + esc(label) + '</button>';
        }).join("");
      }
      function setCat(k){ activeCat = k; renderFilters(); renderProducts(); }
      function setSearch(q){
        searchQuery = q.trim();
        document.querySelectorAll("[data-search]").forEach(function(inp){ if (inp.value !== q) inp.value = q; });
        renderProducts();
      }

      /* ---------- static sections ---------- */
      var SVC_ICONS = [
        '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/><path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
        '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>',
        '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="2" y="13" width="4" height="7" rx="2"/><rect x="18" y="13" width="4" height="7" rx="2"/><path d="M20 20a3 3 0 0 1-3 2h-3"/></svg>',
        '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/></svg>'
      ];
      function renderServices(){
        var host = document.getElementById("svcRow"); if (!host) return;
        var bn = lang === "bn";
        var rows = [
          [SVC_ICONS[0], bn ? "সারাদেশে ডেলিভারি" : "Fast Nationwide Delivery", bn ? "বরিশাল থেকে ৬৪ জেলায় পাঠানো হয়" : "Express dispatch from Barishal hub"],
          [SVC_ICONS[1], bn ? "আসল পণ্য" : "Genuine Products", bn ? "পাঠানোর আগে যাচাই করা হয়" : "Quality checked before shipping"],
          [SVC_ICONS[2], bn ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery", bn ? "পণ্য হাতে পেয়ে টাকা দিন" : "Pay safely when you receive"],
          [SVC_ICONS[3], bn ? "WhatsApp সাপোর্ট" : "WhatsApp Support", (SETTINGS.whatsapp_display || "01325-252615")]
        ];
        host.innerHTML = rows.map(function(r){
          return '<div><span class="svc-ic">' + r[0] + '</span><h4 class="text-xs font-semibold tracking-[0.12em] uppercase mb-1">' + esc(r[1]) + '</h4><p class="text-xs text-taupe">' + esc(r[2]) + '</p></div>';
        }).join("");
      }
      function renderCats(){
        var bn = lang === "bn";
        var cards = [
          { q: "Cleaning", bn: "ক্লিনিং ও কিচেন", en: "Cleaning & Kitchen", img: "assets/img-13.jpg" },
          { q: "Bath", bn: "বাথ ও কেয়ার", en: "Bath & Care", img: "assets/img-7.jpg" },
          { q: "Hot Water", bn: "হোম কমফোর্ট", en: "Home Comfort", img: "assets/img-17.jpg" },
          { q: "Travel", bn: "ট্রাভেল এসেনশিয়াল", en: "Travel Essentials", img: "assets/img-23.jpg" },
          { q: "Magic Color Pen", bn: "গেমস ও কিডস", en: "Games & Kids", img: "assets/img-4.jpg" },
          { q: "Nebulizer", bn: "হেলথ ও কেয়ার", en: "Health & Care", img: "assets/img-25.jpg" }
        ];
        var grid = document.getElementById("catGrid");
        if (grid) grid.innerHTML = cards.map(function(c){
          var label = bn ? c.bn : c.en;
          return '<a href="#products" data-ref-cat-search="' + esc(c.q) + '" class="group relative aspect-[3/4] overflow-hidden bg-surface block">' +
            '<img src="' + esc(vbSafeUrl(c.img)) + '" alt="' + esc(label) + '" loading="lazy" decoding="async" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />' +
            '<div class="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"></div>' +
            '<div class="absolute bottom-4 left-4 right-4 text-paper"><span class="text-xs sm:text-sm font-medium tracking-wide">' + esc(label) + '</span></div></a>';
        }).join("");
        var foot = document.getElementById("footCats");
        if (foot) foot.innerHTML = Object.keys(CATS).map(function(k){
          var all = window.PRODUCTS || [];
          var empty = all.length && !all.some(function(p){ return p.cat === k; });
          return '<li' + (empty ? ' class="vb-empty-cat"' : '') + '><button type="button" class="hover:text-paper transition-colors" data-goto-cat="' + esc(k) + '">' + esc(catLabel(k)) + '</button></li>';
        }).join("");
      }
      function renderTips(){
        var tipsSec = document.getElementById("tips");
        if (tipsSec) tipsSec.hidden = !TIPS.length;
        var tg=document.getElementById("tipsGrid"); if(!tg) return; tg.innerHTML = TIPS.map(function(tp){
          var title = lang === "bn" ? (tp.t_bn || tp.t_en) : (tp.t_en || tp.t_bn);
          var desc = lang === "bn" ? (tp.d_bn || tp.d_en) : (tp.d_en || tp.d_bn);
          return '<article class="tip-card"><img src="' + esc(vbSafeUrl(preferLocalProductImage(tp.img, false))) + '" alt="' + esc(title) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + tp.cat + '" />' +
            '<div class="tip-body"><span class="tip-tag">' + catLabel(tp.cat) + '</span>' +
            '<h3>' + esc(title) + '</h3><p>' + esc(desc) + '</p>' +
            '<a class="tip-link" href="#products" data-tip-cat="' + tp.cat + '">' + s("read_more") + '</a></div></article>';
        }).join("");
      }

      /* ---------- testimonials ---------- */
      var testiIdx = 0, testiTimer = null;
      function renderTesti(){
        var sec = document.getElementById("testiSec");
        if (!sec || !TESTIS_LIVE || !TESTIS.length){ if (sec) sec.hidden = true; return; }
        if (sec) sec.hidden = false;
        testiIdx = ((testiIdx % TESTIS.length) + TESTIS.length) % TESTIS.length;
        var tp = TESTIS[testiIdx];
        document.getElementById("testiQuote").textContent = lang === "bn" ? (tp.q_bn || tp.q_en) : (tp.q_en || tp.q_bn);
        document.getElementById("testiName").textContent = lang === "bn" ? (tp.n_bn || tp.n_en) : (tp.n_en || tp.n_bn);
        document.getElementById("testiMeta").textContent = lang === "bn" ? (tp.m_bn || tp.m_en) : (tp.m_en || tp.m_bn);
        document.getElementById("testiDots").innerHTML = TESTIS.map(function(_, i){
          return '<button type="button" class="' + (i === testiIdx ? "on" : "") + '" data-testi="' + i + '" aria-label="Testimonial ' + (i + 1) + '"></button>';
        }).join("");
      }
      function testiGo(i){
        if (!TESTIS.length) return;
        testiIdx = (i + TESTIS.length) % TESTIS.length;
        renderTesti();
        clearInterval(testiTimer);
        testiTimer = setInterval(function(){ testiIdx = (testiIdx + 1) % TESTIS.length; renderTesti(); }, 6000);
      }


      /* ---------- real customer reviews (name, note, stars) ----------
         Approved rows from Supabase public.review_screenshots only —
         no fake testimonials, no invented ratings; the average is
         computed from approved ratings only. Customers give ONLY
         their name, a note/experience and a 1-5 star rating: there
         is no 'review from' selector and customers cannot add
         photos. A pending row (image_url null) is inserted with the
         anon key; it appears here only after an admin approves it.
         Review photos are added ONLY by admins from the admin
         panel (see admRRAddPhoto), straight as approved rows. */
      var RR = { rows: null, loading: false, error: false, busy: false, sig: "", rating: 0 };
      function rrRatingVal(r){
        var n = Math.round(Number(r && r.rating));
        return isFinite(n) && n >= 1 && n <= 5 ? n : 0;
      }
      function rrStarsHTML(rating){
        if (!rating) return "";
        var out = '<span class="rr-stars-display" role="img" aria-label="' +
          esc(L(bnDigits(rating) + " / ৫ স্টার", rating + " out of 5 stars")) + '">';
        for (var i = 1; i <= 5; i++)
          out += '<svg class="' + (i <= rating ? "on" : "") + '" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/></svg>';
        return out + '</span>';
      }
      function rrPaintStars(){
        document.querySelectorAll("[data-rr-star]").forEach(function(btn){
          var n = Number(btn.getAttribute("data-rr-star"));
          btn.classList.toggle("on", n <= RR.rating);
          btn.setAttribute("aria-checked", n === RR.rating ? "true" : "false");
          btn.setAttribute("aria-label", L(bnDigits(n) + " স্টার", n + (n === 1 ? " star" : " stars")));
        });
        var t = document.getElementById("rrRatingText");
        if (t) t.textContent = RR.rating
          ? L(bnDigits(RR.rating) + " / ৫ স্টার", RR.rating + " / 5 stars")
          : L("স্টারে চাপ দিয়ে রেটিং দিন", "Tap the stars to rate");
      }
      function rrSafeImgUrl(v){
        var u = dynSafeUrl(v);
        return /^https:\/\//i.test(u) ? u : "";
      }
      function rrSourceLabel(src){
        return src === "messenger" ? "Messenger" : src === "whatsapp" ? "WhatsApp" : L("অন্যান্য", "Other");
      }
      function rrAnonHeaders(json){
        var k = SETTINGS.order_system.supabaseAnonKey;
        var h = { "apikey": k, "Authorization": "Bearer " + k };
        if (json) h["Content-Type"] = "application/json";
        return h;
      }
      function rrSetMsg(kind, bn, en){
        var el = document.getElementById("rrMsg");
        if (!el) return;
        el.className = "rr-msg show " + kind;
        el.textContent = L(bn, en);
      }
      function rrPaintLabels(){
        function set(id, bn, en){ var el = document.getElementById(id); if (el) el.textContent = L(bn, en); }
        set("rrKicker", "আসল কাস্টমার রিভিউ", "Real customer reviews");
        set("rrTitle", "ক্রেতারা যা বলছেন", "What our customers say");
        set("rrSub", "ক্রেতাদের আসল রিভিউ — স্টার রেটিং আর তাদের নিজের কথায় অভিজ্ঞতা। প্রতিটি রিভিউ আমাদের যাচাইয়ের পর এখানে আসে।",
                      "Real reviews from our customers — star ratings and their own words, every one approved by us before it appears here.");
        set("rrUploadTitle", "আপনার রিভিউ দিন", "Share your review");
        set("rrUploadSub", "Viral Bazar থেকে কিনেছেন? আপনার নাম, স্টার রেটিং আর ছোট করে অভিজ্ঞতা লিখে রিভিউ দিন — অন্য ক্রেতাদের সিদ্ধান্ত নিতে সাহায্য হবে।",
                           "Bought from Viral Bazar? Add your name, give a star rating and share your experience in a short note — and help other shoppers.");
        set("rrRatingLabel", "আপনার রেটিং", "Your rating");
        set("rrNoteLabel", "আপনার অভিজ্ঞতা / রিভিউ (ঐচ্ছিক)", "Your experience / review (optional)");
        set("rrNameLabel", "আপনার নাম (ঐচ্ছিক)", "Your name (optional)");
        set("rrNote", "রিভিউটি আগে আমাদের টিম যাচাই করবে — অনুমোদনের পর এখানে দেখাবে।",
                       "Your review is checked by our team first and appears here after approval.");
        var nameInp = document.getElementById("rrName");
        if (nameInp) nameInp.placeholder = L("আপনার নাম", "Your name");
        var noteInp = document.getElementById("rrNoteText");
        if (noteInp) noteInp.placeholder = L("পণ্য আর ডেলিভারি কেমন ছিল?", "How was the product and delivery?");
        rrPaintStars();
        var btn = document.getElementById("rrSubmit");
        if (btn){
          btn.disabled = RR.busy;
          btn.textContent = RR.busy ? L("জমা হচ্ছে…", "Submitting…") : L("রিভিউ জমা দিন", "Submit review");
        }
      }
      function renderRealReviews(){
        var gal = document.getElementById("rrGallery");
        var empty = document.getElementById("rrEmpty");
        if (!gal || !empty) return;
        rrPaintLabels();
        var rows = RR.rows;
        var sig = lang + "|" + (rows === null ? "loading" : rows.map(function(r){
          return r.id + ":" + (r.image_url || "") + ":" + rrRatingVal(r) + ":" + (r.note || "") + ":" + (r.customer_name || "") + ":" + (r.source || "");
        }).join(",")) + "|" + (RR.error ? "err" : "");
        if (sig === RR.sig) return;
        RR.sig = sig;
        var avgEl = document.getElementById("rrAverage");
        function paintAverage(){
          if (!avgEl) return;
          if (!rows || !rows.length){ avgEl.hidden = true; avgEl.innerHTML = ""; return; }
          var rated = rows.map(rrRatingVal).filter(function(n){ return n > 0; });
          var countText = L(bnDigits(rows.length) + "টি রিভিউ", rows.length + (rows.length === 1 ? " review" : " reviews"));
          if (!rated.length){
            avgEl.hidden = false;
            avgEl.innerHTML = '<span>' + esc(countText) + '</span>';
            return;
          }
          var avg = rated.reduce(function(a, b){ return a + b; }, 0) / rated.length;
          var avgText = (Math.round(avg * 10) / 10).toFixed(1);
          avgEl.hidden = false;
          avgEl.innerHTML = rrStarsHTML(Math.round(avg)) +
            '<strong>' + esc(lang === "bn" ? bnDigits(avgText) : avgText) + ' / ' + esc(bnDigits(5)) + '</strong>' +
            '<span>' + esc(countText) +
            (rated.length !== rows.length
              ? esc(L(" (" + bnDigits(rated.length) + "টি রেটিং থেকে)", " (from " + rated.length + (rated.length === 1 ? " rating" : " ratings") + ")"))
              : '') + '</span>';
        }
        if (rows === null){
          paintAverage();
          gal.innerHTML = "";
          empty.hidden = false;
          empty.textContent = L("রিভিউ লোড হচ্ছে…", "Loading reviews…");
          return;
        }
        paintAverage();
        if (!rows.length){
          gal.innerHTML = "";
          empty.hidden = false;
          empty.textContent = RR.error
            ? L("রিভিউ এখন লোড করা যাচ্ছে না — একটু পরে আবার দেখুন। আপনার রিভিউ নিচে জমা দিতে পারবেন।",
                "Reviews could not be loaded right now — please check back shortly. You can still submit your review below.")
            : L("এখনো কোনো রিভিউ প্রকাশিত হয়নি। Viral Bazar থেকে কিনে থাকলে নাম, স্টার রেটিং আর অভিজ্ঞতা লিখে নিচে রিভিউ দিন — যাচাইয়ের পর সেটাই হবে প্রথম আসল রিভিউ।",
                "No reviews have been published yet. If you bought from Viral Bazar, leave your name, a star rating and a note below — after approval it will be the first real review here.");
          return;
        }
        empty.hidden = true;
        gal.innerHTML = rows.map(function(r){
          var name = String(r.customer_name || "").trim() || L("ক্রেতা", "Customer");
          var rating = rrRatingVal(r);
          var note = String(r.note || "").trim();
          var alt = L("ক্রেতার রিভিউ ছবি", "Customer review photo");
          return '<figure class="rr-card">' +
            (r.image_url
              ? '<a href="' + esc(vbSafeUrl(r.image_url)) + '" target="_blank" rel="noopener" aria-label="' + esc(alt) + '">' +
                '<img src="' + esc(vbSafeUrl(r.image_url)) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" /></a>'
              : '') +
            '<figcaption>' +
            (rating ? rrStarsHTML(rating) : '') +
            (note ? '<p class="rr-note-text">' + esc(note) + '</p>' : '') +
            '<span class="rr-meta-row"><strong>' + esc(name) + '</strong>' +
            (r.created_at ? '<span class="rr-date">' + esc(fmtDate(r.created_at)) + '</span>' : '') +
            '</span></figcaption></figure>';
        }).join("");
      }
      function rrFetchApproved(){
        if (RR.loading || !document.getElementById("rrGallery")) return;
        if (!osConfigured()){ RR.rows = []; RR.error = true; renderRealReviews(); return; }
        RR.loading = true;
        var url = sbBase() + "/rest/v1/review_screenshots?select=id,customer_name,source,image_url,rating,note,status,created_at&status=eq.approved&order=created_at.desc&limit=60";
        function rrAttempt(u, headers){
          return sbFetchCore(u, { method: "GET", headers: headers }).then(sbParse).catch(function(){ return null; });
        }
        function rrGood(r){ return !!(r && r.ok && Array.isArray(r.data)); }
        /* Same three shapes as dynRest, ending with the preflight-free
           simple request (apikey in query, no custom headers). */
        rrAttempt(url, rrAnonHeaders(false))
          .then(function(r){ return rrGood(r) ? r : rrAttempt(sbWithKey(url), { "Authorization": "Bearer " + SETTINGS.order_system.supabaseAnonKey }); })
          .then(function(r){ return rrGood(r) ? r : rrAttempt(sbWithKey(url), {}); })
          .then(function(r){
          RR.loading = false;
          if (r && r.ok && Array.isArray(r.data)){
            RR.rows = r.data.filter(function(x){
                return x && (rrSafeImgUrl(x.image_url) || rrRatingVal(x) || String(x.note || "").trim());
              })
              .map(function(x){ x.image_url = rrSafeImgUrl(x.image_url); return x; });
            RR.error = false;
          } else { RR.rows = RR.rows || []; RR.error = true; }
          renderRealReviews();
        }).catch(function(){
          RR.loading = false; RR.rows = RR.rows || []; RR.error = true; renderRealReviews();
        });
      }
      function rrFileProblem(file){
        if (!file) return null;
        if (file.type && file.type.indexOf("image/") !== 0)
          return ["শুধু ছবি আপলোড করা যাবে — রিভিউয়ের ছবি (PNG/JPG/WebP) দিন।",
                  "Only images can be uploaded — please choose a review photo (PNG/JPG/WebP)."];
        if (file.size > 8 * 1024 * 1024)
          return ["ছবিটি ৮ MB-এর বেশি বড় — ছোট করে আবার আপলোড করুন।", "That image is larger than 8 MB — please upload a smaller one."];
        return null;
      }
      function rrExtFor(file){
        var byType = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
        if (byType[file.type]) return byType[file.type];
        var m = String(file.name || "").toLowerCase().match(/\.(png|jpe?g|webp|gif)$/);
        return m ? (m[1] === "jpeg" ? "jpg" : m[1]) : "jpg";
      }
      function rrSubmit(ev){
        ev.preventDefault();
        if (RR.busy) return;
        var rating = RR.rating >= 1 && RR.rating <= 5 ? RR.rating : 0;
        if (!rating){
          rrSetMsg("err", "স্টার রেটিং দিন — ১ থেকে ৫ স্টারের মধ্যে আপনার রেটিং বেছে নিন।",
                          "Please give a star rating — pick 1 to 5 stars.");
          var firstStar = document.querySelector("[data-rr-star]");
          if (firstStar) firstStar.focus();
          return;
        }
        if (!osConfigured()){
          rrSetMsg("err", "এই মুহূর্তে রিভিউ জমা দেওয়া যাচ্ছে না — WhatsApp বা Messenger-এ রিভিউটি পাঠিয়ে দিন, আমরা বসিয়ে দেব।",
                          "Reviews cannot be submitted right now — please send your review on WhatsApp or Messenger and we will add it.");
          return;
        }
        var name = (document.getElementById("rrName").value || "").trim().slice(0, 80);
        var note = ((document.getElementById("rrNoteText") || {}).value || "").trim().slice(0, 500);
        /* Customers: name + note + stars only — never a photo. */
        var row = { customer_name: name || null, source: "other", image_url: null,
                    rating: rating, note: note || null, status: "pending" };
        RR.busy = true; rrPaintLabels();
        var insHeaders = rrAnonHeaders(true); insHeaders["Prefer"] = "return=minimal";
        sbFetchCore(sbBase() + "/rest/v1/review_screenshots",
          { method: "POST", headers: insHeaders, body: JSON.stringify(row) }).then(sbParse).catch(function(){
            var h2 = { "Authorization": "Bearer " + SETTINGS.order_system.supabaseAnonKey,
                       "Content-Type": "application/json", "Prefer": "return=minimal" };
            return sbFetchCore(sbWithKey(sbBase() + "/rest/v1/review_screenshots"),
              { method: "POST", headers: h2, body: JSON.stringify(row) }).then(sbParse);
          }).then(function(ins){
            if (!ins || !ins.ok) throw new Error("insert " + (ins ? ins.status : 0));
            RR.busy = false;
            RR.rating = 0;
            var form = document.getElementById("rrForm");
            if (form) form.reset();
            rrPaintLabels();
            rrSetMsg("ok", "ধন্যবাদ! আপনার রিভিউ জমা হয়েছে — আমাদের টিম যাচাই করে অনুমোদন দিলেই এটি এই পেজের নিচে দেখাবে।",
                           "Thank you! Your review has been submitted — it will appear at the bottom of this page once our team approves it.");
            showToast(L("রিভিউ জমা হয়েছে ✓", "Review submitted ✓"));
          }).catch(function(){
            RR.busy = false; rrPaintLabels();
            rrSetMsg("err", "রিভিউ জমা হয়নি — ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন। বারবার হলে WhatsApp বা Messenger-এ রিভিউটি পাঠিয়ে দিন।",
                            "Your review did not go through — please check your connection and try again. If it keeps failing, send your review on WhatsApp or Messenger.");
          });
      }
      function bindRealReviews(){
        var form = document.getElementById("rrForm");
        if (!form || form.getAttribute("data-rr-bound")) return;
        form.setAttribute("data-rr-bound", "1");
        form.addEventListener("submit", rrSubmit);
        document.querySelectorAll("[data-rr-star]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var n = Number(btn.getAttribute("data-rr-star"));
            RR.rating = RR.rating === n ? 0 : n;
            rrPaintStars();
            var msg = document.getElementById("rrMsg");
            if (msg && RR.rating) msg.className = "rr-msg";
          });
        });
        rrPaintStars();
      }

      /* ---------- quick view ---------- */
      var qvId = null, qvQty = 1, qvVariant = 0;
      function closeQV(){ /* quick-view modal removed — product page replaces it */ }
      /* Product click opens the dedicated detail sub-page. */
      function openQV(id){ openProductPage(id); }

