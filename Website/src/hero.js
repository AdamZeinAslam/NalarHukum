/* NalarHukum — rotating hero backdrop.
   Three editorial photographs cross-fade behind the page title.
   Also works when the system reduces motion (switches without fade),
   and the dots let the reader pick a picture. */
(function () {
  "use strict";

  var media = document.querySelector(".hero-media");
  if (!media) return;

  var slides = Array.prototype.slice.call(media.querySelectorAll(".hero-slide"));
  if (slides.length < 2) return;

  var dots = Array.prototype.slice.call(document.querySelectorAll("[data-hero-dot]"));
  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) media.classList.add("no-fade");

  var current = 0;
  var interval = 6500;
  var timer = null;

  function show(index) {
    slides[current].classList.remove("is-active");
    if (dots[current]) {
      dots[current].classList.remove("is-active");
      dots[current].removeAttribute("aria-current");
    }
    current = ((index % slides.length) + slides.length) % slides.length;
    slides[current].classList.add("is-active");
    if (dots[current]) {
      dots[current].classList.add("is-active");
      dots[current].setAttribute("aria-current", "true");
    }
  }

  function stop() {
    if (timer) { window.clearInterval(timer); timer = null; }
  }

  function start() {
    stop();
    timer = window.setInterval(function () {
      if (document.hidden) return;
      show(current + 1);
    }, interval);
  }

  dots.forEach(function (dot, i) {
    dot.addEventListener("click", function () {
      show(i);
      start();
    });
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  start();
})();
