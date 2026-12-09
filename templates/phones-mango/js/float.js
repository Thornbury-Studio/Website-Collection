/* MANGO — layered depth on scroll. Pieces of mango hang in three depths around the page content
   and slide at different speeds as the page moves: far ones lag, near ones run ahead.
   Markup: <img class="float far|mid|near" data-k="0.25" data-r="8" ...>
     data-k  how much the piece resists the scroll, as a fraction of its distance from the
             middle of the screen: positive lags behind the page (far away), negative runs
             ahead of it (close to the eye). It sits where the layout put it at mid-screen.
             Inside a pinned stage nothing else moves, so a negative value is simply how fast
             the piece rises as the page is scrolled.
     data-r  degrees of turn per screen height
   Transform only, one requestAnimationFrame per scroll event, nothing when motion is reduced. */
(function () {
  'use strict';
  var els = [].slice.call(document.querySelectorAll('.float'));
  if (!els.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var items = els.map(function (el) {
    return { el: el, k: parseFloat(el.getAttribute('data-k')) || 0, r: parseFloat(el.getAttribute('data-r')) || 0, top: 0, h: 0, pinned: false };
  });
  // on a phone the gaps between lines of text are small, so the pieces drift a third as far and stay in them
  var vh = window.innerHeight, queued = false, damp = window.innerWidth < 720 ? 0.35 : 1;

  // where the piece sits in the document. A pinned (sticky) ancestor reports wherever it is stuck right now,
  // so for one of those the count restarts from the top of the track it is pinned inside.
  function place(it) {
    var el = it.el, y = 0;
    it.pinned = false;
    while (el) {
      if (el.parentElement && window.getComputedStyle(el).position === 'sticky') {
        it.pinned = true; y += el.parentElement.getBoundingClientRect().top + window.pageYOffset; break;
      }
      y += el.offsetTop; el = el.offsetParent;
    }
    it.top = y; it.h = it.el.offsetHeight;
  }
  function update() {
    queued = false;
    var sy = window.pageYOffset;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], c = it.top + it.h / 2 - sy - vh / 2;
      if (!it.pinned && Math.abs(c) > vh * 1.4 + it.h) continue;
      it.el.style.transform = 'translate3d(0,' + (-c * it.k * damp).toFixed(1) + 'px,0) rotate(' + (it.r * c / vh).toFixed(2) + 'deg)';
    }
  }
  function measure() {
    vh = window.innerHeight; damp = window.innerWidth < 720 ? 0.35 : 1;
    for (var i = 0; i < items.length; i++) place(items[i]);
    update();
  }
  function onScroll() { if (!queued) { queued = true; window.requestAnimationFrame(update); } }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  for (var j = 0; j < els.length; j++) els[j].addEventListener('load', measure);
  measure();
})();
