/* ============================================================
   NOCTUA — main.js
   Точка входа: smooth scroll (Lenis), шапка, мобильное меню,
   якоря, инициализация анимаций и интеракций.
   Порядок defer в HTML гарантирует, что GSAP/Lenis уже здесь.
   ============================================================ */

(() => {
  const { reducedMotion } = window.NOCTUA;

  /* ============================================================
     1. SMOOTH SCROLL
     Lenis интегрируем в rAF-цикл GSAP — один таймер на весь сайт,
     а не два конкурирующих.
     ============================================================ */
  let lenis = null;

  const initSmoothScroll = () => {
    if (reducedMotion || typeof Lenis === 'undefined' || typeof gsap === 'undefined') return;

    lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      // На таче НЕ включаем: нативный инерционный скролл быстрее и предсказуемее
      syncTouch: false
    });

    // Один rAF-цикл на весь сайт: Lenis живёт в тикере GSAP
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  };

  /* ============================================================
     2. ЯКОРЯ — все внутренние ссылки идут через Lenis
     (или нативно, если smooth scroll выключен)
     ============================================================ */
  const initAnchors = () => {
    document.querySelectorAll('[data-anchor]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        const target = id && document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        closeMenu();
        if (lenis) {
          lenis.scrollTo(target, { offset: -60, duration: 1.4 });
        } else {
          target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      });
    });
  };

  /* ============================================================
     3. ШАПКА: скрывается при скролле вниз, появляется вверх
     ============================================================ */
  const initHeader = () => {
    const header = document.getElementById('header');
    if (!header) return;

    let lastY = 0;
    const onScroll = (y) => {
      header.classList.toggle('is-scrolled', y > 40);
      // Прячем только когда ушли далеко вниз и скроллим вниз
      if (y > 300 && y > lastY + 4) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y <= 300) header.classList.remove('is-hidden');
      lastY = y;
    };

    if (lenis) {
      lenis.on('scroll', ({ scroll }) => onScroll(scroll));
    } else {
      window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
    }
  };

  /* ============================================================
     4. МОБИЛЬНОЕ МЕНЮ: оверлей + каскад ссылок + блокировка скролла
     ============================================================ */
  const menu = document.getElementById('mobile-menu');
  const burger = document.getElementById('burger');

  const openMenu = () => {
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    document.body.classList.add('is-locked');
    lenis?.stop();

    const links = menu.querySelectorAll('.menu__list a');
    if (!reducedMotion && window.gsap) {
      gsap.to(links, {
        y: 0, duration: 0.7, stagger: 0.07, ease: 'power4.out', delay: 0.1
      });
    } else {
      links.forEach((l) => { l.style.transform = 'none'; });
    }
  };

  const closeMenu = () => {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    document.body.classList.remove('is-locked');
    lenis?.start();
    const links = menu.querySelectorAll('.menu__list a');
    if (window.gsap) gsap.set(links, { y: '110%' });
  };

  const initMenu = () => {
    if (!burger || !menu) return;
    burger.addEventListener('click', () => {
      menu.classList.contains('is-open') ? closeMenu() : openMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  };

  /* ============================================================
     4b. ПЕРЕКЛЮЧАТЕЛЬ АНИМАЦИЙ: тап → сохранить выбор → перезагрузка.
     Самый надёжный способ применить/снять все состояния разом.
     ============================================================ */
  const initMotionToggle = () => {
    const btn = document.getElementById('motion-toggle');
    if (!btn) return;
    const off = document.documentElement.classList.contains('motion-off');
    btn.setAttribute('aria-pressed', String(!off));
    btn.setAttribute('title', off ? 'Включить анимации' : 'Выключить анимации');
    btn.addEventListener('click', () => {
      const willBeOff = !document.documentElement.classList.contains('motion-off');
      document.documentElement.classList.toggle('motion-off', willBeOff);
      try { localStorage.setItem('noctua-motion', willBeOff ? 'off' : 'on'); } catch (_) {}
      window.location.reload();
    });
  };

  /* ============================================================
     5. СТАРТ: ждём загрузку шрифтов, чтобы сплиттинг заголовков
     не «прыгнул» после подмены шрифта, затем анимации.
     Каждый инициализатор изолирован: сбой одного не рушит сайт.
     ============================================================ */
  const forceShowContent = () => {
    document.getElementById('preloader')?.classList.add('is-done');
    document.body.classList.remove('is-locked');
  };

  const boot = async () => {
    try { initSmoothScroll(); } catch (e) { console.warn('NOCTUA: scroll', e); }
    try { initHeader(); } catch (e) { console.warn('NOCTUA: header', e); }
    try { initMenu(); } catch (e) { console.warn('NOCTUA: menu', e); }
    try { initAnchors(); } catch (e) { console.warn('NOCTUA: anchors', e); }
    try { initMotionToggle(); } catch (e) { console.warn('NOCTUA: motion toggle', e); }
    window.NOCTUA.closeMenu = closeMenu;

    try { await document.fonts.ready; } catch (_) { /* шрифты не критичны */ }

    try { window.NOCTUA.initInteractions(); } catch (e) { console.warn('NOCTUA: interactions', e); }
    try { await window.NOCTUA.initAnimations(); } catch (e) {
      console.warn('NOCTUA: animations', e);
      forceShowContent();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
