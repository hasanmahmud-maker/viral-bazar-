/* ============================================================
   Viral Bazar — 21-hero-and-promo.js
   Reference hero carousel, copied behaviour-for-behaviour from
   viral_bazaar_editorial_storefront__1.html: 6s auto-slide,
   progress bars, chevrons, pause on hover. Photo slides only —
   no product card on the hero. Plain classic script.
   ============================================================ */
(function () {
  var currentSlide = 0;
  var isPaused = false;
  var totalSlides = 3;
  var heroTimer = null;

  function showSlide(idx) {
    currentSlide = ((idx % totalSlides) + totalSlides) % totalSlides;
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
  function resetHeroTimer() {
    if (heroTimer) clearInterval(heroTimer);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    heroTimer = setInterval(function () { if (!isPaused && !document.hidden) nextSlide(); }, 6000);
  }
  function nextSlide() { showSlide(currentSlide + 1); resetHeroTimer(); }
  function prevSlide() { showSlide(currentSlide - 1); resetHeroTimer(); }
  function goToSlide(i) { showSlide(i); resetHeroTimer(); }
  function pauseHero() {
    isPaused = true;
    document.querySelectorAll('.progress-fill.active').forEach(function (b) { b.classList.add('paused'); });
  }
  function resumeHero() {
    isPaused = false;
    document.querySelectorAll('.progress-fill.active').forEach(function (b) { b.classList.remove('paused'); });
  }

  /* Hero controls: data-attribute listeners (no inline handlers,
     so CSP script-src needs no 'unsafe-inline'). */
  document.querySelectorAll('[data-hero-slide]').forEach(function (b) {
    b.addEventListener('click', function () { goToSlide(Number(b.getAttribute('data-hero-slide')) || 0); });
  });
  document.querySelectorAll('[data-hero-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('data-hero-nav') === 'prev') prevSlide(); else nextSlide();
    });
  });

  /* Reference inline handlers call these names. */
  window.showSlide = showSlide;
  window.nextSlide = nextSlide;
  window.prevSlide = prevSlide;
  window.goToSlide = goToSlide;
  window.pauseHero = pauseHero;
  window.resumeHero = resumeHero;

  var hero = document.getElementById('heroCarousel');
  if (hero) {
    hero.addEventListener('mouseenter', pauseHero);
    hero.addEventListener('mouseleave', resumeHero);
    hero.addEventListener('focusin', pauseHero);
    hero.addEventListener('focusout', resumeHero);
    /* touch swipe */
    var startX = null;
    hero.addEventListener('touchstart', function (e) {
      startX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
    }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (startX === null || !e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) < 42) return;
      if (dx < 0) nextSlide(); else prevSlide();
    }, { passive: true });
  }
  showSlide(0);
  resetHeroTimer();
})();
