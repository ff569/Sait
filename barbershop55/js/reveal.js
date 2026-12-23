/* ============================================================
   REVEAL — мягкое появление блоков (IntersectionObserver).
   Только opacity + translateY, easing var(--ease).
   [data-stagger] на родителе задаёт каскад для детей [data-reveal].
   ============================================================ */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

  if (!items.length) return;

  // Reduced motion: показываем всё сразу, без трансформаций
  if (reduced || !("IntersectionObserver" in window)) {
    items.forEach(function (el) {
      el.classList.add("is-revealed");
    });
    return;
  }

  // Присваиваем каскадные задержки внутри групп [data-stagger]
  Array.prototype.forEach.call(document.querySelectorAll("[data-stagger]"), function (group) {
    var kids = Array.prototype.slice.call(group.querySelectorAll("[data-reveal]"));
    kids.forEach(function (el, i) {
      el.style.setProperty("--rd", (i * 0.09).toFixed(2) + "s");
    });
  });

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -8% 0px" }
  );

  items.forEach(function (el) {
    observer.observe(el);
  });
})();
