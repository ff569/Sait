/* ============================================================
   NOCTUA — animations.js
   Архитектура (после рефакторинга):
   • Скролл-анимации НЕ зависят от CDN: IntersectionObserver + CSS.
     ScrollTrigger в некоторых окружениях не срабатывает — поэтому
     reveal, счётчики и созвездие теперь библиотеко-независимые.
   • GSAP остался только там, где он надёжен: прелоадер и hero-интро.
   ============================================================ */

(() => {
  const { reducedMotion, isTouch, rand, onVisible } = window.NOCTUA;
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ============================================================
     1. ЗВЁЗДНОЕ НЕБО — генеративный hero-фон на canvas
     Перф-решения (фикс «лагает при скролле вверх»):
     • DPR ограничен 1.5 на таче и 2 на десктопе;
     • плотность звёзд ниже на мобильных;
     • рендер полностью останавливается, когда hero вне вьюпорта
       и когда вкладка скрыта;
     • метеоры чаще и ярче (2.5–6 с), с горящей головой.
     ============================================================ */
  const initStarfield = () => {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let stars = [];
    let meteors = [];
    let rafId = null;
    let running = false;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2);
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const area = canvas.offsetWidth * canvas.offsetHeight;
      const density = isTouch ? 3600 : 1600;
      const count = Math.min(isTouch ? 220 : 480, area / density);

      stars = Array.from({ length: count }, () => ({
        x: rand(0, canvas.offsetWidth),
        y: rand(0, canvas.offsetHeight),
        r: rand(0.4, 1.6),
        depth: rand(0.2, 1),
        baseAlpha: rand(0.25, 0.95),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.4, 1.4),
        warm: Math.random() < 0.12
      }));
    };

    const drawStar = (s, t, mx, my) => {
      const twinkle = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      const alpha = s.baseAlpha * (0.4 + 0.6 * twinkle);
      const px = s.x + (mx - 0.5) * 40 * s.depth;
      const py = s.y + (my - 0.5) * 24 * s.depth;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.warm
        ? `rgba(255, 180, 84, ${alpha})`
        : `rgba(244, 239, 230, ${alpha})`;
      ctx.fill();
    };

    const spawnMeteor = () => {
      const goingLeft = Math.random() < 0.7;
      meteors.push({
        x: goingLeft ? rand(canvas.offsetWidth * 0.3, canvas.offsetWidth) : rand(0, canvas.offsetWidth * 0.7),
        y: rand(0, canvas.offsetHeight * 0.35),
        vx: (goingLeft ? -1 : 1) * rand(7, 11),
        vy: rand(3, 5),
        life: 1
      });
    };

    const draw = (t) => {
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;

      stars.forEach((s) => drawStar(s, t / 1000, mouse.x, mouse.y));

      meteors = meteors.filter((m) => m.life > 0);
      meteors.forEach((m) => {
        m.x += m.vx; m.y += m.vy; m.life -= 0.014;
        const tailX = m.x - m.vx * 9, tailY = m.y - m.vy * 9;
        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 236, 200, ${0.95 * m.life})`);
        grad.addColorStop(1, 'rgba(255, 236, 200, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 244, 220, ${m.life})`;
        ctx.fill();
      });

      if (running) rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      if (reducedMotion) { draw(0); running = false; return; }
      rafId = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    build();
    start();

    onVisible(canvas, start, stop);
    document.addEventListener('visibilitychange', () => {
      document.hidden ? stop() : onVisible(canvas, start, stop);
    });

    // Метеоры: заметно чаще, чем в первой версии
    if (!reducedMotion) {
      const loop = () => {
        if (running) spawnMeteor();
        setTimeout(loop, rand(2500, 6000));
      };
      setTimeout(loop, rand(800, 2000));
    }

    if (!isTouch) {
      window.addEventListener('pointermove', (e) => {
        mouse.tx = e.clientX / window.innerWidth;
        mouse.ty = e.clientY / window.innerHeight;
      }, { passive: true });
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { build(); if (!running) draw(0); }, 200);
    }, { passive: true });
  };

  /* ============================================================
     2. ПРЕЛОАДЕР (GSAP; при его отсутствии — мгновенный fallback)
     ============================================================ */
  const hidePreloader = () => {
    document.getElementById('preloader')?.classList.add('is-done');
    document.body.classList.remove('is-locked');
  };

  const preloader = () => {
    const el = document.getElementById('preloader');
    if (!el) { window.NOCTUA_READY = true; return Promise.resolve(); }

    document.body.classList.add('is-locked');
    window.NOCTUA_READY = true;

    if (!window.gsap || reducedMotion) {
      hidePreloader();
      return Promise.resolve();
    }

    const count = document.getElementById('preloader-count');
    const bar = document.getElementById('preloader-bar');
    const status = document.getElementById('preloader-status');
    const statuses = ['настраиваем оптику…', 'ловим фокус…', 'открываем купол…', 'тьма готова'];

    return new Promise((resolve) => {
      const tl = gsap.timeline({ onComplete: resolve });

      tl.to('.preloader__letter', { y: 0, duration: 0.9, stagger: 0.06, ease: 'power4.out' }, 0.1);

      const state = { v: 0 };
      tl.to(state, {
        v: 100, duration: 1.6, ease: 'power2.inOut',
        onUpdate: () => {
          const v = Math.round(state.v);
          count.textContent = String(v).padStart(3, '0');
          bar.style.transform = `scaleX(${v / 100})`;
          status.textContent = statuses[Math.min(statuses.length - 1, Math.floor(v / 28))];
        }
      }, 0.2);

      tl.to('.preloader__meta', { opacity: 0, duration: 0.3 }, '-=0.1');
      tl.to(el, {
        yPercent: -100, duration: 0.9, ease: 'power4.inOut',
        onStart: () => document.body.classList.remove('is-locked'),
        onComplete: () => el.classList.add('is-done')
      }, '-=0.15');
    });
  };

  /* ============================================================
     3. HERO-ИНТРО — split-text заголовок (GSAP)
     Если GSAP нет — ничего не прячем, текст просто виден сразу.
     ============================================================ */
  const heroIntro = () => {
    if (!window.gsap || reducedMotion) return;

    const chars = [];
    $$('#hero-title [data-split]').forEach((el) => {
      chars.push(...NOCTUA.splitText(el));
    });

    gsap.set(chars, { yPercent: 110 });
    gsap.set(['#hero-sub', '#hero-actions', '.hero__eyebrow', '.hero__hint'], { opacity: 0, y: 20 });

    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.to(chars, { yPercent: 0, duration: 1.1, stagger: 0.035 }, 0)
      .to('.hero__eyebrow', { opacity: 1, y: 0, duration: 0.7 }, 0.3)
      .to('#hero-sub', { opacity: 1, y: 0, duration: 0.8 }, 0.5)
      .to('#hero-actions', { opacity: 1, y: 0, duration: 0.8 }, 0.65)
      .to('.hero__hint', { opacity: 1, y: 0, duration: 0.8 }, 0.8);
  };

  /* ============================================================
     4. REVEAL-СИСТЕМА (IntersectionObserver + CSS) — «всплытие» секций.
     Гарантированно работает без каких-либо библиотек.
     ============================================================ */
  const initReveals = () => {
    const els = $$('[data-reveal]');
    if (!els.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    // Заголовки с посимвольным каскадом: сплитим заранее и раздаём
    // задержки буквам — включается тем же .is-revealed, что и блок
    els.forEach((el) => {
      if (!el.hasAttribute('data-split-chars')) return;
      let i = 0;
      const bump = (ch) => {
        ch.style.setProperty('--cd', `${Math.min(i * 0.022, 0.7)}s`);
        i += 1;
      };
      const spans = el.querySelectorAll('[data-split]');
      if (spans.length) {
        spans.forEach((span) => NOCTUA.splitText(span).forEach(bump));
      } else {
        NOCTUA.splitText(el).forEach(bump);
      }
    });

    // Каскадная задержка внутри общего родителя (карточки, цифры)
    const groups = new Map();
    els.forEach((el) => {
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      groups.set(parent, idx + 1);
      el.style.setProperty('--rd', `${Math.min(idx * 0.1, 0.5)}s`);
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-revealed');
        io.unobserve(el);
        // После входа убираем задержку, чтобы hover-эффекты были мгновенными
        setTimeout(() => { el.style.transitionDelay = '0s'; }, 1400);
      });
    // threshold: 0 + без нижнего отступа — триггер в момент, когда блок ТОЛЬКО ЧТО
    // появился на экране. Анимация полностью отыгрывает на глазах при доскролле.
    // (Любой отрицательный rootMargin/порог срабатывает за нижним краем — пользователь
    // видит текст уже финальным, «резко»)
    }, { threshold: 0, rootMargin: '0px 0px' });

    els.forEach((el) => io.observe(el));
  };

  /* ============================================================
     5. МАНИФЕСТ — слова всплывают каскадом («рассвет») по скроллу
     ============================================================ */
  const initManifest = () => {
    const box = document.getElementById('manifest-text');
    if (!box) return;

    // Сплит по словам с сохранением <em>
    const parts = [...box.childNodes].map((node) => ({
      text: node.textContent,
      em: node.nodeName === 'EM'
    }));
    box.setAttribute('aria-label', parts.map((p) => p.text).join('').trim());
    box.textContent = '';

    let i = 0;
    parts.forEach(({ text, em }) => {
      text.split(/\s+/).filter(Boolean).forEach((word) => {
        const span = document.createElement('span');
        span.className = 'word';
        span.setAttribute('aria-hidden', 'true');
        if (em) {
          const e = document.createElement('em');
          e.textContent = word;
          span.appendChild(e);
        } else {
          span.textContent = word;
        }
        span.style.setProperty('--wd', `${Math.min(i * 0.04, 1.2)}s`);
        i += 1;
        box.appendChild(span);
        box.appendChild(document.createTextNode(' '));
      });
    });

    if (reducedMotion || !('IntersectionObserver' in window)) {
      box.classList.add('is-revealed');
      return;
    }

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        box.classList.add('is-revealed');
        io.disconnect();
      }
    }, { threshold: 0.15 });

    io.observe(box);
  };

  /* ============================================================
     6. СОЗВЕЗДИЕ — линии соединяются, когда секция входит в экран
     (CSS transition + пер-элементные задержки вместо ScrollTrigger:
      надёжно в любом браузере)
     ============================================================ */
  const initConstellation = () => {
    const stage = document.getElementById('constellation-stage');
    if (!stage) return;

    $$('.constellation__lines path', stage).forEach((path, i) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(len);
      path.style.transition = `stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1) ${i * 0.14}s`;
    });

    $$('.constellation__stars circle', stage).forEach((star, i) => {
      star.style.transition = `opacity 0.5s ease ${0.3 + i * 0.1}s, transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) ${0.3 + i * 0.1}s`;
    });

    const draw = () => stage.classList.add('is-drawn');

    if (reducedMotion || !('IntersectionObserver' in window)) {
      // Без анимации: линии уже нарисованы
      $$('.constellation__lines path', stage).forEach((p) => {
        p.style.strokeDashoffset = '0';
        p.style.transition = 'none';
      });
      draw();
      return;
    }

    const io = new IntersectionObserver(([entry]) => {
      // Стартуем, когда видно 40% сцены — эффект успевает прочитаться
      // Порог 0.1 (было 0.4): сцена высокая, на мобильном 40% видимости
      // могло не наступить никогда — и линии не соединялись
      if (entry.isIntersecting) {
        requestAnimationFrame(draw);
        io.disconnect();
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    io.observe(stage);
  };

  /* ============================================================
     7. СЧЁТЧИКИ ЦИФР — честный пересчёт 0 → 2240 через rAF,
     без GSAP: стартует один раз при входе в вьюпорт
     ============================================================ */
  const initCounters = () => {
    const els = $$('[data-count]');
    if (!els.length) return;

    const animate = (el) => {
      const target = parseInt(el.dataset.count, 10);
      const dur = 1500;
      const t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3); // ease-out cubic
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(target * ease(p)).toLocaleString('ru-RU');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => {
        el.textContent = parseInt(el.dataset.count, 10).toLocaleString('ru-RU');
      });
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  };

  /* ============================================================
     8. ПАРАЛЛАКС HERO — вручную на rAF: работает и с Lenis,
     и с нативным скроллом, без ScrollTrigger
     ============================================================ */
  const initParallax = () => {
    if (reducedMotion) return;
    const content = document.querySelector('.hero__content');
    if (!content) return;

    let lastY = -1;
    const update = () => {
      const y = window.scrollY;
      if (y > window.innerHeight || y === lastY) return;
      lastY = y;
      content.style.transform = `translateY(${y * 0.35}px)`;
      content.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.8)));
    };
    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  };

  /* ---------- Точка входа модуля ---------- */
  window.NOCTUA.initAnimations = async () => {
    const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('NOCTUA:', name, e); } };
    safe('starfield', initStarfield);
    await preloader();
    safe('heroIntro', heroIntro);
    safe('reveals', initReveals);
    safe('manifest', initManifest);
    safe('constellation', initConstellation);
    safe('counters', initCounters);
    safe('parallax', initParallax);
  };
})();
