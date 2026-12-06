/* The Band: the same band under three lights, changed by the scroll. */
(function () {
  'use strict';
  var section = document.getElementById('lights');
  if (!section) return;
  var shots = [].slice.call(section.querySelectorAll('.shot'));
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced || !window.gsap || !window.ScrollTrigger) {
    section.classList.add('is-static');
    shots.forEach(function (s) { s.classList.add('is-on'); });
    return;
  }

  section.classList.add('is-scrubbed');
  var current = -1;
  function show(k) {
    if (k === current) return;
    shots.forEach(function (s, i) { s.classList.toggle('is-on', i === k); });
    current = k;
  }

  /* each new light sweeps in across the frame, like a lamp being moved;
     the caption changes once the sweep has crossed the whole frame */
  var SWEEP = 0.22, AT = [0.2, 0.54];
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onEnter: function () { if (current < 0) show(0); },
      onUpdate: function (self) {
        var p = self.progress;
        show(p < AT[0] + SWEEP ? 0 : p < AT[1] + SWEEP ? 1 : 2);
      }
    }
  });
  shots.slice(1).forEach(function (s, i) {
    tl.fromTo(s.querySelector('picture'), { '--a': '-8%' }, { '--a': '112%', duration: SWEEP }, AT[i])
      .fromTo(s.querySelector('img'), { scale: 1.06 }, { scale: 1, duration: SWEEP + 0.1 }, AT[i]);
  });
  tl.set({}, {}, 1);
  show(0);
})();
