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

  root.classList.add('ready');
})();
