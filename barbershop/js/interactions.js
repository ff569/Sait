/* ============================================================
   NOCTUA — interactions.js
   Кастомный курсор, магнитные кнопки, свечение карточек.
   Всё — только для точных указателей (мышь): на таче не активируем.
   ============================================================ */

(() => {
  const { reducedMotion, isTouch, lerp, rafThrottle } = window.NOCTUA;

  /* ============================================================
     1. КУРСОР: точка следует мгновенно, кольцо — с инерцией lerp.
     Двойная система читается как «взгляд» обсерватории.
     ============================================================ */
  const initCursor = () => {
    if (isTouch || !document.getElementById('cursor')) return;
    document.body.classList.add('has-custom-cursor');

    const cursor = document.getElementById('cursor');
    const dot = cursor.querySelector('.cursor__dot');
    const ring = cursor.querySelector('.cursor__ring');

    const pos = { x: -100, y: -100, rx: -100, ry: -100 };
    let visible = false;

    window.addEventListener('pointermove', (e) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible) {
        visible = true;
        cursor.style.opacity = '1';
        pos.rx = pos.x; pos.ry = pos.y; // стартуем кольцо из точки, без «прыжка» через экран
      }
    }, { passive: true });

    const loop = () => {
      pos.rx = lerp(pos.rx, pos.x, 0.14);
      pos.ry = lerp(pos.ry, pos.y, 0.14);
      dot.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`;
      ring.style.transform = `translate(${pos.rx}px, ${pos.ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    // Состояние hover на интерактивных элементах — делегирование, один слушатель
    const hoverSelector = 'a, button, [data-magnetic]';
    document.addEventListener('pointerover', (e) => {
      if (e.target.closest(hoverSelector)) cursor.classList.add('is-hover');
    });
    document.addEventListener('pointerout', (e) => {
      if (e.target.closest(hoverSelector)) cursor.classList.remove('is-hover');
    });
  };

  /* ============================================================
     2. МАГНИТНЫЕ КНОПКИ: элемент тянется к курсору в радиусе,
     внутри — текст тянется сильнее корпуса (двухслойный магнит).
     ============================================================ */
  const initMagnets = () => {
    if (isTouch || reducedMotion) return;

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const strength = 0.35;
      const innerStrength = 0.55;

      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const relX = e.clientX - rect.left - rect.width / 2;
        const relY = e.clientY - rect.top - rect.height / 2;
        el.style.transform = `translate(${relX * strength}px, ${relY * strength}px)`;
        const inner = el.querySelector('span');
        if (inner) inner.style.transform = `translate(${relX * innerStrength}px, ${relY * innerStrength}px)`;
      });

      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
        el.querySelector('span')?.style.setProperty('transform', '');
      });
    });
  };

  /* ============================================================
     3. СВЕЧЕНИЕ КАРТОЧЕК: CSS-переменные --mx/--my задают позицию
     радиального градиента. rafThrottle, чтобы не считать на каждый
     пиксель движения.
     ============================================================ */
  const initCardGlow = () => {
    if (isTouch) return; // на таче свечения нет — hover там ложный
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', rafThrottle((e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        // Лёгкий tilt: макс ±2°, чтобы не выглядело дёшево
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -4;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 4;
        card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`;
      }), { passive: true });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  };

  /* ---------- Точка входа модуля ---------- */
  window.NOCTUA.initInteractions = () => {
    initCursor();
    initMagnets();
    initCardGlow();
  };
})();
