/* ============================================================
   МЕДВЕДЬ — extras.js (уникальные интерактивы кейса, которых нет в движке)
   Подключается ПОСЛЕ main.js; работает поверх общего движка.

   1. КОГОТЬ — scratch-off: палец счещает canvas-фольгу, под ней промокод.
   2. РАБОТЫ — горизонтальный scroll-snap + прогресс-бар прокрутки.
   3. ФОТО — graceful fallback: битый <img data-photo> → золотая заглушка .ph.
   4. BOB — idle-дрейф декоративных SVG (урок MotionSites: детерминированный
      сид-рандом, фазы 3.2–5.2s, чтобы ни две детали не двигались в ногу).
   5. MEASURED-MOTION — измеренная кривая t→c (таблица + smoothstep) вместо
      безликого ease: медленный старт, рывок в середине, мягкая посадка.

   Правила движка соблюдены: каждый init в safe(), reducedMotion — из
   NOCTUA (localStorage), при motion-off интерактивы деградируют в контент.
   ============================================================ */
(() => {
  'use strict';

  const N = window.NOCTUA || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const safe = (name, fn) => {
    try { fn(); } catch (e) { console.warn(`MEDVED: ${name}`, e); }
  };

  /* ------------------------------------------------------------
     MEASURED-MOTION (урок MotionSites): кривая покрытия t→c.
     Вместо стандартного ease — измеренная таблица: первые пол-времени
     едва сдвигаемся, в середине рывок, в конце длинная мягкая посадка.
     Между точками — smoothstep (3k² − 2k³).
     ------------------------------------------------------------ */
  const COVER = [
    [0, 0], [0.031, 0.006], [0.134, 0.012], [0.206, 0.023], [0.278, 0.047],
    [0.34, 0.07], [0.412, 0.105], [0.485, 0.158], [0.546, 0.246], [0.583, 0.55],
    [0.62, 0.825], [0.69, 0.9], [0.79, 0.94], [0.85, 0.956], [0.93, 0.975], [1, 1],
  ];
  const smooth = (k) => k * k * (3 - 2 * k);
  const measuredCover = (t) => {
    const x = Math.min(Math.max(t, 0), 1);
    for (let i = 1; i < COVER.length; i += 1) {
      if (x <= COVER[i][0]) {
        const [t0, c0] = COVER[i - 1];
        const [t1, c1] = COVER[i];
        const k = (x - t0) / Math.max(t1 - t0, 1e-6);
        return c0 + (c1 - c0) * smooth(k);
      }
    }
    return 1;
  };
  const playMeasured = (el, ms, apply, done) => {
    const start = performance.now();
    const step = (now) => {
      const c = measuredCover((now - start) / ms);
      apply(el, c);
      if (c < 1) requestAnimationFrame(step);
      else if (done) done();
    };
    requestAnimationFrame(step);
  };

  /* ------------------------------------------------------------
     4. BOB — idle-дрейф декора. Сид фиксированный: композиция
     одинакова при каждой загрузке (детерминированный рандом).
     ------------------------------------------------------------ */
  const initBob = () => {
    if (N.reducedMotion) return;
    const els = Array.from(document.querySelectorAll('[data-bob]'));
    if (!els.length) return;
    let seed = 20261208;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    els.forEach((el) => {
      el.style.setProperty('--bob-dur', `${(3.2 + rnd() * 2).toFixed(2)}s`);
      el.style.setProperty('--bob-delay', `${(-rnd() * 4).toFixed(2)}s`);
    });
  };

  /* ------------------------------------------------------------
     1. КОГОТЬ — scratch-off
     Фольга красится только когда секция доехала до экрана.
     Считаем % счищенного по сетке alpha-канала; >55% — вскрываем.
     ------------------------------------------------------------ */
  const initClaw = () => {
    const card = $('.blade__card');
    const canvas = $('.blade__foil');
    if (!card || !canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const reveal = () => {
      card.classList.add('is-open');
      canvas.style.pointerEvents = 'none';
      /* Вскрытие по measured-кривой: промокод не «прыгает», а мягко
         вырастает — медленный старт, рывок, посадка */
      const code = $('.blade__code', card);
      if (code && !N.reducedMotion) {
        playMeasured(code, 650, (el, c) => {
          el.style.opacity = String(c);
          el.style.transform = `scale(${(0.9 + c * 0.1).toFixed(4)})`;
        });
      }
    };

    if (N.reducedMotion || !('IntersectionObserver' in window)) {
      reveal();
      canvas.remove();
      return;
    }

    const paintFoil = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1c1913');
      g.addColorStop(0.5, '#2a2412');
      g.addColorStop(1, '#161310');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.08)';
      ctx.lineWidth = 1;
      for (let x = -h; x < w; x += 9) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(242, 237, 227, 0.65)';
      ctx.font = `600 ${Math.max(12, Math.min(15, w * 0.032))}px Oswald, sans-serif`;
      ctx.fillText('ПРОВЕДИ КОГТЕМ', w / 2, h / 2 - 8);
      ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
      ctx.fillText('↓', w / 2, h / 2 + 18);
    };

    let scratching = false;
    let strokes = 0;
    const scratch = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      strokes += 1;
      if (strokes % 12 === 0) check();
    };

    const check = () => {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const step = Math.max(16, Math.round(canvas.width / 40));
      let clear = 0;
      let total = 0;
      for (let y = 0; y < canvas.height; y += step) {
        for (let x = 0; x < canvas.width; x += step) {
          total += 1;
          if (data[(y * canvas.width + x) * 4 + 3] < 100) clear += 1;
        }
      }
      if (clear / Math.max(total, 1) > 0.55) reveal();
    };

    canvas.addEventListener('pointerdown', (e) => {
      scratching = true;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      scratch(e);
    });
    canvas.addEventListener('pointermove', (e) => { if (scratching) scratch(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => {
      canvas.addEventListener(type, () => { scratching = false; });
    });

    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      paintFoil();
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(card);
  };

  /* ------------------------------------------------------------
     2. РАБОТЫ — прогресс-бар горизонтальной прокрутки
     ------------------------------------------------------------ */
  const initWorks = () => {
    const track = $('.works__track');
    const fill = $('.works__fill');
    if (!track || !fill) return;
    let queued = false;
    const update = () => {
      queued = false;
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 1;
      fill.style.transform = `scaleX(${(0.1 + p * 0.9).toFixed(4)})`;
    };
    track.addEventListener('scroll', () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  };

  /* ------------------------------------------------------------
     3. ФОТО — graceful fallback: если файл не загрузился (опечатка,
     удалён из репо, сбой CDN), вместо дырки остаётся золотая
     заглушка «МЕДВЕДЬ» на градиенте (стили .ph.is-missing).
     ------------------------------------------------------------ */
  const initPhotoFallback = () => {
    document.querySelectorAll('img[data-photo]').forEach((img) => {
      const fail = () => {
        const holder = img.closest('.ph');
        if (holder) holder.classList.add('is-missing');
        img.remove();
      };
      if (img.complete && img.naturalWidth === 0) {
        fail();
        return;
      }
      img.addEventListener('error', fail, { once: true });
    });
  };

  /* ---------- СТАРТ ---------- */
  const boot = () => {
    safe('claw', initClaw);
    safe('works', initWorks);
    safe('photofallback', initPhotoFallback);
    safe('bob', initBob);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
