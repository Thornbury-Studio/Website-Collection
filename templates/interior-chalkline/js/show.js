/* CHALKLINE — home page motion.

   1. The hero: one photograph at a time. Each room opens as we found it and
      a chalk line wipes it to the room as we left it (the wipe itself is CSS,
      see .show in style.css; the first one runs even without this file).
      This loads the next room, waits until it is decoded, then swaps.
   2. The strip of finished rooms: two rows that drift apart as you scroll.
   3. The site photograph beside the schedule: a slow vertical drift. */

(function (root, doc) {
  'use strict';

  var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. Hero sequence -------------------------------------------------- */

  function initShow() {
    var show = doc.getElementById('heroShow');
    if (!show || reduce) return;
    var slides = Array.prototype.slice.call(show.querySelectorAll('.show__slide'));
    var dots = Array.prototype.slice.call(show.querySelectorAll('.show__dots i'));
    if (slides.length < 2) return;

    var HOLD = 7000, cur = 0, timer = null, inView = true;

    function img(base, cls) {
      var el = doc.createElement('img');
      el.className = cls;
      el.decoding = 'async';
      el.width = 1600; el.height = 893;
      el.sizes = '100vw';
      el.srcset = base + '-800.webp 800w, ' + base + '-1600.webp 1600w';
      el.src = base + '-1600.webp';
      el.alt = '';
      if (cls === 'show__before') el.setAttribute('aria-hidden', 'true');
      return el;
    }

    /* build a slide's two photographs on first use and resolve once decoded */
    function prepare(slide) {
      if (!slide._ready) {
        var a = slide.getAttribute('data-after'), b = slide.getAttribute('data-before');
        if (a && b && !slide.querySelector('img')) {
          slide.appendChild(img(a, 'show__after'));
          slide.appendChild(img(b, 'show__before'));
        }
        var imgs = Array.prototype.slice.call(slide.querySelectorAll('img'));
        slide._ready = Promise.all(imgs.map(function (i) {
          return i.decode ? i.decode().catch(function () {}) : true;
        }));
      }
      return slide._ready;
    }

    function go(n) {
      var next = slides[n], prev = slides[cur];
      prepare(next).then(function () {
        next.classList.remove('is-wipe');
        void next.offsetWidth;                 /* restart the wipe */
        next.classList.add('is-on', 'is-wipe');
        next.removeAttribute('tabindex');
        prev.setAttribute('tabindex', '-1');
        prev.classList.remove('is-on');
        prev.classList.add('is-off');
        setTimeout(function () { prev.classList.remove('is-off', 'is-wipe'); }, 1200);
        dots.forEach(function (d, i) { d.classList.toggle('is-on', i === n); });
        cur = n;
        prepare(slides[(n + 1) % slides.length]);   /* fetch the one after */
        schedule();
      });
    }

    function schedule() {
      clearTimeout(timer);
      if (!inView || doc.hidden) return;
      timer = setTimeout(function () { go((cur + 1) % slides.length); }, HOLD);
    }

    slides[0].classList.add('is-wipe');
    /* only the room on screen is in the tab order */
    slides.slice(1).forEach(function (s) { s.setAttribute('tabindex', '-1'); });
    /* start fetching the second room only once the first is on screen */
    prepare(slides[0]).then(function () { prepare(slides[1]); });

    if (root.IntersectionObserver) {
      new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView) schedule(); else clearTimeout(timer);
      }, { threshold: 0.2 }).observe(show);
    }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) clearTimeout(timer); else schedule(); });
    schedule();
  }

  /* ---- 2 & 3. Scroll drift ----------------------------------------------- */

  function initDrift() {
    if (reduce) return;
    var strip = doc.getElementById('strip');
    var rows = strip ? Array.prototype.slice.call(strip.querySelectorAll('[data-drift]')) : [];
    var pics = Array.prototype.slice.call(doc.querySelectorAll('[data-drift-y]'));
    if (!rows.length && !pics.length) return;

    var ticking = false;

    function progress(el) {
      var r = el.getBoundingClientRect(), h = root.innerHeight;
      if (r.bottom < -100 || r.top > h + 100) return null;
      return (h - r.top) / (h + r.height);   /* 0 entering below, 1 leaving above */
    }

    function update() {
      ticking = false;
      if (strip) {
        var p = progress(strip);
        if (p !== null) {
          rows.forEach(function (row) {
            var d = +row.getAttribute('data-drift');
            var room = Math.max(0, row.scrollWidth - strip.clientWidth);
            /* row -1 travels right to left, row 1 left to right */
            var x = d < 0 ? -room * p : -room * (1 - p);
            row.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
          });
        }
      }
      pics.forEach(function (img) {
        var p = progress(img.parentNode);
        if (p === null) return;
        img.style.transform = 'translate3d(0,' + ((0.5 - p) * 12).toFixed(2) + '%,0) scale(1.14)';
      });
    }

    function onScroll() { if (!ticking) { ticking = true; root.requestAnimationFrame(update); } }
    root.addEventListener('scroll', onScroll, { passive: true });
    root.addEventListener('resize', onScroll);
    update();
  }

  function start() { initShow(); initDrift(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();

})(window, document);
