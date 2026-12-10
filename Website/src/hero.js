/* NalarHukum — rotating hero backdrop.
   Three editorial photographs cross-fade behind the page title.
   Kept deliberately small and self-contained; no application state is touched. */
(function () {
  "use strict";

  var media = document.querySelector(".hero-media");
  if (!media) return;

  var slides = Array.prototype.slice.call(media.querySelectorAll(".hero-slide"));
  if (slides.length < 2) return;

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  var current = 0;
  var interval = 7000;

  function advance() {
    if (document.hidden) return;
    slides[current].classList.remove("is-active");
    current = (current + 1) % slides.length;
    slides[current].classList.add("is-active");
  }

  window.setInterval(advance, interval);
})();
