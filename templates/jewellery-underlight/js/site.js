/* Shared by every page: smooth scroll, quiet reveals, the year, phone tilt. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var site = window.site = { reduced: reduced, lenis: null };

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* Lenis drives the scroll; ScrollTrigger reads it every tick. */
  if (hasGsap && window.Lenis && !reduced) {
    var lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, anchors: true });
    site.lenis = window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* Text rises a little as it arrives. Nothing is hidden without script. */
  if (hasGsap && !reduced) {
    gsap.utils.toArray('.rise').forEach(function (el) {
      gsap.from(el, {
        opacity: 0, y: 18, duration: 1.1, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });
  }

  /* Phones: tilt moves the lamp. iOS asks first, so it waits for a tap. */
  var tilt = document.querySelector('.tilt');
  var touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && window.Light && 'DeviceOrientationEvent' in window && !reduced) {
    var DOE = window.DeviceOrientationEvent;
    if (typeof DOE.requestPermission === 'function') {
      if (tilt) {
        tilt.hidden = false;
        tilt.addEventListener('click', function () {
          DOE.requestPermission().then(function (state) {
            if (state === 'granted') { window.Light.tilt(); tilt.textContent = 'Tilt your phone'; tilt.disabled = true; }
            else { tilt.hidden = true; }
          }).catch(function () { tilt.hidden = true; });
        });
      }
    } else {
      window.Light.tilt();
    }
  }

  /* Quiet loops: the footage loads when it is near, plays while it is seen,
     and stays a still for reduced motion or when data is being saved. */
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var loops = document.querySelectorAll('[data-loop]');
  if (loops.length && !reduced && !saveData && 'IntersectionObserver' in window) {
    var small = window.innerWidth <= 760;
    var big = window.innerWidth * (window.devicePixelRatio || 1) > 1600;
    var near = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var v = e.target.querySelector('video');
        v.src = v.getAttribute(small && v.hasAttribute('data-src-small') ? 'data-src-small'
          : big && v.hasAttribute('data-src-large') ? 'data-src-large' : 'data-src');
        v.preload = 'auto';
        v.addEventListener('playing', function () { e.target.classList.add('is-playing'); }, { once: true });
        near.unobserve(e.target);
        seen.observe(e.target);
      });
    }, { rootMargin: '60% 0px' });
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target.querySelector('video');
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.15 });
    loops.forEach(function (l) { near.observe(l); });
  }

  root.classList.add('ready');
})();
