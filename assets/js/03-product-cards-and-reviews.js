/* ============================================================
   Viral Bazar — 03-product-cards-and-reviews.js
   Product cards, homepage sections, testimonials, real customer reviews, quick view.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ---------- product cards ---------- */
      function cardHTML(p, eager){
        var off = offPct(p);
        var cardImg = productCardImage(p), fullImg = productFullImage(p);
        var wished = wishlist[p.id] ? " wished" : "";
        var cols = productColours(p);
        var sel = Math.min(swatchSel[p.id] || 0, Math.max(0, cols.length - 1));
        var swHTML = cols.map(function(c, i){
          return '<button type="button" class="sw' + (i === sel ? " on" : "") + '" style="background:' + esc(c.hex || "#999") + '" data-swatch="' + esc(p.id) + '" data-swatch-idx="' + i + '" aria-label="' + s("colour") + " " + esc(colourLabelOf(c)) + ' — ' + esc(pname(p)) + '" aria-pressed="' + (i === sel) + '"></button>';
        }).join("");
        return '<article class="p-card"><div class="p-media">' +
          '<button type="button" class="p-media-btn" data-qv="' + esc(p.id) + '" aria-label="' + esc(pname(p)) + ' — ' + s("pd_desc") + '">' +
          (cardImg ? '<img src="' + esc(cardImg) + '" alt="' + esc(pname(p)) + '" width="600" height="600" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async" data-ph="' + esc(p.cat) + '"' + (fullImg && fullImg !== cardImg ? ' data-fallback="' + esc(fullImg) + '"' : '') + ' />' : '<div class="ph">' + esc(catLabel(p.cat)) + '</div>') +
          (off > 0 ? '<span class="off-badge">−' + bnDigits(off) + '%</span>' : '') +
          (p.badge ? '<span class="hot-badge" style="top:' + (off > 0 ? "3.15rem" : "1.55rem") + '">' + esc(p.badge) + '</span>' : '') +
          (!p.in_stock ? '<span class="oos">' + s("out_of_stock") + '</span>' : '') +
          '</button>' +
          '<div class="p-actions">' +
            '<button type="button" class="p-act' + wished + '" data-wish="' + esc(p.id) + '" aria-label="' + s("wishlist") + ': ' + esc(pname(p)) + '">' + ICONS.heart + '</button>' +
            '<button type="button" class="p-act" data-share="' + esc(p.id) + '" aria-label="' + s("share_link") + ': ' + esc(pname(p)) + '">' + ICONS.share + '</button>' +
          '</div>' +
          '</div><div class="p-body">' +
          '<h3 class="p-name"><button type="button" data-qv="' + esc(p.id) + '">' + esc(pname(p)) + '</button></h3>' +
          '<p class="p-variant">' + esc(catLabel(p.cat)) + '</p>' +
          '<div class="p-foot"><div class="price-row"><span class="price-group"><span class="price">' + taka(p.price) + '</span>' +
          (off > 0 ? '<span class="old-price">' + taka(p.old_price) + '</span>' : '') +
          '</span></div>' +
          (cols.length ? '<div class="swatches" role="group" aria-label="' + s("select_colour") + '">' + swHTML + '</div>' : '') +
          '<p class="p-stock ' + stockInfo(p).cls + '">' + esc(stockInfo(p).short) + '</p>' +
          '<div class="p-cta">' +
            '<button type="button" class="p-add-btn" ' + (!p.in_stock ? "disabled" : "") + ' data-add="' + esc(p.id) + '" aria-label="' + s("add_to_cart") + ': ' + esc(pname(p)) + '">' + ICONS.bag + '<span>' + s("add_to_cart") + '</span></button>' +
            '<button type="button" class="buy-now-btn" ' + (!p.in_stock ? "disabled" : "") + ' data-buynow="' + esc(p.id) + '" aria-label="' + s("buy_now") + ': ' + esc(pname(p)) + '">' + s("buy_now") + '</button>' +
          '</div></div></div></article>';
      }
      function renderFeatured(){
        var feat = FEATURED_IDS.map(function(id){ return prodById(id); }).filter(Boolean);
        document.getElementById("featGrid").innerHTML = feat.map(function(p, i){ return cardHTML(p, i < 4); }).join("");
        var sec = document.getElementById("featSec");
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
        grid.innerHTML = shown.map(cardHTML).join("");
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
        var rows = [[s("svc1_t"), s("svc1_d")], [s("svc2_t"), s("svc2_d")], [s("svc3_t"), s("svc3_d")], [s("svc4_t"), s("svc4_d")]];
        document.getElementById("svcRow").innerHTML = rows.map(function(r, i){
          return '<div class="svc"><span class="ic">' + SVC_ICONS[i] + '</span><div><p class="tt">' + esc(r[0]) + '</p><p class="td">' + esc(r[1]) + '</p></div></div>';
        }).join("");
      }
      function renderCats(){
        document.getElementById("catGrid").innerHTML = Object.keys(CATS).map(function(k){
          var count = PRODUCTS.filter(function(p){ return p.cat === k; }).length;
          return '<button type="button" class="cat-card" data-goto-cat="' + esc(k) + '">' +
            (CATS[k].img ? '<img src="' + esc(preferLocalProductImage(CATS[k].img, false)) + '" alt="' + esc(catLabel(k)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(k) + '" data-phclass="ph" />' : '') +
            '<span><span class="cn">' + esc(catLabel(k)) + '</span>' +
            '<span class="cc">' + bnDigits(count) + ' ' + s("items_count") + '</span>' +
            '<span class="ca">' + s("shop_cat") + '</span></span></button>';
        }).join("");
        document.getElementById("footCats").innerHTML = Object.keys(CATS).map(function(k){
          return '<button type="button" class="flink" data-goto-cat="' + esc(k) + '">' + esc(catLabel(k)) + '</button>';
        }).join("");
      }
      function renderTips(){
        var tipsSec = document.getElementById("tips");
        if (tipsSec) tipsSec.hidden = !TIPS.length;
        document.getElementById("tipsGrid").innerHTML = TIPS.map(function(tp){
          var title = lang === "bn" ? (tp.t_bn || tp.t_en) : (tp.t_en || tp.t_bn);
          var desc = lang === "bn" ? (tp.d_bn || tp.d_en) : (tp.d_en || tp.d_bn);
          return '<article class="tip-card"><img src="' + esc(preferLocalProductImage(tp.img, false)) + '" alt="' + esc(title) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + tp.cat + '" />' +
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
              ? '<a href="' + esc(r.image_url) + '" target="_blank" rel="noopener" aria-label="' + esc(alt) + '">' +
                '<img src="' + esc(r.image_url) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" /></a>'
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

