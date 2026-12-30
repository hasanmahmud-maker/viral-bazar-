/* ============================================================
   Viral Bazar — 21-hero-and-promo.js
   Reference hero carousel, copied behaviour-for-behaviour from
   viral_bazaar_editorial_storefront__1.html: 6s auto-slide,
   progress bars, chevrons, pause on hover. Photo slides only —
   no product card on the hero. Plain classic script.

   Auto-advance fix (2026-12-25, Hasan): slides now ALWAYS
   auto-change every 6s on PC and mobile. The old pause was a
   trap — mouseenter/focusin paused forever until mouseleave/
   focusout, so a mouse resting on the hero (PC) or a touch
   tap (mobile emulates mouseenter, mouseleave never fires;
   tapping a chevron also leaves it focused) stopped the
   carousel for good while the zoom kept running. Pause on
   interaction stays, but it is capped: it auto-resumes after
   8s even if the pointer/focus is still on the hero, manual
   navigation restarts the 6s clock, and the progress bar
   pauses/resumes in sync with the remaining time.
   ============================================================ */
(function () {
  var SLIDE_MS = 6000;
  var PAUSE_CAP_MS = 8000;
  var currentSlide = 0;
  var isPaused = false;
  var totalSlides = 3;
  var builtSig = "";
  var heroTimer = null;
  var pauseCapTimer = null;
  var deadline = 0;
  var remainingMs = SLIDE_MS;
  var lastTouchEnd = 0;

  function showSlide(idx) {
    currentSlide = ((idx % totalSlides) + totalSlides) % totalSlides;
    loadPhotos();
    document.querySelectorAll('.hero-slide').forEach(function (s, i) {
      var on = i === currentSlide;
      s.classList.toggle('active', on);
      /* Inactive slides are faded out: their buttons must not stay
         tappable, focusable or exposed while invisible. */
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      try { s.inert = !on; } catch (e) {}
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    document.querySelectorAll('.progress-fill').forEach(function (b, i) {
      b.classList.remove('active', 'paused');
      void b.offsetWidth;
      if (i === currentSlide) b.classList.add('active');
    });
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function schedule(ms) {
    if (heroTimer) clearTimeout(heroTimer);
    heroTimer = null;
    remainingMs = ms;
    if (reducedMotion() || totalSlides < 2) return;
    deadline = Date.now() + ms;
    heroTimer = setTimeout(function () {
      if (document.hidden) { schedule(SLIDE_MS); return; }
      nextSlide();
    }, ms);
  }
  /* Manual navigation / rebuild: fresh 6s clock, never left paused. */
  function resetHeroTimer() {
    isPaused = false;
    if (pauseCapTimer) clearTimeout(pauseCapTimer);
    pauseCapTimer = null;
    schedule(SLIDE_MS);
  }
  function nextSlide() { showSlide(currentSlide + 1); resetHeroTimer(); }
  function prevSlide() { showSlide(currentSlide - 1); resetHeroTimer(); }
  function goToSlide(i) { showSlide(i); resetHeroTimer(); }
  function pauseHero() {
    if (isPaused) return;
    isPaused = true;
    remainingMs = Math.max(600, Math.min(SLIDE_MS, deadline - Date.now()));
    if (heroTimer) clearTimeout(heroTimer);
    heroTimer = null;
    document.querySelectorAll('.progress-fill.active').forEach(function (b) { b.classList.add('paused'); });
    /* Cap the pause: even with the mouse resting on the hero or
       focus left on a chevron, auto-advance resumes by itself. */
    if (pauseCapTimer) clearTimeout(pauseCapTimer);
    pauseCapTimer = setTimeout(resumeHero, PAUSE_CAP_MS);
  }
  function resumeHero() {
    if (!isPaused) return;
    isPaused = false;
    if (pauseCapTimer) clearTimeout(pauseCapTimer);
    pauseCapTimer = null;
    document.querySelectorAll('.progress-fill.active').forEach(function (b) { b.classList.remove('paused'); });
    schedule(remainingMs || SLIDE_MS);
  }

  /* Hero controls: data-attribute listeners (no inline handlers,
     so CSP script-src needs no 'unsafe-inline'). */
  /* Delegated: the bars are rebuilt when the admin's photos load. */
  var barBox = document.querySelector('#heroCarousel [data-hero-slide]');
  barBox = barBox && barBox.parentNode;
  if (barBox) barBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-hero-slide]');
    if (b) goToSlide(Number(b.getAttribute('data-hero-slide')) || 0);
  });

  /* Team hero photos are served same-origin by the worker
     (/assets/hero-team-N-v2-20261230.webp). Older settings and
     phone-cached live-content payloads may still carry the
     cross-origin Supabase Storage URL (private/no-cache, slow or
     blocked on mobile networks — hero showed blank on Hasan's
     phone 2026-12-30). Map any such legacy URL back to the
     same-origin path before it is ever used as an img src. */
  function normalizeHeroPhoto(src) {
    src = String(src || '').trim();
    var m = src.match(/hero-team-([123])(?:-v2)?-20261230\.(?:webp|jpg)/);
    if (m) return '/assets/hero-team-' + m[1] + '-v2-20261230.webp';
    return src;
  }
  /* Swap an img to a new photo only after it has loaded, so the
     slide never blanks while waiting on the network. The photo
     already painted from the HTML stays until then; if the new
     photo fails, the painted one simply remains. */
  function swapPhotoWhenLoaded(img, src) {
    if (!img || !src || img.getAttribute('src') === src) return;
    var pre = new Image();
    pre.decoding = 'async';
    pre.onload = function () {
      img.src = src;
      img.removeAttribute('data-src');
    };
    pre.onerror = function () { img.removeAttribute('data-src'); };
    pre.src = src;
  }

  /* Admin photos load only when their slide is current or next. */
  function loadPhotos() {
    var all = document.querySelectorAll('.hero-slide');
    [currentSlide, (currentSlide + 1) % totalSlides].forEach(function (i) {
      var img = all[i] && all[i].querySelector('img[data-src]');
      if (img) swapPhotoWhenLoaded(img, img.getAttribute('data-src'));
    });
  }

  /* Build one slide per admin photo (up to 10). Text comes from the
     three built-in slides in turn unless the slide has its own. */
  var originals = Array.prototype.slice.call(document.querySelectorAll('#heroCarousel .hero-slide'));
  var originalBars = barBox ? barBox.innerHTML : '';
  /* The photo each built-in slide already paints from the HTML. */
  function builtinPhoto(slide) {
    var source = slide.querySelector('source');
    var img = slide.querySelector('.hero-bg-img');
    var url = (source && (source.getAttribute('srcset') || '').split(/\s+/)[0]) ||
      (img && img.getAttribute('src')) || '';
    return normalizeHeroPhoto(url);
  }
  /* If a built-in hero photo itself fails (network/worker), fall
     back to the old static slide photo instead of a blank hero. */
  originals.forEach(function (s, i) {
    var img = s.querySelector('.hero-bg-img');
    if (!img) return;
    img.addEventListener('error', function () {
      var fallback = '/assets/hero-slide-' + ((i % 3) + 1) + '.jpg';
      var source = s.querySelector('source');
      if (source) source.remove();
      if (img.getAttribute('src') !== fallback) img.src = fallback;
    });
  });
  /* Any slide photo that fails (also admin slides added later) falls
     back to a photo shipped with the site. */
  var heroBox = document.getElementById('heroCarousel');
  if (heroBox) heroBox.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || !img.classList || !img.classList.contains('hero-bg-img')) return;
    if (img.getAttribute('src').indexOf('/assets/hero-slide-') === 0) return;
    var n = (Number(img.closest('.hero-slide').getAttribute('data-slide')) || 0) % 3 + 1;
    var source = img.parentNode.querySelector('source');
    if (source) source.remove();
    img.src = '/assets/hero-slide-' + n + '.jpg';
  }, true);
  /* A photo can fail before this deferred script runs, so the error
     event is already gone: replay it for those images. */
  originals.forEach(function (s) {
    var img = s.querySelector('.hero-bg-img');
    if (img && img.complete && img.getAttribute('src') && !img.naturalWidth) img.dispatchEvent(new Event('error'));
  });
  window.vbHeroBuild = function () {
    var box = document.getElementById('heroCarousel');
    if (!box || !originals.length || !barBox) return;
    var rawPhotos = (SETTINGS.hero_photos || []).slice(0, 10);
    var photos = rawPhotos.map(normalizeHeroPhoto), caps = SETTINGS.hero_captions || {};
    var sig = photos.length ? JSON.stringify([photos, caps]) : '';
    if (sig === builtSig) return;
    /* Settings list is exactly the built-in slides (the current
       team photos): the HTML already paints them, so do NOT
       rebuild. Rebuilding removed the painted img src and made
       the hero depend on a fresh download — intermittently
       blank on phones. First slide must paint from HTML+CSS
       alone, with no JS/settings dependency. */
    var isBuiltin = photos.length === originals.length &&
      !Object.keys(caps).length &&
      photos.every(function (p, i) { return p === builtinPhoto(originals[i]); });
    if (isBuiltin && box.contains(originals[0])) {
      builtSig = sig;
      totalSlides = originals.length;
      return;
    }
    builtSig = sig;
    var controls = box.querySelector('.hero-controls');
    box.querySelectorAll('.hero-slide').forEach(function (s) { s.remove(); });
    window.VB_SLIDE_REF = window.VB_SLIDE_REF || {};
    var slides = !photos.length ? originals : photos.map(function (src, i) {
      var s = originals[i % originals.length].cloneNode(true);
      s.setAttribute('data-slide', i);
      if (i) s.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      var source = s.querySelector('source'); if (source) source.remove();
      var img = s.querySelector('.hero-bg-img');
      /* Keep the built-in photo painted as placeholder; swap to
         the admin photo only once it has actually loaded. */
      img.setAttribute('data-src', src);
      swapPhotoWhenLoaded(img, src);
      var cap = caps[vbHeroCaptionKey(rawPhotos[i] || src)] || {};
      [['t', '[data-ref$="_t"]'], ['d', '[data-ref$="_d"]'], ['b', '[data-ref$="_b1"]']].forEach(function (f) {
        var el = s.querySelector(f[1]), bn = cap[f[0] + '_bn'], en = cap[f[0] + '_en'];
        if (!el || (!bn && !en)) return;
        function mark(v) {
          if (f[0] !== 't' || v.indexOf('|') < 0) return esc(v);
          var p = v.split('|');
          return esc(p[0].trim()) + '<br/><span class="font-serif italic font-normal lowercase text-espresso tracking-normal">' + esc(p.slice(1).join(' ').trim()) + '</span>';
        }
        el.removeAttribute('data-ref');
        el.setAttribute('data-cap-bn', mark(bn || en));
        el.setAttribute('data-cap-en', mark(en || bn));
      });
      return s;
    });
    slides.forEach(function (s) { box.insertBefore(s, controls); });
    totalSlides = slides.length;
    barBox.innerHTML = !photos.length ? originalBars : photos.map(function (p, i) {
      return '<button type="button" data-hero-slide="' + i + '" style="flex:1 1 0;max-width:4rem" class="h-[3px] bg-ink/20 overflow-hidden cursor-pointer" aria-label="Slide ' + (i + 1) + '"><div class="progress-fill h-full bg-ink" data-bar="' + i + '"></div></button>';
    }).join('');
    barBox.style.flex = photos.length ? '1' : '';
    barBox.style.marginRight = photos.length ? '1rem' : '';
    controls.style.display = totalSlides > 1 ? '' : 'none';
    if (window.vbPaintRefLabels) window.vbPaintRefLabels();
    goToSlide(0);
  };

  document.querySelectorAll('[data-hero-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('data-hero-nav') === 'prev') prevSlide(); else nextSlide();
    });
  });

  /* Reference inline handlers call these names. */
  window.showSlide = showSlide;
  if ((SETTINGS.hero_photos || []).length) window.vbHeroBuild();
  window.nextSlide = nextSlide;
  window.prevSlide = prevSlide;
  window.goToSlide = goToSlide;
  window.pauseHero = pauseHero;
  window.resumeHero = resumeHero;

  var hero = document.getElementById('heroCarousel');
  if (hero) {
    /* A touch tap emulates mouseenter but mouseleave never
       fires on phones, so ignore the emulated hover right
       after a touch — the touch handlers below own pausing. */
    hero.addEventListener('mouseenter', function () {
      if (Date.now() - lastTouchEnd > 1000) pauseHero();
    });
    hero.addEventListener('mouseleave', resumeHero);
    hero.addEventListener('focusin', pauseHero);
    hero.addEventListener('focusout', resumeHero);
    /* touch: pause while touching, swipe to change slide,
       otherwise resume as soon as the finger lifts */
    var startX = null;
    hero.addEventListener('touchstart', function (e) {
      startX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
      pauseHero();
    }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      lastTouchEnd = Date.now();
      if (startX === null || !e.changedTouches || !e.changedTouches[0]) { resumeHero(); return; }
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) < 42) { resumeHero(); return; }
      if (dx < 0) nextSlide(); else prevSlide();
    }, { passive: true });
    hero.addEventListener('touchcancel', function () {
      lastTouchEnd = Date.now();
      startX = null;
      resumeHero();
    }, { passive: true });
  }
  showSlide(0);
  resetHeroTimer();
})();
