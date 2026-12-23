/* ================================================
   БАРБЕРШОП «МЕДВЕДЬ» — main.js
   Чистый JS, без библиотек. Только transform/opacity.
   ================================================ */
(function () {
  'use strict';

  var doc = document;
  var win = window;
  var reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = win.matchMedia('(pointer: coarse)').matches;

  /* ---------- Утилиты ---------- */
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  function storeSet(key, val) {
    try { localStorage.setItem(key, val); } catch (e) { /* приватный режим */ }
  }

  function headerHeight() {
    var h = $('#header');
    return h ? h.offsetHeight : 72;
  }

  /* ================================================
     1. ПРЕЛОАДЕР (показывается один раз, ~2–3 сек)
     ================================================ */
  var preloader = $('#preloader');
  var preloaderBar = $('#preloaderBar');
  var preloaderPct = $('#preloaderPct');
  var skipPreloader = doc.documentElement.classList.contains('no-preloader');
  var preloaderDone = false;

  function revealPage() {
    doc.body.classList.add('is-ready');
  }

  function hidePreloader() {
    if (preloaderDone) return;
    preloaderDone = true;
    storeSet('mv_preloader_seen', '1');
    if (preloader) preloader.classList.add('is-done');
    revealPage();
    if (preloader) {
      win.setTimeout(function () {
        preloader.style.display = 'none';
      }, 800);
    }
  }

  if (skipPreloader) {
    if (preloader) preloader.style.display = 'none';
    revealPage();
  } else {
    doc.body.classList.add('is-locked');

    var minTimePassed = false;
    var pageLoaded = doc.readyState === 'complete';

    var pctStart = null;
    var pctDuration = 1900;
    function tickPct(ts) {
      if (!pctStart) pctStart = ts;
      var p = Math.min((ts - pctStart) / pctDuration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var value = Math.round(eased * 100);
      if (preloaderPct) preloaderPct.textContent = value;
      if (preloaderBar) preloaderBar.style.transform = 'scaleX(' + eased + ')';
      if (p < 1) {
        win.requestAnimationFrame(tickPct);
      } else {
        minTimePassed = true;
        tryHidePreloader();
      }
    }
    win.requestAnimationFrame(tickPct);

    function tryHidePreloader() {
      if (minTimePassed && pageLoaded) {
        doc.body.classList.remove('is-locked');
        hidePreloader();
      }
    }

    win.addEventListener('load', function () {
      pageLoaded = true;
      tryHidePreloader();
    });

    win.setTimeout(function () {
      doc.body.classList.remove('is-locked');
      hidePreloader();
    }, 4000);
  }

  /* ================================================
     2. ХЕДЕР + БУРГЕР + МЕНЮ
     ================================================ */
  var header = $('#header');
  var burger = $('#burger');
  var menu = $('#menu');

  function openMenu() {
    if (!menu || !burger) return;
    menu.classList.add('is-open');
    burger.classList.add('is-active');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    menu.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('is-locked');
  }

  function closeMenu() {
    if (!menu || !burger) return;
    menu.classList.remove('is-open');
    burger.classList.remove('is-active');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    menu.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('is-locked');
  }

  if (burger) {
    burger.addEventListener('click', function () {
      if (menu && menu.classList.contains('is-open')) closeMenu();
      else openMenu();
    });
  }

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  /* ================================================
     3. SMOOTH SCROLL ДЛЯ ЯКОРЕЙ (с учётом хедера)
     ================================================ */
  $all('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      var target = $(hash);
      if (!target) return;
      e.preventDefault();
      closeMenu();

      var top = hash === '#hero'
        ? 0
        : target.getBoundingClientRect().top + win.pageYOffset - headerHeight() + 1;

      win.scrollTo({ top: top, behavior: reducedMotion ? 'auto' : 'smooth' });

      if (history.replaceState) history.replaceState(null, '', hash);
    });
  });

  var heroScroll = $('#heroScroll');
  if (heroScroll) {
    heroScroll.addEventListener('click', function () {
      var about = $('#about');
      if (!about) return;
      win.scrollTo({
        top: about.getBoundingClientRect().top + win.pageYOffset - headerHeight() + 1,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    });
  }

  /* ================================================
     4. SCROLL: header, кнопка «наверх», параллакс
     ================================================ */
  var toTop = $('#toTop');
  var hero = $('#hero');
  var heroBg = $('#heroBg');
  var galTrack = $('#galTrack');
  var galBar = $('#galBar');
  var ticking = false;

  function onScrollFrame() {
    var y = win.pageYOffset;
    var vh = win.innerHeight;

    if (header) header.classList.toggle('is-solid', y > 30);
    if (toTop) toTop.classList.toggle('is-show', y > vh * 0.9);

    if (heroBg && hero && !reducedMotion && y < vh * 1.3) {
      heroBg.style.transform = 'translate3d(0,' + (y * 0.38).toFixed(1) + 'px,0)';
    }

    updateGalBar();
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      win.requestAnimationFrame(onScrollFrame);
    }
  }

  win.addEventListener('scroll', onScroll, { passive: true });
  win.addEventListener('resize', onScroll);
  onScrollFrame();

  if (toTop) {
    toTop.addEventListener('click', function () {
      win.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ================================================
     5. INTERSECTION OBSERVER
     ================================================ */
  var revealTargets = $all('.reveal, .img-reveal');

  if ('IntersectionObserver' in win && !reducedMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Счётчики статистики */
  var counters = $all('[data-count]');

  function animateCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (isNaN(target)) return;

    if (reducedMotion) {
      el.textContent = formatNum(target, decimals);
      return;
    }

    var duration = 1600;
    var start = null;

    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = formatNum(target * eased, decimals);
      if (p < 1) win.requestAnimationFrame(step);
    }
    win.requestAnimationFrame(step);
  }

  function formatNum(value, decimals) {
    var s = value.toFixed(decimals);
    return decimals > 0 ? s.replace('.', ',') : s;
  }

  if ('IntersectionObserver' in win && counters.length) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(function (el) { animateCounter(el); });
  }

  /* ================================================
     6. ГАЛЕРЕЯ: прогресс-бар + drag-скролл
     ================================================ */
  function updateGalBar() {
    if (!galTrack || !galBar) return;
    var max = galTrack.scrollWidth - galTrack.clientWidth;
    var p = max > 0 ? galTrack.scrollLeft / max : 0;
    galBar.style.transform = 'scaleX(' + Math.max(0.08, Math.min(p, 1)).toFixed(3) + ')';
  }

  if (galTrack) {
    galTrack.addEventListener('scroll', updateGalBar, { passive: true });
    updateGalBar();

    if (!isTouch) {
      var isDown = false;
      var startX = 0;
      var startLeft = 0;
      var moved = false;

      galTrack.addEventListener('mousedown', function (e) {
        isDown = true;
        moved = false;
        startX = e.pageX;
        startLeft = galTrack.scrollLeft;
        galTrack.classList.add('is-drag');
      });

      win.addEventListener('mousemove', function (e) {
        if (!isDown) return;
        var dx = e.pageX - startX;
        if (Math.abs(dx) > 4) moved = true;
        galTrack.scrollLeft = startLeft - dx;
      });

      win.addEventListener('mouseup', function () {
        if (!isDown) return;
        isDown = false;
        galTrack.classList.remove('is-drag');
      });

      galTrack.addEventListener('click', function (e) {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
        }
      });
    }
  }

  /* ================================================
     7. КОПИРОВАТЬ НОМЕР + ТОСТ
     ================================================ */
  var copyBtn = $('#copyBtn');
  var toast = $('#toast');
  var toastTimer = null;
  var PHONE_RAW = '+79283536212';
  var PHONE_HUMAN = '+7 928 353-62-12';

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-show');
    if (toastTimer) win.clearTimeout(toastTimer);
    toastTimer = win.setTimeout(function () {
      toast.classList.remove('is-show');
    }, 2200);
  }

  function legacyCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    doc.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    return ok;
  }

  function fallbackCopy() {
    if (legacyCopy(PHONE_RAW)) {
      showToast('Номер ' + PHONE_HUMAN + ' скопирован');
    } else {
      showToast(PHONE_HUMAN);
    }
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(PHONE_RAW).then(function () {
          showToast('Номер ' + PHONE_HUMAN + ' скопирован');
        }).catch(function () {
          fallbackCopy();
        });
      } else {
        fallbackCopy();
      }
    });
  }

  /* ================================================
     8. МЕЛОЧИ
     ================================================ */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var heroImg = new Image();
  heroImg.src = 'assets/interior1.jpg';
})();
