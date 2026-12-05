/* Landing: real stones turning under one light; move across them and they turn
   with your hand. Then the scroll walks you into a stone's shadow. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var portrait = window.innerHeight > window.innerWidth * 1.1 && window.innerWidth <= 900;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  var Light = window.Light || { ignite: function () {}, douse: function () {}, rescan: function () {} };

  /* where the stones sit in the shadow scene, for this screen's crop */
  var under = document.getElementById('under');
  var stage = under.querySelector('.under__stage');
  stage.setAttribute('data-stone', stage.getAttribute(portrait ? 'data-tall' : 'data-wide'));
  stage.setAttribute('data-aspect', portrait ? '0.5625' : '1.7778');
  Light.rescan();

  /* --- the stones ------------------------------------------------------ */
  var hero = document.getElementById('hero');
  var film = hero.querySelector('.hero__film');
  var TURN = [0.2, 6.6];                 // seconds of the clip in which the stones turn one way
  var FPS = 30;

  if (!reduced && !saveData) {
    var start = function () {
      film.preload = 'auto';
      film.src = window.innerWidth <= 760 ? 'video/stones-720.mp4' : 'video/stones-1080.mp4';
      film.addEventListener('playing', function () { hero.classList.add('is-playing'); }, { once: true });
      var p = film.play();
      if (p && p.catch) p.catch(function () { /* the still stays */ });
    };
    /* after first paint: the still is already there, the film follows */
    requestAnimationFrame(function () { requestAnimationFrame(function () { window.setTimeout(start, 250); }); });

    /* a hand moving across the stones turns them; let go and they carry on */
    if (fine) {
      var aim = -1, shown = -1, idle = 0, raf = 0;
      var step = function () {
        raf = 0;
        if (aim < 0 || film.readyState < 2) return;
        if (shown < 0) shown = film.currentTime;
        shown += (aim - shown) * 0.16;
        var want = Math.round(shown * FPS) / FPS + 0.001;
        if (!film.seeking && Math.abs(film.currentTime - want) > 0.5 / FPS) film.currentTime = want;
        if (Math.abs(aim - shown) > 0.004) raf = requestAnimationFrame(step);
      };
      hero.addEventListener('pointermove', function (e) {
        if (film.readyState < 2) return;
        var b = hero.getBoundingClientRect();
        var f = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
        aim = TURN[0] + f * (TURN[1] - TURN[0]);
        if (!film.paused) { film.pause(); shown = film.currentTime; }
        window.clearTimeout(idle);
        idle = window.setTimeout(function () { aim = -1; shown = -1; film.play().catch(function () {}); }, 1600);
        if (!raf) raf = requestAnimationFrame(step);
      }, { passive: true });
    }

    /* off screen, the film rests */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        if (!film.src) return;
        if (es[0].isIntersecting) { if (film.paused) film.play().catch(function () {}); }
        else film.pause();
      }).observe(hero);
    }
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
