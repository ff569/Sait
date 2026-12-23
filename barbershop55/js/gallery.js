/* ============================================================
   GALLERY — горизонтальный слайдер работ.
   scroll-snap + свайп на тач, drag мышью на ПК,
   прогресс-бар по позиции скролла.
   ============================================================ */
(function () {
  "use strict";

  var track = document.getElementById("works-track");
  var bar = document.getElementById("works-bar");

  if (!track || !bar) return;

  function updateBar() {
    var max = track.scrollWidth - track.clientWidth;
    var ratio = max > 0 ? track.scrollLeft / max : 0;
    // Минимум 20% ширины, чтобы полоска была заметна в начале
    bar.style.width = 20 + ratio * 80 + "%";
  }

  track.addEventListener("scroll", updateBar, { passive: true });
  window.addEventListener("resize", updateBar);
  updateBar();

  // Drag мышью на ПК (на тач-устройствах нативный свайп)
  var isDown = false;
  var startX = 0;
  var startScroll = 0;

  track.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") return;
    isDown = true;
    startX = e.clientX;
    startScroll = track.scrollLeft;
    track.style.scrollSnapType = "none";
    track.style.cursor = "grabbing";
  });

  window.addEventListener("pointermove", function (e) {
    if (!isDown) return;
    track.scrollLeft = startScroll - (e.clientX - startX);
  });

  window.addEventListener("pointerup", function () {
    if (!isDown) return;
    isDown = false;
    track.style.scrollSnapType = "";
    track.style.cursor = "";
  });
})();
