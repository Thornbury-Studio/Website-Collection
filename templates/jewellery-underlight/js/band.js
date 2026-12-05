/* The Band: the same band under three lights, changed by the scroll. */
(function () {
  'use strict';
  var Light = window.Light || { ignite: function () {}, douse: function () {} };
  var section = document.getElementById('lights');
  if (!section) return;
  var shots = [].slice.call(section.querySelectorAll('.shot'));
  var imgs = shots.map(function (s) { return s.querySelector('img'); });
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced || !window.gsap || !window.ScrollTrigger) {
    section.classList.add('is-static');
    shots.forEach(function (s) { s.classList.add('is-on'); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { Light.ignite(e.target, 1); io.unobserve(e.target); } });
      }, { threshold: 0.3 });
      imgs.forEach(function (i) { io.observe(i); });
    } else { imgs.forEach(function (i) { Light.ignite(i, 1); }); }
    return;
  }

  section.classList.add('is-scrubbed');
  var current = -1;
  function show(k) {
    if (k === current) return;
    if (current >= 0) Light.douse(imgs[current], 500);
    shots.forEach(function (s, i) { s.classList.toggle('is-on', i === k); });
    Light.ignite(imgs[k], 1300);
    current = k;
  }

  /* each new light sweeps in across the frame, like a lamp being moved */
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onEnter: function () { if (current < 0) show(0); },
      onUpdate: function (self) {
        var p = self.progress;
        show(p < 0.31 ? 0 : p < 0.65 ? 1 : 2);
      }
    }
  });
  shots.slice(1).forEach(function (s, i) {
    var at = 0.2 + i * 0.34;
    tl.fromTo(s.querySelector('picture'), { '--a': '-30%' }, { '--a': '130%', duration: 0.22 }, at)
      .fromTo(s.querySelector('img'), { scale: 1.08 }, { scale: 1, duration: 0.34 }, at);
  });
  tl.set({}, {}, 1);

  /* light the first shot as soon as the frame is on screen */
  new IntersectionObserver(function (es, o) {
    es.forEach(function (e) { if (e.isIntersecting) { show(Math.max(0, current)); o.disconnect(); } });
  }, { threshold: 0.3 }).observe(imgs[0]);
})();
