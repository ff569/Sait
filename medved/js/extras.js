/* ============================================================
   МЕДВЕДЬ — extras.js (уникальные интерактивы кейса, которых нет в движке)
   Подключается ПОСЛЕ main.js; работает поверх общего движка.

   1. ЛАПА — «погладить медведя»: счётчик (localStorage) + золотые отпечатки;
      копирование номера телефона с тостом.
   2. РАБОТЫ — горизонтальный scroll-snap + прогресс-бар прокрутки.
   3. ФОТО — graceful fallback: битый <img data-photo> → золотая заглушка .ph.
   4. MEASURED-MOTION — измеренная кривая t→c (таблица + smoothstep) вместо
      безликого ease: медленный старт, рывок в середине, мягкая посадка.
   5. ОТЗЫВЫ — карусель цитат с Яндекс.Карт (тексты дословно из scrin1-4.jpg).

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
     1. ЛАПА — «погладить медведя»: счётчик в localStorage,
        золотой отпечаток лапы в случайном месте hero.
     ------------------------------------------------------------ */
  const PAWS_KEY = 'medved-paws';

  const pawWord = (n) => {
    const d10 = n % 10; const d100 = n % 100;
    if (d10 === 1 && d100 !== 11) return 'раз';
    if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return 'раза';
    return 'раз';
  };

  const PAW_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:100%;height:100%">'
    + '<circle cx="7" cy="7" r="2.4" fill="currentColor"/>'
    + '<circle cx="12" cy="5.4" r="2.4" fill="currentColor"/>'
    + '<circle cx="17" cy="7" r="2.4" fill="currentColor"/>'
    + '<path d="M12 10c-3.6 0-6.2 2.6-6.2 5.6 0 2.4 2 3.8 6.2 3.8s6.2-1.4 6.2-3.8C18.2 12.6 15.6 10 12 10z" fill="currentColor"/>'
    + '</svg>';

  const showPawCount = (n) => {
    const note = $('#paw-note');
    if (!note) return;
    note.textContent = 'медведя погладили: ' + n + ' ' + pawWord(n);
    note.hidden = false;
  };

  const spawnPawPrint = (hero) => {
    const print = document.createElement('span');
    print.className = 'paw-print';
    print.style.setProperty('--rot', String(Math.round(Math.random() * 48 - 24)) + 'deg');
    print.style.left = (8 + Math.random() * 78) + '%';
    print.style.top = (12 + Math.random() * 70) + '%';
    print.innerHTML = PAW_SVG;
    hero.appendChild(print);
    print.addEventListener('animationend', () => print.remove(), { once: true });
  };

  const initPaw = () => {
    const btn = $('#paw-btn');
    const hero = $('#hero');
    if (!btn || !hero) return;
    const saved = Number(localStorage.getItem(PAWS_KEY) || '0');
    if (saved > 0) showPawCount(saved);
    btn.addEventListener('click', () => {
      const n = Number(localStorage.getItem(PAWS_KEY) || '0') + 1;
      localStorage.setItem(PAWS_KEY, String(n));
      showPawCount(n);
      btn.classList.remove('is-patted');
      void btn.offsetWidth;
      btn.classList.add('is-patted');
      if (!N.reducedMotion) spawnPawPrint(hero);
    });
  };

  /* ------------------------------------------------------------
     1b. КОПИРОВАНИЕ НОМЕРА — буфер обмена + тост-плашка.
     ------------------------------------------------------------ */
  const initCopyPhone = () => {
    const btn = $('#copy-phone');
    const toast = $('#toast');
    if (!btn || !toast) return;
    let timer = 0;
    const show = (msg) => {
      toast.textContent = msg;
      toast.classList.add('is-shown');
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove('is-shown'), 2200);
    };
    btn.addEventListener('click', async () => {
      const phone = btn.dataset.phone || '';
      try {
        await navigator.clipboard.writeText(phone);
        show('номер в буфере — медведь ждёт звонка');
      } catch (err) {
        show(phone);
      }
    });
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

  /* ------------------------------------------------------------
     5. ОТЗЫВЫ — карусель цитат с Яндекс.Карт. Тексты взяты ДОСЛОВНО
     из скриншотов (assets/scrin1-4.jpg), ничего не придумано.
     Смена: fade 0.45s через .is-swapping, reducedMotion — мгновенно.
     ------------------------------------------------------------ */
  const REVIEWS = [
    { text: 'Спасибо. Быстро и качественно, вежливое общение, рекомендую', date: 'ноябрь 2026' },
    { text: 'Отличный барбершоп, хорошая атмосфера', date: 'сентябрь 2026' },
    { text: 'Хорошая парикмахерская, уютно, стильно. Парикмахер Юлия, постригла очень хорошо, учла все предпочтения. Советую', date: 'октябрь 2026' },
    { text: 'Уже не первый раз подстригаю сына здесь, подтянулся супруг в это место 👍 все супер 👍', date: 'октябрь 2026' }
  ];

  const initReviews = () => {
    const box = $('.review');
    const quote = $('#review-quote');
    const date = $('#review-date');
    const count = $('#review-count');
    const prev = $('#review-prev');
    const next = $('#review-next');
    if (!box || !quote || !date || !count || !prev || !next) return;
    let index = 0;
    let busy = false;
    const pad = (n) => String(n + 1).padStart(2, '0');
    const render = (i) => {
      quote.textContent = REVIEWS[i].text;
      date.textContent = REVIEWS[i].date;
      count.textContent = `${pad(i)} / ${pad(REVIEWS.length - 1)}`;
    };
    const swap = (step) => {
      if (busy) return;
      const target = (index + step + REVIEWS.length) % REVIEWS.length;
      if (target === index) return;
      busy = true;
      if (N.reducedMotion) {
        index = target;
        render(index);
        busy = false;
        return;
      }
      box.classList.add('is-swapping');
      setTimeout(() => {
        index = target;
        render(index);
        box.classList.remove('is-swapping');
        setTimeout(() => { busy = false; }, 460);
      }, 460);
    };
    prev.addEventListener('click', () => swap(-1));
    next.addEventListener('click', () => swap(1));
    render(0);
  };

  /* ---------- СТАРТ ---------- */
  const boot = () => {
    safe('paw', initPaw);
    safe('copyphone', initCopyPhone);
    safe('works', initWorks);
    safe('reviews', initReviews);
    safe('photofallback', initPhotoFallback);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
