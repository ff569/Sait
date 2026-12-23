/* ============================================================
   MAIN — точка входа: безопасный запуск модулей + год в футере.
   Каждый модуль самодостаточен; safe() не даёт одной ошибке
   уронить остальные.
   ============================================================ */
(function () {
  "use strict";

  function safe(name, fn) {
    try {
      fn();
    } catch (err) {
      if (window.console && window.console.warn) {
        window.console.warn("[b55] модуль " + name + ": ", err);
      }
    }
  }

  // Год в футере — всегда актуальный
  safe("year", function () {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  });
})();
