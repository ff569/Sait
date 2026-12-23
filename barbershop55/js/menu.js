/* ============================================================
   MENU — бургер-меню на весь экран (мобильные).
   Открытие/закрытие, Esc, клик по ссылке, блокировка скролла.
   ============================================================ */
(function () {
  "use strict";

  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");

  if (!burger || !nav) return;

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    document.body.style.overflow = open ? "hidden" : "";
  }

  burger.addEventListener("click", function () {
    setOpen(!nav.classList.contains("is-open"));
  });

  // Закрываем меню при переходе по якорю
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      burger.focus();
    }
  });

  // Сброс состояния при возврате на десктопную ширину
  window.matchMedia("(min-width: 769px)").addEventListener("change", function (e) {
    if (e.matches) setOpen(false);
  });
})();
