/* ============================================================
   SCROLL — шапка при скролле, параллакс hero, кнопка «наверх».
   Только transform, всё в rAF, уважаем reduced-motion.
   ============================================================ */
(function () {
  "use strict";

  var header = document.getElementById("header");
  var heroBg = document.getElementById("hero-bg");
  var toTop = document.getElementById("to-top");
  var progressBar = document.getElementById("progress-bar");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY || 0;

      if (header) {
        header.classList.toggle("is-solid", y > 24);
      }

      // Параллакс фона hero: фон уезжает медленнее контента
      if (heroBg && !reduced) {
        var hero = heroBg.closest(".hero");
        if (hero && y < hero.offsetHeight) {
          heroBg.style.transform = "translateY(" + y * 0.25 + "px)";
        }
      }

      if (toTop) {
        toTop.classList.toggle("is-visible", y > 600);
      }

      // Полоса прогресса чтения в самом верху страницы
      if (progressBar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
      }

      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: reduced ? "auto" : "smooth",
      });
    });
  }
})();
