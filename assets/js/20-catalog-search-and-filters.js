/* ============================================================
   Viral Bazar — 20-catalog-search-and-filters.js
   Catalog discovery: Bangla/English search, typeahead, facet filters, sorts, load-more pagination.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
/* ===== Phase 2 — Core Read Path (general products only, UI locked) =====
   Catalog discovery layer over the existing storefront:
   - Bangla/English multi-token search (name, description, SKU, brand,
     category) with relevance ranking and debounced typeahead suggestions
   - Facet filters: availability (in stock / pre-order), price range,
     offers only, brand (when brands exist), category counts
   - Extra sorts: newest, name A-Z, biggest discount
   - Load-more pagination with an honest "showing X of Y" count
   - URL query-state sync (?q=&cat=&sort=&min=&max=&stock=&offer=&brand=)
   - Live wiring: on the deployed site, queries go to the Phase 2 worker
     endpoint GET /api/catalog/search (Supabase catalog_search RPC) and its
     ordering/filtering is applied over the local catalogue objects, so
     cards, cart and checkout keep working exactly as before. Anywhere the
     endpoint is unreachable (preview), local filtering is the fallback.
   It wraps visibleProducts/renderProducts/renderFilters the same way the
   existing redesign layer does; no existing file or design token changes. */
(function () {
  "use strict";
  if (typeof visibleProducts !== "function" || typeof renderProducts !== "function") return;

  var PAGE = 12;
  var state = {
    avail: "",            /* "" | "in_stock" | "preorder" */
    min: null, max: null, /* price range, taka */
    offer: false,
    brand: "",
    limit: PAGE,
    slicing: false,
    sig: "",
    serverIds: null,      /* ordered SKUs from /api/catalog/search */
    serverKey: "",
    serverTotal: null
  };

  function bn() { return typeof lang !== "undefined" && lang === "bn"; }
  function T(b, e) { return bn() ? b : e; }
  function digits(v) { return typeof bnDigits === "function" ? bnDigits(v) : String(v); }
  function escHtml(v) { return typeof esc === "function" ? esc(v) : String(v == null ? "" : v); }
  function priceOf(p) { return Number(p && p.price) || 0; }
  function isPreorder(p) { return !!(p && (p.is_preorder || p.preorder)); }
  function inStock(p) { return !!(p && p.in_stock) || Number(p && p.stock) > 0; }

  /* ---------- search matching (BN + EN) ---------- */
  var BN_DIGITS = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
  function norm(v) {
    return String(v == null ? "" : v).toLowerCase()
      .replace(/[০-৯]/g, function (c) { return BN_DIGITS[c]; })
      .replace(/[-_/]+/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function haystack(p) {
    var catBn = "", catEn = "";
    if (typeof CATS !== "undefined" && CATS[p.cat]) { catBn = CATS[p.cat].bn || ""; catEn = CATS[p.cat].en || ""; }
    return norm([p.name_bn, p.name_en, p.desc_bn, p.desc_en, p.sku, p.id, p.brand, catBn, catEn].join(" "));
  }
  function matchRank(p, q) {
    var tokens = norm(q).split(" ").filter(Boolean);
    if (!tokens.length) return 0;
    var hay = haystack(p);
    for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return -1;
    var nameBn = norm(p.name_bn), nameEn = norm(p.name_en), sku = norm(p.sku || p.id);
    var whole = norm(q), rank = 10;
    if (nameBn.indexOf(whole) === 0 || nameEn.indexOf(whole) === 0) rank = 100;
    else if (nameBn.indexOf(whole) > -1 || nameEn.indexOf(whole) > -1) rank = 80;
    else if (sku.indexOf(whole) > -1) rank = 60;
    else if (tokens.every(function (t) { return nameBn.indexOf(t) > -1 || nameEn.indexOf(t) > -1; })) rank = 50;
    return rank;
  }
  function searchMatches(q, pool) {
    return pool.map(function (p) { return { p: p, r: matchRank(p, q) }; })
      .filter(function (x) { return x.r >= 0; })
      .sort(function (a, b) { return b.r - a.r || (a.p.pop || 99) - (b.p.pop || 99); })
      .map(function (x) { return x.p; });
  }

  /* ---------- facet + sort pipeline over the existing list ---------- */
  var prevVisible = visibleProducts;
  function baseList() {
    /* prevVisible applies category + the old substring search + old sorts.
       Clear the query so Phase 2 matching (SKU/brand/tokens) decides. */
    var saved = window.searchQuery;
    window.searchQuery = "";
    try { return prevVisible(); } finally { window.searchQuery = saved; }
  }
  function filteredList() {
    var list = baseList();
    var q = (window.searchQuery || "").trim();
    if (q) list = searchMatches(q, list);
    if (state.avail === "in_stock") list = list.filter(inStock);
    else if (state.avail === "preorder") list = list.filter(isPreorder);
    if (state.min != null) list = list.filter(function (p) { return priceOf(p) >= state.min; });
    if (state.max != null) list = list.filter(function (p) { return priceOf(p) <= state.max; });
    if (state.offer && typeof offPct === "function") list = list.filter(function (p) { return offPct(p) > 0; });
    if (state.brand) list = list.filter(function (p) { return (p.brand || "") === state.brand; });

    var sort = window.sortMode || "featured";
    if (sort === "newest") list = list.slice().sort(function (a, b) {
      var ta = Date.parse(a.created_at || "") || 0, tb = Date.parse(b.created_at || "") || 0;
      return tb - ta || (a.pop || 99) - (b.pop || 99);
    });
    else if (sort === "nameAsc") list = list.slice().sort(function (a, b) {
      var na = bn() ? (a.name_bn || a.name_en || "") : (a.name_en || a.name_bn || "");
      var nb = bn() ? (b.name_bn || b.name_en || "") : (b.name_en || b.name_bn || "");
      return na.localeCompare(nb, bn() ? "bn" : "en");
    });
    else if (sort === "discount" && typeof offPct === "function") list = list.slice().sort(function (a, b) {
      return offPct(b) - offPct(a) || priceOf(a) - priceOf(b);
    });

    /* Server ordering/filtering, when the live catalog endpoint answered
       for exactly this query state. Local objects stay authoritative for
       card rendering, price display and cart. */
    if (state.serverIds && state.serverKey === queryKey()) {
      var pos = {};
      state.serverIds.forEach(function (sku, i) { pos[String(sku).toUpperCase()] = i; });
      var known = list.filter(function (p) { return pos[String(p.sku || p.id).toUpperCase()] != null; })
        .sort(function (a, b) { return pos[String(a.sku || a.id).toUpperCase()] - pos[String(b.sku || b.id).toUpperCase()]; });
      if (state.serverTotal != null && state.serverTotal <= state.serverIds.length) list = known;
      else if (known.length) {
        var rest = list.filter(function (p) { return pos[String(p.sku || p.id).toUpperCase()] == null; });
        list = known.concat(rest);
      }
    }
    return list;
  }
  visibleProducts = function () {
    var list = filteredList();
    return state.slicing ? list.slice(0, state.limit) : list;
  };

  function queryKey() {
    return JSON.stringify([
      (window.searchQuery || "").trim(), window.activeCat || "all", window.sortMode || "featured",
      state.avail, state.min, state.max, state.offer, state.brand
    ]);
  }
  function anyFacet() {
    return !!(state.avail || state.min != null || state.max != null || state.offer || state.brand);
  }

  /* ---------- live catalog endpoint (deployed site only) ---------- */
  var serverTimer = null, serverDead = false;
  function serverSort() {
    var s = window.sortMode || "featured";
    if (s === "priceAsc") return "price_asc";
    if (s === "priceDesc") return "price_desc";
    if (s === "nameAsc") return "name";
    if (s === "newest") return "newest";
    return null; /* featured/popular/discount stay local unless searching */
  }
  function scheduleServer() {
    if (serverDead || typeof fetch !== "function") return;
    var host = "";
    try { host = location.hostname || ""; } catch (e) { return; }
    if (!/(^|\.)pages\.dev$/.test(host) && host.indexOf("viral-bazar") < 0) return;
    var q = (window.searchQuery || "").trim();
    if (!q && !serverSort() && !anyFacet() && (window.activeCat || "all") === "all") return;
    var key = queryKey();
    if (state.serverKey === key && state.serverIds) return;
    clearTimeout(serverTimer);
    serverTimer = setTimeout(function () {
      var params = new URLSearchParams();
      if (q) params.set("q", q);
      if ((window.activeCat || "all") !== "all") params.set("category", window.activeCat);
      if (state.min != null) params.set("min", state.min);
      if (state.max != null) params.set("max", state.max);
      if (state.avail) params.set("availability", state.avail);
      params.set("sort", serverSort() || "newest");
      params.set("page", "1");
      params.set("per_page", "100");
      fetch("/api/catalog/search?" + params.toString(), { headers: { "Accept": "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (data) {
          if (!data || data.success === false || !Array.isArray(data.items)) throw new Error("shape");
          state.serverIds = data.items.map(function (it) { return it.sku || it.id; }).filter(Boolean);
          state.serverTotal = typeof data.total === "number" ? data.total : state.serverIds.length;
          state.serverKey = key;
          if (queryKey() === key) renderProducts();
        })
        .catch(function () { serverDead = true; /* local filtering remains */ });
    }, 350);
  }

  /* ---------- facet bar UI ---------- */
  var bar = null, moreWrap = null;
  function brands() {
    var out = [];
    (window.PRODUCTS || []).forEach(function (p) { if (p.brand && out.indexOf(p.brand) < 0) out.push(p.brand); });
    return out.sort();
  }
  function hasPreorder() { return (window.PRODUCTS || []).some(isPreorder); }
  function buildBar() {
    var toolbar = document.querySelector("#products .toolbar");
    if (!toolbar || bar) return;
    bar = document.createElement("div");
    bar.className = "vb2-facets";
    bar.id = "vb2Facets";
    toolbar.parentNode.insertBefore(bar, toolbar.nextSibling);
    bar.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-vb2]") : null;
      if (!b) return;
      var kind = b.getAttribute("data-vb2"), val = b.getAttribute("data-vb2-val") || "";
      if (kind === "avail") state.avail = state.avail === val ? "" : val;
      else if (kind === "offer") state.offer = !state.offer;
      else if (kind === "clear") { clearAll(); return; }
      renderProducts();
    });
    bar.addEventListener("change", function (e) {
      var el = e.target;
      if (el.id === "vb2Min") state.min = el.value === "" ? null : Math.max(0, Number(el.value) || 0);
      else if (el.id === "vb2Max") state.max = el.value === "" ? null : Math.max(0, Number(el.value) || 0);
      else if (el.id === "vb2Brand") state.brand = el.value;
      else return;
      if (state.min != null && state.max != null && state.min > state.max) {
        var t = state.min; state.min = state.max; state.max = t;
      }
      renderProducts();
    });
    bar.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.target.id === "vb2Min" || e.target.id === "vb2Max")) e.target.blur();
    });

    var grid = document.getElementById("grid");
    if (grid) {
      moreWrap = document.createElement("div");
      moreWrap.className = "vb2-more";
      moreWrap.id = "vb2More";
      moreWrap.hidden = true;
      grid.parentNode.insertBefore(moreWrap, grid.nextSibling);
      moreWrap.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest("#vb2MoreBtn")) {
          state.limit += PAGE;
          renderProducts();
        }
      });
    }
  }
  function paintBar() {
    if (!bar) return;
    var all = window.PRODUCTS || [];
    var inN = all.filter(inStock).length;
    var offerN = typeof offPct === "function" ? all.filter(function (p) { return offPct(p) > 0; }).length : 0;
    var brs = brands();
    var html =
      '<span class="vb2-lab">' + T("ফিল্টার", "Filter") + "</span>" +
      '<button type="button" class="vb2-chip' + (state.avail === "in_stock" ? " on" : "") + '" data-vb2="avail" data-vb2-val="in_stock" aria-pressed="' + (state.avail === "in_stock") + '">' +
        T("স্টকে আছে", "In stock") + ' <span class="vb2-n">' + digits(inN) + "</span></button>";
    if (hasPreorder()) {
      html += '<button type="button" class="vb2-chip' + (state.avail === "preorder" ? " on" : "") + '" data-vb2="avail" data-vb2-val="preorder" aria-pressed="' + (state.avail === "preorder") + '">' +
        T("প্রি-অর্ডার", "Pre-order") + ' <span class="vb2-n">' + digits(all.filter(isPreorder).length) + "</span></button>";
    }
    if (offerN > 0) {
      html += '<button type="button" class="vb2-chip' + (state.offer ? " on" : "") + '" data-vb2="offer" aria-pressed="' + state.offer + '">' +
        T("অফার আছে", "On offer") + ' <span class="vb2-n">' + digits(offerN) + "</span></button>";
    }
    html +=
      '<span class="vb2-price"><span class="vb2-lab">' + T("দাম", "Price") + " ৳</span>" +
      '<input id="vb2Min" type="number" min="0" inputmode="numeric" placeholder="' + T("সর্বনিম্ন", "Min") + '" aria-label="' + T("সর্বনিম্ন দাম", "Minimum price") + '" value="' + (state.min == null ? "" : state.min) + '" />' +
      "<span aria-hidden=\"true\">–</span>" +
      '<input id="vb2Max" type="number" min="0" inputmode="numeric" placeholder="' + T("সর্বোচ্চ", "Max") + '" aria-label="' + T("সর্বোচ্চ দাম", "Maximum price") + '" value="' + (state.max == null ? "" : state.max) + '" /></span>';
    if (brs.length) {
      html += '<select class="vb2-brand" id="vb2Brand" aria-label="' + T("ব্র্যান্ড", "Brand") + '">' +
        '<option value="">' + T("সব ব্র্যান্ড", "All brands") + "</option>" +
        brs.map(function (b) {
          return '<option value="' + escHtml(b) + '"' + (state.brand === b ? " selected" : "") + ">" + escHtml(b) + "</option>";
        }).join("") + "</select>";
    }
    html += '<button type="button" class="vb2-clear" data-vb2="clear"' +
      ((anyFacet() || (window.searchQuery || "").trim() || (window.activeCat || "all") !== "all") ? "" : " hidden") +
      ">" + T("সব ফিল্টার মুছুন", "Clear all filters") + "</button>";
    if (bar.innerHTML !== html && document.activeElement !== bar.querySelector("#vb2Min") && document.activeElement !== bar.querySelector("#vb2Max")) {
      bar.innerHTML = html;
    }
  }
  function clearAll() {
    state.avail = ""; state.min = null; state.max = null; state.offer = false; state.brand = "";
    if (typeof setCat === "function") setCat("all");
    if (typeof setSearch === "function") setSearch("");
    renderProducts();
  }

  /* ---------- extra sort options ---------- */
  function paintSortOptions() {
    var sel = document.getElementById("sortSel");
    if (!sel) return;
    var want = [
      ["newest", T("নতুন আগে", "Newest first")],
      ["nameAsc", T("নাম: A–Z", "Name: A–Z")],
      ["discount", T("বেশি ছাড় আগে", "Biggest discount")]
    ];
    want.forEach(function (pair) {
      var opt = sel.querySelector('option[value="' + pair[0] + '"]');
      if (!opt) {
        opt = document.createElement("option");
        opt.value = pair[0];
        sel.appendChild(opt);
      }
      if (opt.textContent !== pair[1]) opt.textContent = pair[1];
    });
  }

  /* ---------- category counts on the existing filter pills ---------- */
  if (typeof renderFilters === "function") {
    var prevFilters = renderFilters;
    renderFilters = function () {
      prevFilters();
      var all = window.PRODUCTS || [];
      document.querySelectorAll("#filters button[data-cat]").forEach(function (b) {
        var k = b.getAttribute("data-cat");
        var n = k === "all" ? all.length : all.filter(function (p) { return p.cat === k; }).length;
        var span = b.querySelector(".vb2-count");
        if (!span) { span = document.createElement("span"); span.className = "vb2-count"; b.appendChild(span); }
        span.textContent = digits(n);
        /* phones hide empty categories (see 12-phone-readable.css) */
        if (k !== "all" && all.length) {
          b.classList.toggle("vb-empty-cat", !n);
          document.querySelectorAll('[data-ref-nav-cat="' + k + '"]').forEach(function (a) { a.classList.toggle("vb-empty-cat", !n); });
        }
      });
    };
  }

  /* ---------- URL query-state sync ---------- */
  var urlTimer = null;
  function syncUrl() {
    clearTimeout(urlTimer);
    urlTimer = setTimeout(function () {
      try {
        var params = new URLSearchParams();
        var q = (window.searchQuery || "").trim();
        if (q) params.set("q", q);
        if ((window.activeCat || "all") !== "all") params.set("cat", window.activeCat);
        if ((window.sortMode || "featured") !== "featured") params.set("sort", window.sortMode);
        if (state.min != null) params.set("min", state.min);
        if (state.max != null) params.set("max", state.max);
        if (state.avail) params.set("stock", state.avail);
        if (state.offer) params.set("offer", "1");
        if (state.brand) params.set("brand", state.brand);
        var qs = params.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
      } catch (e) { /* sandboxed frame: state simply stays in-page */ }
    }, 250);
  }
  function readUrl() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return false; }
    var used = false;
    if (params.get("q")) { window.searchQuery = params.get("q"); used = true; }
    var cat = params.get("cat");
    if (cat && typeof CATS !== "undefined" && CATS[cat]) { window.activeCat = cat; used = true; }
    var sort = params.get("sort");
    if (sort) { window.sortMode = sort; used = true; }
    if (params.get("min")) { state.min = Math.max(0, Number(params.get("min")) || 0); used = true; }
    if (params.get("max")) { state.max = Math.max(0, Number(params.get("max")) || 0); used = true; }
    var stock = params.get("stock");
    if (stock === "in_stock" || stock === "preorder") { state.avail = stock; used = true; }
    if (params.get("offer") === "1") { state.offer = true; used = true; }
    if (params.get("brand")) { state.brand = params.get("brand"); used = true; }
    return used;
  }

  /* ---------- render wrapper: pagination, count, empty state ---------- */
  var prevRender = renderProducts;
  renderProducts = function () {
    buildBar();
    var sig = queryKey();
    if (sig !== state.sig) { state.sig = sig; state.limit = PAGE; }
    var full = filteredList();
    state.slicing = true;
    try { prevRender(); } finally { state.slicing = false; }

    var shown = Math.min(state.limit, full.length);
    var countEl = document.getElementById("prodCount");
    if (countEl && full.length) {
      countEl.textContent = bn()
        ? digits(full.length) + "টির মধ্যে " + digits(shown) + "টি পণ্য"
        : "Showing " + shown + " of " + full.length + (full.length === 1 ? " product" : " products");
    }
    if (moreWrap) {
      if (full.length > shown) {
        moreWrap.hidden = false;
        moreWrap.innerHTML =
          '<button type="button" id="vb2MoreBtn">' + T("আরো পণ্য দেখুন", "Load more products") + "</button>" +
          "<span>" + (bn()
            ? digits(full.length) + "টির মধ্যে " + digits(shown) + "টি দেখানো হচ্ছে"
            : "Showing " + shown + " of " + full.length) + "</span>";
      } else moreWrap.hidden = true;
    }
    if (!full.length && (anyFacet() || (window.searchQuery || "").trim())) {
      var grid = document.getElementById("grid");
      if (grid && (window.PRODUCTS || []).length) {
        grid.innerHTML = '<p class="empty-note">' +
          T("এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি।", "No products match these filters.") +
          ' <button type="button" id="vb2EmptyClear" class="btn btn-primary" style="margin-top:.6rem">' +
          T("সব ফিল্টার মুছুন", "Clear all filters") + "</button></p>";
        var cb = document.getElementById("vb2EmptyClear");
        if (cb) cb.addEventListener("click", clearAll);
      }
    }
    paintBar();
    paintSortOptions();
    syncUrl();
    scheduleServer();
  };

  /* ---------- typeahead suggestions ---------- */
  function attachSuggest(input) {
    var host = input.closest(".hero-search") || input.parentElement;
    if (!host || host.querySelector(".vb2-suggest")) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    var box = document.createElement("div");
    box.className = "vb2-suggest";
    box.setAttribute("role", "listbox");
    box.hidden = true;
    host.appendChild(box);
    var items = [], active = -1, timer = null;

    function close() { box.hidden = true; active = -1; input.setAttribute("aria-expanded", "false"); var ov = document.getElementById("searchOverlay"); if (ov) ov.classList.remove("suggest-open"); }
    function paint() {
      var q = input.value.trim();
      if (!q) { close(); return; }
      items = searchMatches(q, window.PRODUCTS || []).slice(0, 6);
      if (!items.length) { close(); return; }
      box.innerHTML = items.map(function (p, i) {
        var name = bn() ? (p.name_bn || p.name_en) : (p.name_en || p.name_bn);
        var meta = (typeof catLabel === "function" ? catLabel(p.cat) : p.cat) +
          (inStock(p) ? "" : " · " + T("স্টক শেষ", "Out of stock")) +
          (isPreorder(p) ? " · " + T("প্রি-অর্ডার", "Pre-order") : "");
        return '<button type="button" class="vb2-sug-item' + (i === active ? " on" : "") + '" role="option" data-vb2-sug="' + escHtml(p.id) + '">' +
          (productCardImage(p) ? '<img src="' + escHtml(vbSafeUrl(productCardImage(p))) + '" alt="" width="600" height="600" loading="lazy" decoding="async" />' : "") +
          '<span class="vb2-sug-tx"><span class="vb2-sug-name">' + escHtml(name) + '</span>' +
          '<span class="vb2-sug-meta">' + escHtml(meta) + "</span></span>" +
          '<span class="vb2-sug-price">' + (typeof taka === "function" ? taka(p.price) : "৳" + p.price) + "</span></button>";
      }).join("") +
        '<button type="button" class="vb2-sug-item vb2-sug-all" data-vb2-sug-all="1">' +
        T("সব ফলাফল দেখুন", "See all results") + " →</button>";
      box.hidden = false;
      input.setAttribute("aria-expanded", "true");
      var ov2 = document.getElementById("searchOverlay"); if (ov2) ov2.classList.add("suggest-open");
    }
    input.setAttribute("aria-expanded", "false");
    input.addEventListener("input", function () {
      active = -1;
      clearTimeout(timer);
      timer = setTimeout(paint, 180);
    });
    input.addEventListener("focus", function () { if (input.value.trim()) paint(); });
    input.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = e.key === "ArrowDown"
          ? Math.min(items.length - 1, active + 1)
          : Math.max(-1, active - 1);
        paint();
      } else if (e.key === "Enter" && active >= 0 && items[active]) {
        e.preventDefault();
        pick(items[active].id);
      } else if (e.key === "Escape") close();
    });
    function pick(id) {
      close();
      if (typeof openQV === "function") openQV(id);
    }
    box.addEventListener("mousedown", function (e) {
      var all = e.target.closest ? e.target.closest("[data-vb2-sug-all]") : null;
      var item = e.target.closest ? e.target.closest("[data-vb2-sug]") : null;
      if (all) {
        e.preventDefault(); close();
        var sec = document.getElementById("products");
        if (sec) sec.scrollIntoView({ behavior: "smooth" });
      } else if (item) {
        e.preventDefault();
        pick(item.getAttribute("data-vb2-sug"));
      }
    });
    document.addEventListener("click", function (e) {
      if (!host.contains(e.target)) close();
    });
  }
  document.querySelectorAll("[data-search]").forEach(attachSuggest);

  /* ---------- init: URL state, then first Phase 2 paint ---------- */
  var fromUrl = readUrl();
  buildBar();
  paintSortOptions();
  if (fromUrl) {
    document.querySelectorAll("[data-search]").forEach(function (inp) { inp.value = window.searchQuery || ""; });
    var sel = document.getElementById("sortSel");
    if (sel && window.sortMode) sel.value = window.sortMode;
  }
  if (typeof renderFilters === "function") renderFilters();
  renderProducts();
  if (fromUrl && ((window.searchQuery || "").trim() || (window.activeCat || "all") !== "all")) {
    var sec = document.getElementById("products");
    if (sec) setTimeout(function () { sec.scrollIntoView({ behavior: "smooth" }); }, 60);
  }
  if (window.MutationObserver) {
    new MutationObserver(function () { paintBar(); paintSortOptions(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
})();
