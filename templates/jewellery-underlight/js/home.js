/* Landing. First a real stone turning on a black mirror: the pointer (or a
   finger) turns it, and left alone it turns slowly on its own. Then the same
   kind of stone on white card, where the pointer is the lamp and the stone's
   shadow, its star and its rainbow swing round it. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  var askTilt = window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function';
  var canTilt = coarse && !reduced && window.DeviceOrientationEvent && !askTilt;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* --- the stone on the mirror --------------------------------------- */
  (function () {
    var hero = document.getElementById('hero');
    var film = hero.querySelector('.hero__turn');
    var hint = hero.querySelector('.hero__hint');
    var FPS = 25, DUR = 95 / FPS;         // 96 frames of one slow turn
    var INTRO = 3.2;                       // the first turn, in seconds
    var still = reduced;                   // nothing moves unless a hand moves it
    var ready = false, started = false, readyAt = 0;
    var hand = 0, shown = 0, lastHand = -1e9, moved = 0;
    var raf = 0, prev = 0, onScreen = true;
    var drag = null;

    if (coarse && hint) hint.innerHTML = 'Drag across the stone to turn&nbsp;it.';

    function snap(t) { return Math.round(clamp(t, 0, DUR) * FPS) / FPS + 0.001; }
    function source() {
      if (window.matchMedia('(orientation: portrait) and (max-width: 900px)').matches) return 'video/turn-tall-720.mp4';
      return window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 1600 ? 'video/turn-wide-1920.mp4' : 'video/turn-wide-1280.mp4';
    }

    /* the stone starts turning once the whole clip is in, so every turn the
       pointer asks for is already local (or after a few seconds regardless) */
    function whole(go) {
      var t0 = performance.now();
      (function check() {
        var b = film.buffered, d = film.duration;
        var all = b.length === 1 && b.start(0) <= 0.05 && b.end(0) >= d - 0.05;
        if (all || performance.now() - t0 > 5000) go(); else window.setTimeout(check, 120);
      })();
    }

    function load() {
      if (started) return;
      started = true;
      film.preload = 'auto';
      film.src = source();
      film.addEventListener('loadeddata', function () {
        whole(function () {
          film.currentTime = snap(shown);
          film.addEventListener('seeked', function first() {
            film.removeEventListener('seeked', first);
            ready = true;
            readyAt = performance.now();
            hero.classList.add('is-rolling');
            wake();
          });
        });
      }, { once: true });
      film.load();
    }
    film.addEventListener('error', function () { ready = false; hero.classList.remove('is-rolling'); });

    function touched(to, tilt) {
      moved += Math.abs(to - hand);
      hand = to;
      lastHand = performance.now();
      if (moved > DUR * 0.35 && !tilt) hero.classList.add('is-turned');
      if (!tilt) load();
      wake();
    }

    /* a mouse: where it is across the stone is how far the stone has turned */
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        var b = hero.getBoundingClientRect();
        touched(clamp((e.clientX - b.left - b.width * 0.1) / (b.width * 0.8), 0, 1) * DUR);
      } else if (drag && e.pointerId === drag.id) {
        /* a finger: the stone follows the drag, from where it was */
        touched(clamp(drag.from + (e.clientX - drag.x) / hero.clientWidth * DUR * 1.4, 0, DUR));
      }
    }, { passive: true });
    hero.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') drag = { id: e.pointerId, x: e.clientX, from: shown };
      load();
    }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      hero.addEventListener(ev, function () { drag = null; }, { passive: true });
    });
    /* phones that report tilt without asking: tip the phone, the stone turns */
    if (canTilt) {
      window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null || !onScreen || drag) return;
        touched(clamp(0.5 + e.gamma / 50, 0, 1) * DUR, true);
      }, { passive: true });
    }

    function frame(now) {
      raf = 0;
      var dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016;
      prev = now;
      var target = hand, rate = 7;
      if (!still) {
        var t = (now - readyAt) / 1000;
        var idle;
        if (t < INTRO) {
          /* the first turn: it comes round on its own, once */
          var u = t / INTRO;
          idle = DUR * 0.82 * u * u * (3 - 2 * u);
          rate = 12;
        } else {
          /* then it rocks slowly to and fro, as a hand turning it would */
          idle = DUR * (0.5 - 0.38 * Math.cos((t + 3.35) * Math.PI / 8));
        }
        var w = clamp((now - lastHand - 2600) / 2400, 0, 1);
        target = hand * (1 - w) + idle * w;
      }
      shown += (target - shown) * (1 - Math.exp(-dt * rate));
      if (ready && !film.seeking) {
        var want = snap(shown);
        if (Math.abs(film.currentTime - want) > 0.5 / FPS) film.currentTime = want;
      }
      var settled = Math.abs(target - shown) < 0.25 / FPS;
      if (ready && onScreen && !document.hidden && (!still || !settled)) raf = requestAnimationFrame(frame);
      else prev = 0;
    }
    function wake() { if (!raf && ready && onScreen) raf = requestAnimationFrame(frame); }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) wake(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    /* the film comes after the page; with reduced motion or saved data, only
       when a hand reaches for the stone */
    if (!still && !saveData) {
      window.addEventListener('load', function () {
        var go = function () { window.setTimeout(load, 200); };
        if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 1200 }); else go();
      });
    }
  })();

  /* --- the stone on the card: the pointer is the lamp ------------------ */
  (function () {
    var scene = document.getElementById('throw');
    var card = scene.querySelector('.relight');
    var hint = scene.querySelector('.throw__hint');
    var MAX = 18;                     // the light swings this far either way, in degrees
    var GLINT = 0.125;                // the bright layer is stored 8x, shown at 1/8
    var STONE = [0.3585, 0.1449];     // the stone's centre, as a share of the card box
    var s = { rot: reduced ? 0 : -14, len: reduced ? 1 : 1.08, aimRot: 0, aimLen: 1, glint: GLINT };
    var lastHand = -1e9, born = 0, raf = 0, prev = 0, onScreen = false;

    if (coarse && hint) hint.innerHTML = 'Drag across the card to move the&nbsp;lamp.';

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
        tRot = tRot * (1 - idle) + idle * (9 * Math.sin(t * 0.42) + 3 * Math.sin(t * 1.13 + 1.7));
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
    scene.addEventListener('touchstart', function (e) { if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    scene.addEventListener('touchmove', function (e) { if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    if (canTilt) {
      window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null || !onScreen) return;
        s.aimRot = clamp(-e.gamma / 28, -1, 1) * MAX;
        lastHand = performance.now();
        wake();
      }, { passive: true });
    }
    /* the lamp swings in the first time the card comes on screen */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        onScreen = es[0].isIntersecting;
        if (onScreen && !born) born = performance.now();
        if (onScreen) wake();
      }).observe(scene);
    } else { onScreen = true; born = performance.now(); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    paint();
    wake();
  })();
})();
