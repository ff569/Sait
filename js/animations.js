/* ============================================================
   NOCTUA — animations.js
   Генеративный звёздный canvas + вся GSAP-хореография скролла.
   Запускается после utils.js (defer, порядок сохранён).
   ============================================================ */

(() => {
  const { reducedMotion, isTouch, rand, onVisible } = window.NOCTUA;

  /* Если GSAP не догрузился (медленный CDN, блокировка провайдером) —
     сайт обязан остаться рабочим: убираем прелоадер без анимаций. */
  if (!window.gsap || !window.ScrollTrigger) {
    document.getElementById('preloader')?.classList.add('is-done');
    document.body.classList.remove('is-locked');
    window.NOCTUA_READY = true;
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ============================================================
     1. ЗВЁЗДНОЕ НЕБО — генеративный hero-фон на canvas
     Решения:
     • 3 слоя параллакса с разной глубиной — дёшево и объёмно;
     • количество звёзд зависит от площади экрана (не от DPR!),
       иначе 4K-монитор убивает FPS;
     • метеоры редкие (раз в 4–9 с) — дефицит = ценность;
     • reducedMotion: одна статичная отрисовка, без цикла.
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // DPR выше 2 не даёт видимой разницы
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Плотность подгоняем под площадь: ~1 звезда на 1800px², на таче — реже
      const area = canvas.offsetWidth * canvas.offsetHeight;
      const density = isTouch ? 4200 : 1800;
      const count = reducedMotion ? Math.min(160, area / 4200) : Math.min(420, area / density);

      stars = Array.from({ length: count }, () => ({
        x: rand(0, canvas.offsetWidth),
        y: rand(0, canvas.offsetHeight),
        r: rand(0.4, 1.6),
        depth: rand(0.2, 1),                 // глубина = фактор параллакса
        baseAlpha: rand(0.25, 0.95),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.4, 1.4),
        warm: Math.random() < 0.12           // часть звёзд — тёплые, как акцент бренда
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
      meteors.push({
        x: rand(canvas.offsetWidth * 0.2, canvas.offsetWidth),
        y: rand(0, canvas.offsetHeight * 0.3),
        vx: -rand(6, 10), vy: rand(3, 5),
        life: 1
      });
    };

    const draw = (t) => {
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      mouse.x += (mouse.tx - mouse.x) * 0.04; // инерция параллакса
      mouse.y += (mouse.ty - mouse.y) * 0.04;

      stars.forEach((s) => drawStar(s, t / 1000, mouse.x, mouse.y));

      meteors = meteors.filter((m) => m.life > 0);
      meteors.forEach((m) => {
        m.x += m.vx; m.y += m.vy; m.life -= 0.012;
        const grad = ctx.createLinearGradient(m.x, m.y, m.x + 60, m.y - 30);
        grad.addColorStop(0, `rgba(244, 239, 230, ${0.9 * m.life})`);
        grad.addColorStop(1, 'rgba(244, 239, 230, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x + 60, m.y - 30);
        ctx.stroke();
      });

      if (running) rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      if (reducedMotion) { draw(0); running = false; return; } // один статичный кадр
      rafId = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    build();
    start();

    // Рисуем только пока hero в вьюпорте
    onVisible(canvas, start, stop);

    // Метеоры живут по таймеру, независимому от rAF
    if (!reducedMotion) {
      const loop = () => {
        if (running) spawnMeteor();
        setTimeout(loop, rand(4000, 9000));
      };
      setTimeout(loop, rand(2000, 4000));
    }

    // Параллакс за мышью — только desktop; на таче небо дышит само
    if (!isTouch) {
      window.addEventListener('pointermove', (e) => {
        mouse.tx = e.clientX / window.innerWidth;
        mouse.ty = e.clientY / window.innerHeight;
      }, { passive: true });
    }

    // Пересборка с дебаунсом — resize меняет и плотность, и позиции
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { build(); if (!running) draw(0); }, 200);
    }, { passive: true });
  };

  /* ============================================================
     2. ПРЕЛОАДЕР — счётчик, буквы, шторка
     ============================================================ */
  const preloader = () => {
    const el = document.getElementById('preloader');
    if (!el) { window.NOCTUA_READY = true; return Promise.resolve(); }

    document.body.classList.add('is-locked');
    // Флаг для страховочного таймера в index.html: ставим заранее,
    // потому что страховой таймер стартует раньше deferred-скриптов
    window.NOCTUA_READY = true;

    const count = document.getElementById('preloader-count');
    const bar = document.getElementById('preloader-bar');
    const status = document.getElementById('preloader-status');
    const statuses = ['настраиваем оптику…', 'ловим фокус…', 'открываем купол…', 'тьма готова'];

    return new Promise((resolve) => {
      if (reducedMotion) {
        el.classList.add('is-done');
        document.body.classList.remove('is-locked');
        resolve();
        return;
      }

      const tl = gsap.timeline({ onComplete: resolve });

      // Буквы бренда всплывают каскадом
      tl.to('.preloader__letter', {
        y: 0, duration: 0.9, stagger: 0.06, ease: 'power4.out'
      }, 0.1);

      // Счётчик 000 → 100 с живой сменой статусов
      const state = { v: 0 };
      tl.to(state, {
        v: 100, duration: 1.8, ease: 'power2.inOut',
        onUpdate: () => {
          const v = Math.round(state.v);
          count.textContent = String(v).padStart(3, '0');
          bar.style.transform = `scaleX(${v / 100})`;
          status.textContent = statuses[Math.min(statuses.length - 1, Math.floor(v / 28))];
        }
      }, 0.2);

      // Шторка уезжает вверх, счётчик догорает
      tl.to('.preloader__meta', { opacity: 0, duration: 0.3 }, '-=0.1');
      tl.to(el, {
        yPercent: -100, duration: 0.9, ease: 'power4.inOut',
        onStart: () => document.body.classList.remove('is-locked'),
        onComplete: () => el.classList.add('is-done')
      }, '-=0.15');
    });
  };

  /* ============================================================
     3. HERO-ИНТРО — split-text заголовок после прелоадера
     ============================================================ */
  const heroIntro = () => {
    if (reducedMotion) return;

    const chars = [];
    document.querySelectorAll('#hero-title [data-split]').forEach((el) => {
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
     4. SCROLL-РЕВИЛЫ — заголовки, манифест, карточки, CTA
     ============================================================ */
  const scrollReveals = () => {
    if (reducedMotion) return;

    // Заголовки секций: сплит по словам, каскад снизу
    document.querySelectorAll('[data-split-reveal]').forEach((el) => {
      const chars = NOCTUA.splitText(el);
      gsap.from(chars, {
        yPercent: 60, opacity: 0, duration: 0.7,
        stagger: 0.015, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    // Манифест: слова проявляются по мере чтения — темп задаёт скролл
    const manifestText = document.getElementById('manifest-text');
    if (manifestText) {
      // Сплит по словам с сохранением <em> как отдельного слова
      const source = [...manifestText.childNodes];
      const parts = source.map((node) => ({ text: node.textContent, em: node.nodeName === 'EM' }));
      manifestText.setAttribute('aria-label', parts.map((p) => p.text).join('').trim());
      manifestText.textContent = '';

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
          manifestText.appendChild(span);
          manifestText.appendChild(document.createTextNode(' '));
        });
      });

      gsap.from(manifestText.querySelectorAll('.word'), {
        opacity: 0.12, yPercent: 30,
        stagger: 0.06, ease: 'none',
        scrollTrigger: {
          trigger: manifestText, start: 'top 80%', end: 'bottom 45%',
          scrub: 0.6
        }
      });
    }

    // Карточки программ: каскадный подъём; clearProps освобождает
    // inline-стили, чтобы CSS-hover и tilt работали после ревила
    gsap.from('.card', {
      y: 60, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.programs__grid', start: 'top 85%', once: true }
    });

    // CTA-заголовок
    document.querySelectorAll('.book__title [data-split]').forEach((el) => {
      const chars = NOCTUA.splitText(el);
      gsap.from(chars, {
        yPercent: 80, opacity: 0, duration: 0.8,
        stagger: 0.02, ease: 'power4.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    // Цитата
    gsap.from('#numbers-quote', {
      opacity: 0, y: 40, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '#numbers-quote', start: 'top 85%', once: true }
    });
  };

  /* ============================================================
     5. СОЗВЕЗДИЕ — SVG-линии прорисовываются скроллом (scrub)
     Решение: каждому path задаём dasharray = длине, дальше
     ScrollTrigger просто крутит dashoffset. Работает как «рука,
     соединяющая звёзды» — идеально под механику скролла.
     ============================================================ */
  const constellationDraw = () => {
    const stage = document.getElementById('constellation-stage');
    if (!stage) return;

    const paths = stage.querySelectorAll('.constellation__lines path');
    paths.forEach((path) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(len);
    });

    if (reducedMotion) {
      paths.forEach((p) => { p.style.strokeDashoffset = '0'; });
      return;
    }

    gsap.to(paths, {
      strokeDashoffset: 0,
      ease: 'none',
      stagger: 0.1,
      scrollTrigger: {
        trigger: stage, start: 'top 75%', end: 'bottom 55%', scrub: 0.5
      }
    });

    // Звёзды загораются последовательно — «вслед за линиями»
    gsap.from(stage.querySelectorAll('.constellation__stars circle'), {
      scale: 0, transformOrigin: 'center', opacity: 0,
      duration: 0.5, stagger: 0.08, ease: 'back.out(2.5)',
      scrollTrigger: { trigger: stage, start: 'top 70%', once: true }
    });

    gsap.from('#constellation-caption', {
      opacity: 0, y: 30, duration: 0.8,
      scrollTrigger: { trigger: '#constellation-caption', start: 'top 90%', once: true }
    });
  };

  /* ============================================================
     6. ПАРАЛЛАКС — hero-контент уплывает медленнее скролла
     ============================================================ */
  const parallax = () => {
    if (reducedMotion) return;
    gsap.to('.hero__content', {
      yPercent: 18, opacity: 0.4, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  };

  /* ============================================================
     7. СЧЁТЧИКИ ЦИФР — один раз при входе в вьюпорт
     ============================================================ */
  const counters = () => {
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseInt(el.dataset.count, 10);
      if (reducedMotion) { el.textContent = target.toLocaleString('ru-RU'); return; }

      el.closest('.number')?.classList.add('is-visible');
      const state = { v: 0 };
      gsap.to(state, {
        v: target, duration: 1.8, ease: 'power2.out',
        onUpdate: () => { el.textContent = Math.round(state.v).toLocaleString('ru-RU'); },
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });
  };

  /* ---------- Точка входа модуля: вызывается из main.js после прелоадера ----------
     Каждый блок в своём try/catch: ошибка в одной анимации
     не должна убивать остальные секции. */
  window.NOCTUA.initAnimations = async () => {
    const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('NOCTUA:', name, e); } };
    safe('starfield', initStarfield);
    await preloader();
    safe('heroIntro', heroIntro);
    safe('scrollReveals', scrollReveals);
    safe('constellation', constellationDraw);
    safe('parallax', parallax);
    safe('counters', counters);
    ScrollTrigger.refresh();
  };
})();
