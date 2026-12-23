/* ============================================================
   COUNTERS — анимированные числа (рейтинг, отзывы, адреса).
   Запуск один раз при появлении, rAF, easing ease-out.
   Ячейка с временем НЕ анимируется (нет data-counter).
   ============================================================ */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-counter]"));

  if (!counters.length) return;

  function render(el, value, decimals) {
    el.textContent = value.toFixed(decimals).replace(".", ",");
  }

  function animate(el) {
    var to = parseFloat(el.getAttribute("data-to"));
    if (isNaN(to)) return;
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);

    if (reduced) {
      render(el, to, decimals);
      return;
    }

    var duration = 1400;
    var start = null;

    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      render(el, to * eased, decimals);
      if (t < 1) window.requestAnimationFrame(step);
    }

    window.requestAnimationFrame(step);
  }

  if (!("IntersectionObserver" in window)) {
    counters.forEach(function (el) {
      animate(el);
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach(function (el) {
    observer.observe(el);
  });
})();
