/* The Band: the same band under three lights, changed by the scroll. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the opening photograph: the pointer is a lamp over the ledge, and the
     photograph falls off into shade away from it. Left alone, it drifts. */
  (function () {
    var hero = document.querySelector('.bh');
    var photo = hero && hero.querySelector('.bh__photo');
    if (!photo || reduced) return;
    var pos = { x: 0.62, y: 0.38 }, aim = { x: 0.62, y: 0.38 }, held = 0, raf = 0, seen = true, t0 = performance.now();
    function frame(now) {
      raf = 0;
      if (now - held > 2600) {
        var t = (now - t0) / 1000;
        aim.x = 0.6 + 0.16 * Math.sin(t * 0.31);
        aim.y = 0.4 + 0.1 * Math.cos(t * 0.23);
      }
      pos.x += (aim.x - pos.x) * 0.06;
      pos.y += (aim.y - pos.y) * 0.06;
      photo.style.setProperty('--lx', (pos.x * 100).toFixed(2) + '%');
      photo.style.setProperty('--ly', (pos.y * 100).toFixed(2) + '%');
      if (seen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf && seen) raf = requestAnimationFrame(frame); }
    hero.addEventListener('pointermove', function (e) {
      var b = photo.getBoundingClientRect();
      aim.x = Math.max(-0.2, Math.min(1.2, (e.clientX - b.left) / b.width));
      aim.y = Math.max(-0.2, Math.min(1.2, (e.clientY - b.top) / b.height));
      held = performance.now();
      go();
    }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; go(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', go);
    go();
  })();

  var section = document.getElementById('lights');
  if (!section) return;
  var shots = [].slice.call(section.querySelectorAll('.shot'));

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
     the caption changes once the sweep is half way across */
  var SWEEP = 0.22, AT = [0.2, 0.54];
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onEnter: function () { if (current < 0) show(0); },
      onUpdate: function (self) {
        var p = self.progress;
        show(p < AT[0] + SWEEP / 2 ? 0 : p < AT[1] + SWEEP / 2 ? 1 : 2);
      }
    }
  });
  shots.slice(1).forEach(function (s, i) {
    tl.fromTo(s.querySelector('picture'), { '--a': '-8%' }, { '--a': '112%', duration: SWEEP }, AT[i])
      .fromTo(s.querySelector('img'), { scale: 1.06 }, { scale: 1, duration: SWEEP + 0.1 }, AT[i]);
  });
  tl.set({}, {}, 1);
  show(0);

  /* nobody is left looking at half of one light and half of the next: when
     the scroll comes to rest inside a sweep, it eases on to the nearer light */
  var st = tl.scrollTrigger, rest = 0;
  function settle() {
    var p = st.progress;
    for (var i = 0; i < AT.length; i++) {
      var a = AT[i], b = AT[i] + SWEEP;
      if (p > a + 0.004 && p < b - 0.004) {
        var to = p - a < SWEEP / 2 ? a : b;
        var y = st.start + to * (st.end - st.start);
        if (window.site && window.site.lenis) window.site.lenis.scrollTo(y, { duration: 0.8 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
        return;
      }
    }
  }
  window.addEventListener('scroll', function () {
    clearTimeout(rest);
    if (st.isActive) rest = setTimeout(settle, 240);
  }, { passive: true });
})();
