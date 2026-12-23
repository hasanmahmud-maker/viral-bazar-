/* ============================================================
   Viral Bazar — 17-shop-design-behaviour.js
   Shop design behaviour: sidebar/nav, pills, hero slides, trending row, card enhancement.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */

      /* ===== Viral Bazar red/black redesign behaviour ===== */
      (function(){
        var VB_STR = {
          home:["হোম","Home"], all_products:["সব পণ্য","All Products"],
          categories:["ক্যাটাগরি","Categories"], brands:["ব্র্যান্ড","Brands"],
          deals:["ডিল ও অফার","Deals & Offers"], new_arrivals:["নতুন পণ্য","New Arrivals"],
          trending:["ট্রেন্ডিং","Trending"], my_account:["আমার অ্যাকাউন্ট","My Account"],
          wishlist:["উইশলিস্ট","Wishlist"], cart:["কার্ট","Cart"],
          track_order:["অর্ডার ট্র্যাক","Track Order"], help:["হেল্প ও সাপোর্ট","Help & Support"],
          about:["আমাদের সম্পর্কে","About Us"], contact:["যোগাযোগ","Contact Us"],
          rights:["সর্বস্বত্ব সংরক্ষিত।","All rights reserved."],
          promo1_d:["পণ্য হাতে পেয়ে টাকা দিন","Pay when your order arrives"],
          promo2_t:["বাছাই করা পণ্য","Featured Products"], promo2_d:["আমাদের বাছাই দেখুন","See our picks"],
          trending_title:["ট্রেন্ডিং এখন","Trending Now"], view_all:["সব দেখুন →","View All →"],
          best_deal_t:["বাছাই করা","Featured"], best_deal_em:["পণ্যসমূহ","Products"],
          best_deal_d:["আমাদের বাছাই করা পণ্যগুলো দেখুন — ক্যাশ অন ডেলিভারি।","See our hand-picked products — cash on delivery."],
          shop_now:["এখনই কিনুন","Shop Now"],
          profile_t:["আমার অ্যাকাউন্ট","My Account"], profile_d:["অর্ডার ও ট্র্যাকিং","Orders & tracking"],
          all_pill:["সব","All"],
          search_btn:["খুঁজুন","Search"],
          chip_all:["সব পণ্য","All Products"], chip_home:["ঘরোয়া","Household"],
          chip_games:["গেমস","Games"], chip_decor:["শোপিস","Showpieces"],
          chip_deals:["অফার ও ট্রেন্ডিং","Offers & Trending"]
        };
        function vbT(k){
          var ov = window.VB_TEXT_OVERRIDES && window.VB_TEXT_OVERRIDES[k];
          if (ov && (ov.bn || ov.en)) return lang === "bn" ? (ov.bn || ov.en) : (ov.en || ov.bn);
          var v = VB_STR[k]; return v ? v[lang === "bn" ? 0 : 1] : k;
        }
        function $(id){ return document.getElementById(id); }
        function scrollToEl(el){ if (el) el.scrollIntoView({ behavior:"smooth", block:"start" }); }

        /* ---- extra product filtering (deals / new / trending / brand) ---- */
        var vbFilter = null;
        var origVisible = visibleProducts;
        visibleProducts = function(){
          var list = origVisible();
          if (vbFilter === "deals") list = list.filter(function(p){ return offPct(p) > 0; }).sort(function(a,b){ return offPct(b) - offPct(a); });
          else if (vbFilter === "new") list = list.slice().sort(function(a,b){
            var ta = Date.parse(a.created_at || "") || 0, tb = Date.parse(b.created_at || "") || 0;
            if (ta !== tb) return tb - ta;
            return (a.pop||99) - (b.pop||99);
          });
          else if (vbFilter === "trending") list = list.slice().sort(function(a,b){ return (a.pop||99) - (b.pop||99); });
          else if (vbFilter && vbFilter.indexOf("brand:") === 0){
            var br = vbFilter.slice(6);
            list = list.filter(function(p){ return (p.brand || "") === br; });
          }
          return list;
        };
        function clearVbFilter(){ vbFilter = null; }

        /* ---- language for new UI ---- */
        function updatePromoOff(){
          var el = $("vbPromoOff"); if (!el) return;
          var ov = window.VB_TEXT_OVERRIDES || {};
          var custom = (ov.discount_label && (ov.discount_label.bn || ov.discount_label.en)) ? ov.discount_label : ov.promo1_t;
          if (custom && (custom.bn || custom.en)){ el.textContent = lang === "bn" ? (custom.bn || custom.en) : (custom.en || custom.bn); return; }
          /* No discount claim unless the admin sets a real
             discount_label in shop settings / customizer. */
          el.textContent = lang === "bn" ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery";
        }
        function applyVbLang(){
          document.querySelectorAll("[data-vb-i18n]").forEach(function(el){
            el.textContent = vbT(el.getAttribute("data-vb-i18n"));
          });
          document.querySelectorAll(".vb-year").forEach(function(el){ el.textContent = bnDigits(new Date().getFullYear()); });
          var heroSearchBtn = $("heroSearchBtn");
          if (heroSearchBtn) heroSearchBtn.textContent = vbT("search_btn");
          document.querySelectorAll(".hero-chips [data-hero-cat]").forEach(function(b){
            b.textContent = vbT("chip_" + b.getAttribute("data-hero-cat"));
          });
          updatePromoOff();
          buildSubs();
        }

        /* ---- live counts ---- */
        function syncCounts(){
          var w = wishCountTotal(), c = cartCountTotal(), o = orders.length;
          if ($("vbWishCnt")) $("vbWishCnt").textContent = bnDigits(w);
          if ($("vbCartCnt")) $("vbCartCnt").textContent = bnDigits(c);
          var bw = $("vbBottomWish"), bc = $("vbBottomCart");
          if (bw){ bw.textContent = bnDigits(w); bw.style.display = w > 0 ? "flex" : "none"; }
          if (bc){ bc.textContent = bnDigits(c); bc.style.display = c > 0 ? "flex" : "none"; }
        }

        /* ---- sidebar submenus ---- */
        function buildSubs(){
          var catSub = $("vbCatSub"), brandSub = $("vbBrandSub");
          if (catSub){
            catSub.innerHTML = '<button type="button" data-vb-cat="all"><span class="vb-lab">' + esc(vbT("all_products")) + '</span></button>' +
              Object.keys(CATS).map(function(k){
                return '<button type="button" data-vb-cat="' + esc(k) + '"><span class="vb-lab">' + esc(catLabel(k)) + '</span></button>';
              }).join("");
          }
          if (brandSub){
            var brands = [];
            PRODUCTS.forEach(function(p){ if (p.brand && brands.indexOf(p.brand) < 0) brands.push(p.brand); });
            brandSub.innerHTML = brands.map(function(b){ return '<button type="button" data-vb-brand="' + esc(b) + '"><span class="vb-lab">' + esc(b) + '</span></button>'; }).join("");
            var brandBtn = document.querySelector('#vbNav > button[data-vb-nav="brands"]');
            if (brandBtn) brandBtn.style.display = brands.length ? "" : "none";
            if (!brands.length) brandSub.classList.remove("open");
          }
          syncSubActive();
        }
        function syncSubActive(){
          document.querySelectorAll("[data-vb-cat]").forEach(function(b){
            b.classList.toggle("on", !vbFilter && activeCat === b.getAttribute("data-vb-cat"));
          });
          document.querySelectorAll("[data-vb-brand]").forEach(function(b){
            b.classList.toggle("on", vbFilter === "brand:" + b.getAttribute("data-vb-brand"));
          });
        }

        /* ---- category pills ---- */
        var PILL_ICONS = {
          all:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
          deals:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.6 2.6 21.4 11.4a2 2 0 0 1 0 2.8l-7.2 7.2a2 2 0 0 1-2.8 0L2.6 12.6A2 2 0 0 1 2 11.2V4a2 2 0 0 1 2-2h7.2a2 2 0 0 1 1.4.6Z"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor"/></svg>',
          new:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.2"/></svg>',
          trending:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'
        };
        function pillHTML(key, label){
          return '<button type="button" class="cat-card vb-pill" data-vb-pill="' + key + '"><span class="vb-pill-ic">' + PILL_ICONS[key] + '</span><span><span class="cn">' + esc(label) + '</span></span></button>';
        }
        function ensurePills(){
          return; /* reference category strip: six tall cards, no pills */
          var grid = $("catGrid"); if (!grid) return;
          if (!grid.querySelector('[data-vb-pill="all"]')){
            grid.insertAdjacentHTML("afterbegin", pillHTML("all", vbT("all_pill")));
          }
          ["deals","new","trending"].forEach(function(k){
            if (!grid.querySelector('[data-vb-pill="' + k + '"]')){
              grid.insertAdjacentHTML("beforeend", pillHTML(k, vbT(k === "new" ? "new_arrivals" : k)));
            }
          });
          syncPills();
        }
        function syncPills(){
          document.querySelectorAll("[data-vb-pill]").forEach(function(b){
            var k = b.getAttribute("data-vb-pill");
            b.classList.toggle("on", k === "all" ? (!vbFilter && activeCat === "all") : vbFilter === k);
          });
          document.querySelectorAll("#catGrid [data-goto-cat]").forEach(function(b){
            b.classList.toggle("on", !vbFilter && activeCat === b.getAttribute("data-goto-cat"));
          });
          syncSubActive();
        }

        /* ---- card enhancement: rating row ---- */
        function enhanceCards(scope){
          if (!scope) return;
          scope.querySelectorAll(".p-card:not([data-vb])").forEach(function(card){
            card.setAttribute("data-vb", "1");
            var addBtn = card.querySelector("[data-add]");
            var wishBtn = card.querySelector("[data-wish]");
            var id = addBtn ? addBtn.getAttribute("data-add") : (wishBtn ? wishBtn.getAttribute("data-wish") : null);
            var p = id ? prodById(id) : null;
            if (addBtn) addBtn.setAttribute("title", s("add_to_cart"));
            if (!p || !p.rating || !p.reviews) return;
            var nameEl = card.querySelector(".p-name");
            if (!nameEl) return;
            var r = document.createElement("div");
            r.className = "vb-rating";
            r.innerHTML = '<span class="vb-star" aria-hidden="true">★</span><strong>' + bnDigits(Number(p.rating).toFixed(1)) + '</strong><span>(' + bnDigits(p.reviews) + ')</span>';
            nameEl.insertAdjacentElement("afterend", r);
          });
        }

        /* ---- best-deal tile in featured grid ---- */
        function ensureDealTile(){
          return; /* no deal tile in the reference dark grid */
          var grid = $("featGrid"); if (!grid || !PRODUCTS.length) return;
          if (grid.querySelector(".vb-deal-tile")) return;
          var tile = document.createElement("div");
          tile.className = "vb-deal-tile";
          tile.innerHTML = '<svg class="vb-gift" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9"/><path d="M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3ZM12 8a3 3 0 1 0-3-3c0 2 3 3 3 3Z"/></svg>' +
            '<strong>' + esc(vbT("best_deal_t")) + '<br /><em>' + esc(vbT("best_deal_em")) + '</em></strong>' +
            '<span>' + esc(vbT("best_deal_d")) + '</span>' +
            '<button type="button" data-vb-deal>' + esc(vbT("shop_now")) + ' →</button>';
          grid.appendChild(tile);
        }

        /* ---- trending section ---- */
        var trendSig = "";
        function renderTrending(){
          if (typeof renderFeatured === "function") renderFeatured();
          return; /* dark section = featured four, reference grid */
          var grid = $("trendGrid"); if (!grid) return;
          var sorted = PRODUCTS.slice().sort(function(a,b){ return (a.pop||99) - (b.pop||99); });
          var flagged = sorted.filter(function(p){ return p.trending; });
          var picks = (flagged.length ? flagged : sorted.filter(function(p){ return FEATURED_IDS.indexOf(p.id) < 0; })).slice(0, 5);
          if (picks.length < 5) picks = picks.concat(sorted.filter(function(p){ return picks.indexOf(p) < 0; })).slice(0, 5);
          var sec = $("vbTrending");
          if (sec) sec.hidden = !picks.length;
          var sig = lang + "|" + picks.map(function(p){ return p.id; }).join(",") + "|" + Object.keys(wishlist).join(",") + "|" + JSON.stringify(swatchSel);
          if (sig === trendSig) return;
          trendSig = sig;
          grid.innerHTML = picks.map(function(p){ return cardHTML(p, false, false); }).join("");
          enhanceCards(grid);
        }
        function cardClick(e){
          if (!e.target.closest) return;
          var swb = e.target.closest("button[data-swatch]");
          if (swb){ swatchSel[swb.getAttribute("data-swatch")] = parseInt(swb.getAttribute("data-swatch-idx"), 10); trendSig = ""; renderProducts(); renderFeatured(); renderTrending(); return; }
          var sh = e.target.closest("button[data-share]");
          if (sh){ shareProduct(prodById(sh.getAttribute("data-share"))); return; }
          var bn = e.target.closest("button[data-buynow]");
          if (bn && !bn.disabled){ buyNow(bn.getAttribute("data-buynow"), 1); return; }
          var w = e.target.closest("button[data-wish]");
          var q = e.target.closest("[data-qv]");
          var a = e.target.closest("button[data-add]");
          if (w) toggleWish(w.getAttribute("data-wish"));
          else if (a && !a.disabled) addToCart(a.getAttribute("data-add"));
          else if (q) openQV(q.getAttribute("data-qv"));
        }
        if ($("trendGrid")) $("trendGrid").addEventListener("click", cardClick);

        /* ---- navigation actions ---- */
        function setActiveNav(key){
          document.querySelectorAll("#vbNav > button[data-vb-nav]").forEach(function(b){
            b.classList.toggle("on", b.getAttribute("data-vb-nav") === key);
          });
          document.querySelectorAll(".vb-bottomnav button").forEach(function(b){
            b.classList.toggle("on", b.getAttribute("data-vb-nav") === key);
          });
        }
        function closeMobileNav(){
          var mm = $("mobileMenu"); if (mm) mm.classList.add("hidden");
          var sb = $("vbSidebar"); if (sb) sb.classList.remove("open");
          var sc = $("vbScrim"); if (sc) sc.classList.remove("show");
          var bg = $("vbBurger"); if (bg) bg.setAttribute("aria-expanded", "false");
          if (typeof syncDrawerA11y === "function") syncDrawerA11y();
        }
        function goFilter(key){
          vbFilter = key;
          renderProducts();
          syncPills();
          scrollToEl($("products"));
        }
        function navAction(key){
          if (key === "categories" || key === "brands"){
            if (window.innerWidth >= 1024) document.body.classList.remove("vb-collapsed");
            var sub = $(key === "categories" ? "vbCatSub" : "vbBrandSub");
            var btn = document.querySelector('#vbNav > button[data-vb-nav="' + key + '"]');
            var open = sub.classList.toggle("open");
            if (btn){ btn.classList.toggle("open", open); btn.setAttribute("aria-expanded", open ? "true" : "false"); }
            return;
          }
          setActiveNav(key);
          closeMobileNav();
          if (key === "home"){
            clearVbFilter(); setCat("all"); setSearch(""); syncPills();
            window.scrollTo({ top:0, behavior:"smooth" });
          } else if (key === "all"){
            clearVbFilter(); setCat("all"); setSearch(""); syncPills();
            scrollToEl($("products"));
          } else if (key === "deals" || key === "new"){
            goFilter(key);
          } else if (key === "trending"){
            scrollToEl($("vbTrending"));
          } else if (key === "account"){
            openAccount();
          } else if (key === "wishlist"){
            openWish();
          } else if (key === "cart"){
            openCart(); showStep(1);
          } else if (key === "track"){
            openTrack();
          } else if (key === "help"){
            window.open(waLink(SETTINGS.whatsapp), "_blank");
          } else if (key === "about"){
            scrollToEl($("about"));
          } else if (key === "contact"){
            scrollToEl(document.querySelector("footer"));
          } else if (key === "catscroll"){
            scrollToEl($("categories"));
          }
        }
        document.querySelectorAll("[data-vb-nav]").forEach(function(el){
          el.addEventListener("click", function(e){
            e.preventDefault();
            navAction(el.getAttribute("data-vb-nav"));
          });
        });
        $("vbCatSub").addEventListener("click", function(e){
          var b = e.target.closest ? e.target.closest("[data-vb-cat]") : null;
          if (!b) return;
          clearVbFilter();
          setCat(b.getAttribute("data-vb-cat"));
          setActiveNav("categories");
          closeMobileNav();
          syncPills();
          scrollToEl($("products"));
        });
        $("vbBrandSub").addEventListener("click", function(e){
          var b = e.target.closest ? e.target.closest("[data-vb-brand]") : null;
          if (!b) return;
          var brand = b.getAttribute("data-vb-brand");
          setActiveNav("brands");
          closeMobileNav();
          if (brand){ goFilter("brand:" + brand); }
          else { clearVbFilter(); setCat("all"); syncPills(); scrollToEl($("products")); }
        });
        document.querySelectorAll("[data-vb-promo]").forEach(function(el){
          el.addEventListener("click", function(){
            var k = el.getAttribute("data-vb-promo");
            if (k === "deals"){ setActiveNav("deals"); goFilter("deals"); }
            else if (k === "featured"){ scrollToEl($("featGrid")); }
          });
        });
        var featEl=$("trendGrid"); if(featEl) featEl.addEventListener("click", function(e){
          if (e.target.closest && e.target.closest("[data-vb-deal]")){
            setActiveNav("deals"); goFilter("deals");
          }
        });
        $("catGrid").addEventListener("click", function(e){
          if (!e.target.closest) return;
          var pill = e.target.closest("[data-vb-pill]");
          if (pill){
            var k = pill.getAttribute("data-vb-pill");
            if (k === "all"){ clearVbFilter(); setCat("all"); syncPills(); scrollToEl($("products")); }
            else { setActiveNav(k); goFilter(k); }
          }
        });
        /* choosing a category/filter manually clears the extra filter */
        $("catGrid").addEventListener("click", function(e){
          if (e.target.closest && e.target.closest("[data-goto-cat]")){ clearVbFilter(); setTimeout(syncPills, 0); }
        }, true);
        $("filters").addEventListener("click", function(e){
          if (e.target.closest && e.target.closest("button[data-cat]")){ clearVbFilter(); setTimeout(syncPills, 0); }
        }, true);
        var profEl=$("vbProfile"); if(profEl) profEl.addEventListener("click", openAccount);

        /* ---- hamburger / mobile drawer ---- */
        var burgerEl = $("vbBurger");
        if (burgerEl) burgerEl.addEventListener("click", function(){
          var mm = $("mobileMenu");
          var open = mm ? mm.classList.toggle("hidden") === false : false;
          burgerEl.setAttribute("aria-expanded", open ? "true" : "false");
        });
        var scrimEl = $("vbScrim"); if (scrimEl) scrimEl.addEventListener("click", closeMobileNav);
        document.addEventListener("keydown", function(e){ if (e.key === "Escape") closeMobileNav(); });
        

        /* ---- hero slides (featured product card + dots) ---- */
        var slideIds = FEATURED_IDS.filter(function(id){ return !!prodById(id); }).slice(0, 3);
        if (!slideIds.length) slideIds = PRODUCTS.slice(0, 3).map(function(p){ return p.id; });
        var slideIdx = 0, slideId = slideIds[0] || null, slideTimer = null, slidePaused = false;
        var dotsWrap = $("vbDots");
        if (dotsWrap){
          dotsWrap.innerHTML = slideIds.map(function(_, i){
            return '<button type="button" data-vb-dot="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
          }).join("");
          dotsWrap.addEventListener("click", function(e){
            var b = e.target.closest ? e.target.closest("[data-vb-dot]") : null;
            if (b){ setSlide(parseInt(b.getAttribute("data-vb-dot"), 10)); restartSlides(); }
          });
        }
        function refreshSlideIds(){
          var ids = FEATURED_IDS.filter(function(id){ return !!prodById(id); }).slice(0, 3);
          if (!ids.length) ids = PRODUCTS.slice(0, 3).map(function(p){ return p.id; });
          if (ids.join(",") !== slideIds.join(",")){
            slideIds = ids; slideIdx = 0;
            if (dotsWrap) dotsWrap.innerHTML = slideIds.map(function(_, j){
              return '<button type="button" data-vb-dot="' + j + '" aria-label="Slide ' + (j + 1) + '"></button>';
            }).join("");
          }
        }
        function setSlide(i){
          return; /* reference hero: photo slides only, no product card */
          refreshSlideIds();
          var cap = document.querySelector(".vbh-caption");
          if (!slideIds.length){
            slideId = null;
            if (cap) cap.classList.add("vb-no-product");
            return;
          }
          slideIdx = ((i % slideIds.length) + slideIds.length) % slideIds.length;
          var p = prodById(slideIds[slideIdx]);
          if (!p) return;
          if (cap) cap.classList.toggle("vb-no-product", !(SETTINGS.hero_image || productCardImage(p)));
          slideId = p.id;
          var img = $("heroImg");
          if (img){
            var src = (slideIdx === 0 && SETTINGS.hero_image) ? preferLocalProductImage(SETTINGS.hero_image, false) : productCardImage(p);
            img.width = 600; img.height = 600; img.decoding = "async"; img.loading = "eager";
            if (img.getAttribute("src") !== src) img.setAttribute("src", src);
            img.alt = pname(p);
          }
          if ($("heroCapName")) $("heroCapName").textContent = pname(p);
          if ($("heroCapPrice")) $("heroCapPrice").textContent = taka(p.price);
          if (dotsWrap) dotsWrap.querySelectorAll("button").forEach(function(b, j){
            b.classList.toggle("on", j === slideIdx);
          });
        }
        function restartSlides(){
          return;
          if (slideTimer) clearInterval(slideTimer);
          if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          slideTimer = setInterval(function(){
            if (!slidePaused && !document.hidden) setSlide(slideIdx + 1);
          }, 6000);
        }
        var banner = document.querySelector(".vb-banner");
        if (banner){
          banner.addEventListener("mouseenter", function(){ slidePaused = true; });
          banner.addEventListener("mouseleave", function(){ slidePaused = false; });
          banner.addEventListener("focusin", function(){ slidePaused = true; });
          banner.addEventListener("focusout", function(){ slidePaused = false; });
        }
        document.addEventListener("click", function(e){
          if (e.target && e.target.id === "heroAdd" && slideId){
            e.preventDefault(); e.stopPropagation();
            addToCart(slideId, 1);
          }
          if (e.target && e.target.id === "heroOrder" && slideId){
            e.preventDefault(); e.stopPropagation();
            buyNow(slideId, 1);
          }
        }, true);

        /* ---- headline accent word ---- */
        var h1 = $("heroTitle");
        function accentH1(){
          return;
          if (!h1 || h1.querySelector(".vb-accent")) return;
          var text = h1.textContent.trim();
          if (!text) return;
          var words = text.split(/\s+/);
          if (words.length < 2) return;
          var take = lang === "en" && words.length > 3 ? 2 : 1;
          var head = words.slice(0, words.length - take).join(" ");
          var tail = words.slice(words.length - take).join(" ");
          h1.innerHTML = esc(head) + ' <span class="vb-accent">' + esc(tail) + '</span>';
        }
        if (h1 && window.MutationObserver){
          new MutationObserver(function(){ accentH1(); }).observe(h1, { childList:true });
        }

        /* ---- observers: keep new UI in sync with re-renders ---- */
        if (window.MutationObserver){
          new MutationObserver(function(){
            enhanceCards($("trendGrid"));
            ensureDealTile();
            renderTrending();
            syncCounts();
            updatePromoOff();
            setSlide(slideIdx);
          }).observe($("trendGrid"), { childList:true });
          new MutationObserver(function(){ enhanceCards($("grid")); }).observe($("grid"), { childList:true });
          new MutationObserver(function(){ ensurePills(); }).observe($("catGrid"), { childList:true });
          ["wishCount","cartCount","ordersCount"].forEach(function(id){
            var el = $(id);
            if (el) new MutationObserver(syncCounts).observe(el, { childList:true, attributes:true, attributeFilter:["style"] });
          });
          new MutationObserver(function(){
            applyVbLang();
            var tile = document.querySelector(".vb-deal-tile");
            if (tile) tile.remove();
            ensureDealTile();
            ensurePills();
            trendSig = "";
            renderTrending();
            enhanceCards($("trendGrid")); enhanceCards($("grid"));
            syncCounts(); syncPills();
            setSlide(slideIdx);
            accentH1();
          }).observe(document.documentElement, { attributes:true, attributeFilter:["lang"] });
        }

        /* ---- init ---- */
        applyVbLang();
        ensurePills();
        enhanceCards($("trendGrid"));
        enhanceCards($("grid"));
        ensureDealTile();
        renderTrending();
        syncCounts();
        syncPills();
        setSlide(0);
        restartSlides();
        accentH1();
      })();
    