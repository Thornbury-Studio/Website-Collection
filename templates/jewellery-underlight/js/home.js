/* Landing: one stone on white card; the pointer is the lamp, and the stone's
   shadow, its star and its rainbow swing round it the way a lamp would swing
   them. Then the scroll turns two rings on a black mirror. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var portrait = window.innerHeight > window.innerWidth * 1.1 && window.innerWidth <= 900;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* --- the card ------------------------------------------------------- */
  var hero = document.getElementById('hero');
  var card = hero.querySelector('.relight');
  var hint = hero.querySelector('.hero__hint');
  var MAX = 30;                     // the light swings this far either way, in degrees
  var GLINT = 0.125;                // the bright layer is stored 8x, shown at 1/8
  var STONE = [0.3585, 0.1449];     // the stone's centre, as a share of the card box
  var s = { rot: reduced ? 0 : -24, len: reduced ? 1 : 1.12, aimRot: 0, aimLen: 1, glint: GLINT };
  var lastHand = -1e9, born = performance.now(), raf = 0, prev = 0, onScreen = true;

  if (coarse && hint) hint.innerHTML = 'Drag across the card. Your finger is the&nbsp;lamp.';

  function aim(x, y) {
    var b = card.getBoundingClientRect();
    var sx = b.left + b.width * STONE[0], sy = b.top + b.height * STONE[1];
    var w = window.innerWidth, h = window.innerHeight;
    /* a lamp to the right throws the light to the left, and the reverse */
    s.aimRot = clamp((x - sx) / (w * 0.4), -1, 1) * MAX;
    /* a lamp further off sits lower, and lower lamps throw longer light */
    s.aimLen = 0.9 + 0.28 * clamp(Math.hypot((x - sx) / w, (y - sy) / h) / 0.7, 0, 1);
    lastHand = performance.now();
    wake();
  }

  function paint() {
    card.style.setProperty('--rot', s.rot.toFixed(2) + 'deg');
    card.style.setProperty('--len', s.len.toFixed(3));
    card.style.setProperty('--glint', s.glint.toFixed(3));
  }

  function frame(now) {
    raf = 0;
    var dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016;
    prev = now;
    var tRot = s.aimRot, tLen = s.aimLen;
    if (!reduced) {
      /* left alone, the lamp drifts a little, as a hand-held lamp would */
      var idle = clamp((now - lastHand - 2600) / 2400, 0, 1);
      var t = now / 1000;
      tRot = tRot * (1 - idle) + idle * (16 * Math.sin(t * 0.42) + 5 * Math.sin(t * 1.13 + 1.7));
      tLen = tLen * (1 - idle) + idle * (1 + 0.06 * Math.sin(t * 0.31 + 0.6));
    }
    var rate = now - born < 2600 ? 1.5 : 4.2;     // the first swing is slow
    var k = 1 - Math.exp(-dt * rate);
    var before = s.rot;
    s.rot += (tRot - s.rot) * k;
    s.len += (tLen - s.len) * k;
    /* the star and the rainbow flare while the lamp is moving */
    var speed = Math.abs(s.rot - before) / Math.max(dt, 0.001);
    var want = GLINT * (1 + Math.min(0.9, speed / 30));
    s.glint += (want - s.glint) * (1 - Math.exp(-dt * 6));
    paint();
    var settled = Math.abs(tRot - s.rot) < 0.02 && Math.abs(tLen - s.len) < 0.0005 && Math.abs(want - s.glint) < 0.001;
    if (onScreen && !document.hidden && (!reduced || !settled)) raf = requestAnimationFrame(frame);
    else prev = 0;
  }
  function wake() { if (!raf && onScreen) raf = requestAnimationFrame(frame); }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') aim(e.clientX, e.clientY);
  }, { passive: true });
  hero.addEventListener('touchstart', function (e) { if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  hero.addEventListener('touchmove', function (e) { if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  /* phones that report tilt without asking: tip the phone, the lamp moves */
  if (coarse && !reduced && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', function (e) {
      if (e.gamma == null) return;
      s.aimRot = clamp(-e.gamma / 28, -1, 1) * MAX;
      lastHand = performance.now();
      wake();
    }, { passive: true });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) wake(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
  paint();
  wake();

  /* --- under it: the scroll turns the rings ---------------------------- */
  var under = document.getElementById('under');
  var film = under.querySelector('.under__film');
  var beats = under.querySelectorAll('.beat');

  if (reduced || !window.gsap || !window.ScrollTrigger) {
    under.classList.add('is-static');
    return;
  }

  var FPS = 30, DUR = 14.4;         // the clip's last 0.6 s is its loop seam, left out
  var ready = false, started = false, shown = 0, target = 0;
  function snap(t) { return Math.min(DUR, Math.round(t * FPS) / FPS + 0.001); }

  function load() {
    if (started) return;
    started = true;
    var src = window.innerWidth <= 760 ? 'video/stones-720.mp4' : 'video/stones-1080.mp4';
    var done = function (url) {
      film.preload = 'auto';
      film.src = url;
      film.addEventListener('loadeddata', function () {
        ready = true;
        film.currentTime = snap(shown);
        film.addEventListener('seeked', function first() {
          film.removeEventListener('seeked', first);
          under.classList.add('is-rolling');
        });
      }, { once: true });
      film.load();
    };
    if (!window.fetch || !window.URL) { done(src); return; }
    /* fetched whole, so every seek the scroll asks for is local */
    fetch(src).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.blob();
    }).then(function (b) { done(URL.createObjectURL(b)); })
      .catch(function () { /* the still carries the scene */ });
  }
  film.addEventListener('error', function () { ready = false; under.classList.remove('is-rolling'); });

  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, load, { once: true, passive: true });
  });
  window.addEventListener('scroll', load, { once: true, passive: true });
  window.addEventListener('load', function () {
    if (saveData) return;
    var later = function () { window.setTimeout(load, portrait ? 3000 : 1500); };
    if ('requestIdleCallback' in window) window.requestIdleCallback(later, { timeout: 2000 }); else later();
  });

  /* the scroll is the turntable; the copy hangs on it too */
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: under, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: function (self) { target = clamp((self.progress - 0.02) / 0.94, 0, 1) * DUR; }
    }
  });
  tl.to(beats[0], { opacity: 0, y: -28, duration: 0.08 }, 0.42)
    .fromTo(beats[1], { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.08 }, 0.5)
    .set({}, {}, 1);

  gsap.ticker.add(function () {
    var d = target - shown;
    shown = Math.abs(d) < 0.002 ? target : shown + d * 0.2;
    if (ready && !film.seeking) {
      var want = snap(shown);
      if (Math.abs(film.currentTime - want) > 0.5 / FPS) film.currentTime = want;
    }
  });
})();
