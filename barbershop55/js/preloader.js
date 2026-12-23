/* ============================================================
   PRELOADER — логотип + прогресс 0–100%.
   Показывается один раз на сессию/устройство (localStorage).
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "b55-preloader-seen";
  var preloader = document.getElementById("preloader");
  var fill = document.getElementById("preloader-fill");
  var count = document.getElementById("preloader-count");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hide() {
    if (!preloader) return;
    preloader.classList.add("is-done");
    document.body.classList.remove("is-loading");
  }

  // Уже показывали — сразу убираем, без анимации
  var seen = false;
  try {
    seen = localStorage.getItem(STORAGE_KEY) === "1";
  } catch (e) {
    seen = false;
  }

  if (seen || reduced || !fill || !count) {
    hide();
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch (e) {
      /* приватный режим — игнорируем */
    }
    return;
  }

  var progress = 0;
  var timer = window.setInterval(function () {
    // Нелинейный набор: быстро в начале, замедляется к концу
    progress += Math.max(1, Math.round((100 - progress) * 0.12));
    if (progress >= 100) {
      progress = 100;
      window.clearInterval(timer);
      window.setTimeout(hide, 250);
      try {
        localStorage.setItem(STORAGE_KEY, "1");
      } catch (e) {
        /* игнорируем */
      }
    }
    fill.style.width = progress + "%";
    count.textContent = progress;
  }, 40);
})();
