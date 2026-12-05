/* Landing: the stone falls onto the page, then the scroll walks you into its shadow. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var portrait = window.innerHeight > window.innerWidth * 1.1 && window.innerWidth <= 900;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  var Light = window.Light || { ignite: function () {}, douse: function () {}, rescan: function () {} };

  /* the cut for this screen, and where its stones are */
  var fall = document.getElementById('fall');
  var film = fall.querySelector('.fall__film');
  var under = document.getElementById('under');
  var stage = under.querySelector('.under__stage');
  [film, stage].forEach(function (el) {
    el.setAttribute('data-stone', el.getAttribute(portrait ? 'data-tall' : 'data-wide'));
    el.setAttribute('data-aspect', portrait ? '0.5625' : '1.7778');
  });
  Light.rescan();

  /* --- the fall ------------------------------------------------------- */
  var LAND = 1.3;                       // seconds into the clip: the stone meets the paper
  var lit = false;
  function light() { if (lit) return; lit = true; Light.ignite(film, 1500); }
  function still() { fall.classList.add('is-still'); light(); }

  if (reduced) {
    still();
  } else {
    var watchFrames = function () {
      if (film.currentTime >= LAND) { light(); return; }
      if ('requestVideoFrameCallback' in film) film.requestVideoFrameCallback(watchFrames);
      else requestAnimationFrame(watchFrames);
    };
    film.addEventListener('playing', watchFrames, { once: true });
    film.addEventListener('ended', light);
    film.addEventListener('error', still, { once: true });
    var go = function () {
      film.preload = 'auto';
      film.src = portrait ? 'video/fall-720.mp4' : 'video/fall-1920.mp4';
      var p = film.play();
      if (p && p.catch) p.catch(still);
    };
    /* after first paint: the page is white and readable before any video */
    requestAnimationFrame(function () { requestAnimationFrame(function () { window.setTimeout(go, 200); }); });
  }

  /* --- under the stone ------------------------------------------------ */
  var ufilm = under.querySelector('.under__film');
  var beats = under.querySelectorAll('.beat');
  var stillImg = under.querySelector('.under__still');
  var sources = under.querySelectorAll('picture source');
  function stillTo(name) {
    sources.forEach(function (s) { s.srcset = s.srcset.replace(/under(-end)?-(720|1920)/, name + '-$2'); });
    stillImg.src = stillImg.src.replace(/under(-end)?-(720|1920)/, name + '-$2');
  }

  if (reduced || !window.gsap || !window.ScrollTrigger) {
    under.classList.add('is-static');
    stillTo('under-end');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, o) {
        es.forEach(function (e) { if (e.isIntersecting) { Light.ignite(stage, 1); o.disconnect(); } });
      }, { threshold: 0.3 }).observe(stage);
    } else { Light.ignite(stage, 1); }
    return;
  }

  var FPS = 30, DUR = 6.3 - 1 / FPS;
  var ready = false, started = false, shown = 0, target = 0, endStill = false;
  function snap(t) { return Math.min(DUR, Math.round(t * FPS) / FPS + 0.001); }

  function load() {
    if (started) return;
    started = true;
    var src = portrait ? 'video/under-720.mp4' : 'video/under-1920.mp4';
    var done = function (url) {
      ufilm.preload = 'auto';
      ufilm.src = url;
      ufilm.addEventListener('loadeddata', function () {
        ready = true;
        ufilm.currentTime = snap(shown);
        ufilm.addEventListener('seeked', function first() {
          ufilm.removeEventListener('seeked', first);
          under.classList.add('is-rolling');
        });
      }, { once: true });
      ufilm.load();
    };
    if (!window.fetch || !window.URL) { done(src); return; }
    /* fetched whole, so every seek the scroll asks for is local */
    fetch(src).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.blob();
    }).then(function (b) { done(URL.createObjectURL(b)); })
      .catch(function () { /* the stills carry the scene */ });
  }
  ufilm.addEventListener('error', function () { ready = false; under.classList.remove('is-rolling'); });

  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, load, { once: true, passive: true });
  });
  window.addEventListener('scroll', load, { once: true, passive: true });
  window.addEventListener('load', function () {
    if (saveData) return;
    var later = function () { window.setTimeout(load, portrait ? 3000 : 1200); };
    if ('requestIdleCallback' in window) window.requestIdleCallback(later, { timeout: 2000 }); else later();
  });

  /* the scroll is the clock: the copy and the stones' light both hang on it */
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: under, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: function (self) { target = Math.min(1, Math.max(0, (self.progress - 0.02) / 0.76)) * DUR; }
    }
  });
  tl.to(beats[0], { opacity: 0, y: -28, duration: 0.08 }, 0.36)
    .fromTo(beats[1], { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.08 }, 0.46)
    .set({}, {}, 1);

  gsap.ticker.add(function () {
    var d = target - shown;
    shown = Math.abs(d) < 0.002 ? target : shown + d * 0.25;
    if (ready && !ufilm.seeking) {
      var want = snap(shown);
      if (Math.abs(ufilm.currentTime - want) > 0.5 / FPS) ufilm.currentTime = want;
    }
    if (!ready) {
      var late = shown > DUR * 0.5;
      if (late !== endStill) { endStill = late; stillTo(late ? 'under-end' : 'under'); }
    }
    /* once the stones settle, their light settles into the shadows */
    if (shown > DUR * 0.86) Light.ignite(stage, 1800);
    else if (shown < DUR * 0.7) Light.douse(stage, 600);
  });
})();
