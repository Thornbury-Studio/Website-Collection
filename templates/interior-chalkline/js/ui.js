/* CHALKLINE — shared chrome. Loaded on every page: the mobile drawer,
   scroll reveals, the before/after pairs and the footer year. */

(function (root, doc) {
  'use strict';

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---- Mobile drawer ------------------------------------------------------ */

  function initDrawer() {
    var btn = $('#burger'), drawer = $('#drawer');
    if (!btn || !drawer) return;

    function set(open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      drawer.hidden = !open;
    }
    btn.addEventListener('click', function () {
      set(btn.getAttribute('aria-expanded') !== 'true');
    });

    var mq = root.matchMedia('(min-width: 64rem)');
    var onChange = function (e) { if (e.matches) set(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);

    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) { set(false); btn.focus(); }
    });
  }

  /* ---- Reveals ------------------------------------------------------------ */

  var revealItems = [], io = null, ahead = null;

  /* Why reveals used to look broken while scrolling: every photograph below
     the fold is loading="lazy", and the reveal faded its frame in the moment
     it crossed the viewport. On a real connection the browser only starts a
     lazy image near the viewport, so a quick scroll faded in an empty grey
     frame, and the before and after halves of a pair then arrived at
     different moments (half a photograph, then a pop). Two fixes:
       1. `ahead` starts each lazy image well before it is needed;
       2. a reveal holding photographs waits until they are decoded (or
          2.5 s, whichever is first) before it fades in, so it always fades
          in whole. */
  function warm(img) { if (img.loading === 'lazy') img.loading = 'eager'; }

  function ready(el) {
    var imgs = el.tagName === 'IMG' ? [el] : $$('img', el);
    if (!imgs.length || !root.Promise) return null;
    imgs.forEach(warm);
    var all = Promise.all(imgs.map(function (img) {
      if (img.complete && img.naturalWidth) return true;
      return img.decode ? img.decode().catch(function () {}) : true;
    }));
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 2500); })]);
  }

  function reveal(el) {
    if (el.classList.contains('in') || el.getAttribute('data-wait')) return;
    if (io) io.unobserve(el);
    var p = ready(el);
    if (!p) { show(el); return; }
    el.setAttribute('data-wait', '1');
    p.then(function () { el.removeAttribute('data-wait'); show(el); });
  }

  function show(el) {
    el.classList.add('in');
    var pair = el.classList.contains('pair') ? el : null;
    if (pair && pair._intro) pair._intro();
  }

  function revealAll() { revealItems.forEach(function (el) { el.classList.add('in'); }); }

  function sweep() {
    for (var i = 0; i < revealItems.length; i++) {
      var el = revealItems[i];
      if (el.classList.contains('in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < root.innerHeight * 0.92 && r.bottom > 0) reveal(el);
    }
  }

  function observe(el) {
    if (revealItems.indexOf(el) === -1) revealItems.push(el);
    if (io) io.observe(el); else el.classList.add('in');
  }

  function initReveals() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (!root.IntersectionObserver || root.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      revealItems = items; revealAll(); return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) reveal(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach(observe);

    /* start lazy photographs about a screen and a half before they arrive */
    ahead = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        warm(en.target);
        ahead.unobserve(en.target);
      });
    }, { rootMargin: '150% 0px 150% 0px' });
    $$('img[loading="lazy"]').forEach(function (img) { ahead.observe(img); });

    /* IntersectionObserver only runs as part of rendering; a throttled or
       never-composited tab can leave things observed but never notified.
       A reveal that never fires is content stuck at opacity zero, so this
       sweep runs off scroll input as well, and once at load. */
    root.addEventListener('scroll', sweep, { passive: true });
    root.addEventListener('resize', sweep);
    root.addEventListener('hashchange', function () { setTimeout(sweep, 60); });
    setTimeout(sweep, 400);
    setTimeout(revealAll, 6000);
  }

  /* Anything injected later that carries .reveal must be rescanned. */
  function rescanReveals(ctx) {
    $$('.reveal', ctx).forEach(function (el) {
      if (el.classList.contains('in')) return;
      if (!io) { el.classList.add('in'); return; }
      observe(el);
    });
    setTimeout(sweep, 50);
  }

  /* ---- Before / after pairs ---------------------------------------------- */

  function initPair(pair) {
    var frame = $('.pair__frame', pair), range = $('.pair__scrub', pair);
    if (!frame || !range) return;

    function set(pct) {
      pct = Math.max(0, Math.min(100, pct));
      frame.style.setProperty('--x', pct.toFixed(2) + '%');
      if (Math.round(+range.value) !== Math.round(pct)) range.value = Math.round(pct);
      range.setAttribute('aria-valuetext', Math.round(pct) + '% before, ' + Math.round(100 - pct) + '% after');
    }

    function fromEvent(e) {
      var r = frame.getBoundingClientRect();
      if (r.width < 1) return;
      set((e.clientX - r.left) / r.width * 100);
    }

    /* Pointer drives the wipe directly; the range stays for the keyboard. */
    var down = false;
    frame.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      down = true;
      frame.setPointerCapture(e.pointerId);
      fromEvent(e);
    });
    frame.addEventListener('pointermove', function (e) {
      if (down || e.pointerType === 'mouse') fromEvent(e);
    });
    var up = function (e) { down = false; try { frame.releasePointerCapture(e.pointerId); } catch (x) { /* already released */ } };
    frame.addEventListener('pointerup', up);
    frame.addEventListener('pointercancel', up);
    frame.addEventListener('pointerleave', function () { if (!down) set(+range.value); });
    frame.addEventListener('click', function (e) { e.preventDefault(); });

    range.addEventListener('input', function () { stop(); set(+range.value); });
    set(+range.value || 50);

    /* the first time a pair comes into view the line sweeps in from the
       right edge to the middle, so the "before" is seen being uncovered.
       Any touch, drag or key stops it where it is. */
    var raf = 0, used = false;
    function stop() { used = true; if (raf) { root.cancelAnimationFrame(raf); raf = 0; } }
    frame.addEventListener('pointerdown', stop);
    frame.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') stop(); });
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pair._intro = function () {
      if (used || reduce || pair.hidden) return;
      used = true;
      var t0 = 0, from = 96, to = +range.value || 50, dur = 1300;
      set(from);                       /* before it fades in, so it never jumps */
      raf = root.requestAnimationFrame(function tick(t) {
        if (!t0) t0 = t + 300;         /* let the fade-in get going first */
        if (t < t0) { raf = root.requestAnimationFrame(tick); return; }
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        set(from + (to - from) * e);
        raf = k < 1 ? root.requestAnimationFrame(tick) : 0;
      });
    };
  }

  function initPairs() { $$('.pair').forEach(initPair); }

  /* ---- Year --------------------------------------------------------------- */

  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  function start() { initDrawer(); initReveals(); initPairs(); initYear(); }

  root.CHALK_UI = { rescanReveals: rescanReveals, initPair: initPair };

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();

})(window, document);
