/* ============================================================
   NOCTUA — utils.js
   Мелкие хелперы. Всё здесь не знает о GSAP — чистая математика.
   ============================================================ */

const NOCTUA = window.NOCTUA || {};

/* Анимации отключаются ТОЛЬКО явным выбором пользователя (кнопка-переключатель).
   Системную prefers-reduced-motion намеренно не учитываем: на многих Android
   она включена незаметно для владельца («Убрать анимации» в доступности) —
   и сайт зря лишается всей анимации. Выбор хранится в localStorage. */
NOCTUA.reducedMotion = (() => {
  try { return localStorage.getItem('noctua-motion') === 'off'; } catch (_) { return false; }
})();

/* Тач-устройство: курсор и магниты там не нужны */
NOCTUA.isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

/* Ограничение значения диапазоном */
NOCTUA.clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* Линейная интерполяция — сердце инерции курсора */
NOCTUA.lerp = (a, b, t) => a + (b - a) * t;

/* Случайное число в диапазоне [min, max) */
NOCTUA.rand = (min, max) => min + Math.random() * (max - min);

/* Троттлинг через rAF: событие обрабатывается максимум раз на кадр.
   Пассивные слушатели — обязательны для scroll/touchmove. */
NOCTUA.rafThrottle = (fn) => {
  let ticking = false;
  return (...args) => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      fn(...args);
      ticking = false;
    });
  };
};

/* Рисование только когда вкладка видима — экономит батарею на телефоне */
NOCTUA.onVisible = (el, show, hide) => {
  const observer = new IntersectionObserver(([entry]) => {
    entry.isIntersecting ? show() : hide();
  }, { threshold: 0 });
  observer.observe(el);
  return observer;
};

/* Собственный сплиттер текста по словам и буквам.
   SplitText раньше был платным плагином — свой на 15 строк надёжнее CDN. */
NOCTUA.splitText = (el) => {
  const text = el.textContent;
  el.textContent = '';
  el.setAttribute('aria-label', text);
  const frag = document.createDocumentFragment();
  text.split(' ').forEach((word, i, arr) => {
    const wordSpan = document.createElement('span');
    wordSpan.className = 'word';
    wordSpan.setAttribute('aria-hidden', 'true');
    [...word].forEach((ch) => {
      const chSpan = document.createElement('span');
      chSpan.className = 'char';
      chSpan.style.display = 'inline-block';
      chSpan.textContent = ch;
      wordSpan.appendChild(chSpan);
    });
    frag.appendChild(wordSpan);
    if (i < arr.length - 1) frag.appendChild(document.createTextNode(' '));
  });
  el.appendChild(frag);
  return el.querySelectorAll('.char');
};

window.NOCTUA = NOCTUA;
