/* NELL BARDSLEY — layered parallax.

   Any element with data-speed moves at a different rate from the page as
   its section scrolls past. Positive numbers move faster than the page (the
   foreground: a hanging sign, a downpipe), negative numbers lag behind it
   (the background: the stone wall, the large ampersand).

   The offset is measured from the centre of the nearest [data-parallax]
   container rather than from the element itself, so moving the element
   never feeds back into its own measurement.

   Skipped entirely for anyone who has asked for reduced motion. */

(function (root, doc) {
  'use strict';

  var reduce = doc.documentElement.getAttribute('data-still') === '1';
  try { reduce = reduce || root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce) return;

  function start() {
    var list = Array.prototype.slice.call(doc.querySelectorAll('[data-speed]')).map(function (el) {
      return {
        el: el,
        box: el.closest('[data-parallax]') || el.parentElement,
        k: parseFloat(el.getAttribute('data-speed')) || 0,
        /* SVG layers move in drawing units, so the offset is scaled back to
           screen pixels: the move looks the same at any width. */
        svg: el.ownerSVGElement || null
      };
    });
    if (!list.length) return;

    var queued = false, backstop = 0;

    function apply() {
      queued = false;
      clearTimeout(backstop);
      var vh = root.innerHeight;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var r = it.box.getBoundingClientRect();
        if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
        var d = (r.top + r.height / 2) - vh / 2;
        var y = Math.max(-140, Math.min(140, d * it.k));
        if (it.svg) {
          var vb = it.svg.viewBox && it.svg.viewBox.baseVal;
          var w = it.svg.getBoundingClientRect().width;
          if (vb && vb.width && w) y = y * vb.width / w;
        }
        it.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
      }
    }

    function request() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(apply);
      backstop = setTimeout(function () { if (queued) apply(); }, 120);
    }

    root.addEventListener('scroll', request, { passive: true });
    root.addEventListener('resize', request);
    root.addEventListener('load', request);
    apply();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();

})(window, document);
