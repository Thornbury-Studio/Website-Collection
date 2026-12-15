/* The drafting lines on the pit photograph draw themselves in once, when the picture comes into view. */
(function () {
  "use strict";
  var d = document.querySelector(".draft");
  if (!d) return;
  if (!("IntersectionObserver" in window)) { d.classList.add("drawn"); return; }
  var seen = new IntersectionObserver(function (list) {
    if (list[0].isIntersecting) { d.classList.add("drawn"); seen.disconnect(); }
  }, { threshold: 0.35 });
  seen.observe(d);
})();
