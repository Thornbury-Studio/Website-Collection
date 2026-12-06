/* A viewing: the room is dark except where the lamp is, and you hold the lamp. */
(function () {
  'use strict';
  var hero = document.querySelector('.vh');
  if (!hero) return;
  var photo = hero.querySelector('.vh__photo');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ASPECT = 1200 / 1798, RING = [0.485, 0.528];

  /* where the ring sits on screen, with the photo cropped to cover the hero */
  function ring() {
    var b = hero.getBoundingClientRect(), w = b.width, h = b.height, iw, ih;
    if (w / h > ASPECT) { iw = w; ih = w / ASPECT; } else { ih = h; iw = h * ASPECT; }
    return { x: (w - iw) / 2 + RING[0] * iw, y: (h - ih) / 2 + RING[1] * ih };
  }

  var pos = ring(), aim = { x: pos.x, y: pos.y }, held = false, raf = 0, visible = true, t0 = performance.now();
  function paint() {
    hero.style.setProperty('--lx', pos.x.toFixed(1) + 'px');
    hero.style.setProperty('--ly', pos.y.toFixed(1) + 'px');
  }
  paint();
  hero.classList.add('is-lamp');

  if (reduced) {
    window.addEventListener('resize', function () { pos = ring(); paint(); });
    return;
  }

  function frame(now) {
    raf = 0;
    if (!held) {
      /* left alone, the lamp sways a little over the ring */
      var r = ring(), s = (now - t0) / 1000;
      aim.x = r.x + Math.sin(s * 0.45) * hero.clientWidth * 0.05;
      aim.y = r.y + Math.cos(s * 0.33) * hero.clientHeight * 0.04;
    }
    pos.x += (aim.x - pos.x) * 0.09;
    pos.y += (aim.y - pos.y) * 0.09;
    paint();
    /* the ring only throws fire while the pool of light is on it */
    if (window.Light && photo) {
      var rr = ring(), far = Math.hypot(pos.x - rr.x, pos.y - rr.y) / Math.min(hero.clientWidth, hero.clientHeight);
      if (far > 0.26) window.Light.douse(photo, 450); else if (far < 0.2) window.Light.ignite(photo, 900);
    }
    if (!held && window.Light && !window.Light.lamp.moved) {
      /* the stones' fire follows the swaying lamp, which hangs above and to the left of its pool */
      var b = hero.getBoundingClientRect();
      window.Light.lamp.tx = b.left + pos.x - b.width * 0.18;
      window.Light.lamp.ty = b.top + pos.y - b.height * 0.3;
    }
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  function point(x, y) {
    var b = hero.getBoundingClientRect();
    if (y < b.top || y > b.bottom) return;
    aim.x = x - b.left; aim.y = y - b.top; held = true;
    go();
  }
  hero.addEventListener('pointermove', function (e) { point(e.clientX, e.clientY); }, { passive: true });
  hero.addEventListener('touchmove', function (e) { if (e.touches[0]) point(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  hero.addEventListener('pointerleave', function () { held = false; go(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) go();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', go);
  if (photo && !photo.complete) photo.addEventListener('load', go, { once: true });
  go();
})();
