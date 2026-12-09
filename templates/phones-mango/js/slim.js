/* MANGO SLIM: the turn (a scroll-scrubbed turntable held in a caliper, read on a millimetre
   rule) and the card check that makes the drawing beside it life size.
   Plain script, no libraries, no network beyond this folder's images. */
(function () {
  'use strict';

  var root = document.documentElement;
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function byId(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ===================================================================== turn */
  var N = 81, T0 = -30, STEP = 1.5, T1 = 90;      // frame k is the phone at T0 + STEP * k degrees
  var W_MM = 71.6, D_MM = 5.4, EDGE = 2.4, RULE_MM = 80, SQUARE = 20;   // frame 20 shows the back square to the camera
  var sec = byId('turn'), track = byId('turnTrack'), stage = byId('turnStage'), cv = byId('turnCanvas');
  var jawB = byId('jawB'), read = byId('turnRead'), elNum = byId('turnNum'), elTicks = byId('turnTicks');
  var lines = sec ? sec.querySelectorAll('.turn-lines span') : [];

  /* ticks hanging from a rule: long every 10 mm, medium every 5, short between (viewBox is 10 tall) */
  function tickPath(maxMm, minor) {
    var d = '';
    for (var m = 0; m <= maxMm; m += minor) d += 'M' + m + ',0V' + (m % 10 === 0 ? 10 : m % 5 === 0 ? 6.5 : 3.5);
    return d;
  }

  var turn = (function () {
    if (!sec || !track || !stage || !cv || !cv.getContext || !jawB || !read || !elNum) return null;
    var ctx = cv.getContext('2d');
    var conn = navigator.connection || {};
    var small = window.innerWidth < 720 || !!conn.saveData;
    var dir = small ? 'img/turn-s/' : 'img/turn/', FW = small ? 600 : 1000, FH = small ? 840 : 1400;
    var lowMem = small || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    var BUDGET = lowMem ? 110e6 : 280e6;          // decoded bytes we allow the scrub frames to hold
    var NOMINAL = (0.8 * FH / 152) / FW;          // one millimetre as a fraction of the frame width: 152 mm fill 80% of the height

    var frames = new Array(N), blobs = new Array(N), ext = new Array(N), nLoaded = 0;
    var scrubW = FW, scrubH = FH, started = false, running = false, raf = 0, last = 0;
    var th = T0, target = T0, prog = 0, key = '', lineOn = '', numOn = '', readOn = false;
    var cssW = 0, dpr = 1, mmpx = 0, x0 = 0, cxOn = null, gxOn = null, pOn = '', minorOn = 0;
    var sharp = { i: -1, bmp: null, want: -1 };
    var probe = document.createElement('canvas'); probe.width = 500; probe.height = 16;
    var pctx = probe.getContext('2d', { willReadFrequently: true });

    function name(i) { return dir + 't_' + (i < 10 ? '00' : i < 100 ? '0' : '') + i + '.webp'; }
    /* The width a caliper would read across the turned phone. The long edges are half-ellipses
       (2.4 mm deep, 5.4 tall) on a flat middle, so this is the true silhouette, not a box's:
       71.6 square on, 5.4 edge-on. */
    function facing(deg) {
      var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      return 2 * ((W_MM / 2 - EDGE) * Math.abs(c) + Math.sqrt(EDGE * EDGE * c * c + D_MM * D_MM / 4 * s * s));
    }
    function snap(v) { return Math.round(v * dpr) / dpr; }                    // whole device pixels, so hairlines stay hairlines

    function size() {
      var r = cv.getBoundingClientRect(); if (r.height < 2) return;
      dpr = window.devicePixelRatio || 1;
      var k = Math.min(dpr, 2, FH / r.height);
      var w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; key = ''; }
      if (!started) {                                 // scrub frames are decoded at the size they are drawn, inside the budget
        var bw = Math.min(FW, w), bh = Math.min(FH, h), s = Math.min(1, Math.sqrt(BUDGET / (bw * bh * 4 * N)));
        scrubW = Math.max(2, Math.round(bw * s)); scrubH = Math.max(2, Math.round(bh * s));
      }
      cssW = r.width;
      layout();
    }

    /* The rule is drawn at the turntable's own scale. That scale is taken from the frame that shows
       the back square on (71.6 mm between the jaws), so the rule agrees with the picture it sits under. */
    function layout() {
      if (!cssW) return;
      var sq = ext[SQUARE], frac = NOMINAL;
      if (sq) { var m = (sq[1] - sq[0]) / W_MM; if (m > NOMINAL * 0.88 && m < NOMINAL * 1.12) frac = m; }
      mmpx = frac * cssW;
      x0 = snap(stage.clientWidth / 2 - W_MM / 2 * mmpx);                     // the phone is centred when it is at its widest
      stage.style.setProperty('--mmpx', mmpx.toFixed(4) + 'px');
      stage.style.setProperty('--x0', x0 + 'px');
      var minor = mmpx >= 3.4 ? 1 : 2;
      if (minor !== minorOn && elTicks) { minorOn = minor; elTicks.setAttribute('d', tickPath(RULE_MM, minor)); }
      cxOn = gxOn = null; key = '';
    }

    /* where the body's two edges are in this frame, as fractions of the frame width.
       Rows 30% to 80% of the height miss the lens ring and the shadow, so this is the 5.4 mm body. */
    function measure(i, src) {
      try {
        var sw = src.width, sh = src.height;
        pctx.clearRect(0, 0, 500, 16);
        pctx.drawImage(src, 0, sh * 0.30, sw, sh * 0.50, 0, 0, 500, 16);
        var d = pctx.getImageData(0, 8, 500, 1).data, l = -1, r = -1, x, a, p;
        for (x = 0; x < 500; x++) { a = d[x * 4 + 3]; if (a > 127) { p = x ? d[(x - 1) * 4 + 3] : 0; l = x - (a - 127.5) / Math.max(a - p, 1); break; } }
        for (x = 499; x >= 0; x--) { a = d[x * 4 + 3]; if (a > 127) { p = x < 499 ? d[(x + 1) * 4 + 3] : 0; r = x + 1 + (a - 127.5) / Math.max(a - p, 1); break; } }
        if (l >= 0 && r > l) ext[i] = [l / 500, r / 500];
      } catch (e) { /* a tainted or unreadable frame just falls back to the formula */ }
    }
    function extOf(i) {
      if (ext[i]) return ext[i];
      var half = facing(T0 + STEP * i) / 2 * NOMINAL;
      return [0.5 - half, 0.5 + half];
    }

    function got(i, img, blob) {
      frames[i] = img; if (blob) blobs[i] = blob; nLoaded++; measure(i, img); key = '';
      if (i === SQUARE) layout();
      if (nLoaded === 1) sec.classList.add('is-live');
    }
    function loadImg(i, done) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { got(i, im, null); done(); }; im.onerror = done; im.src = name(i);
    }
    function load(i, done) {
      if (frames[i]) { done(); return; }
      if (!window.createImageBitmap || !window.fetch) { loadImg(i, done); return; }
      fetch(name(i)).then(function (r) { if (!r.ok) throw new Error('missing'); return r.blob(); }).then(function (b) {
        var opt = (scrubW < FW - 4) ? { resizeWidth: scrubW, resizeHeight: scrubH, resizeQuality: 'high' } : null;
        var p; try { p = opt ? createImageBitmap(b, opt) : createImageBitmap(b); } catch (e) { p = createImageBitmap(b); }
        return p.catch(function () { return createImageBitmap(b); }).then(function (bmp) { got(i, bmp, b); done(); });
      }).catch(function () { loadImg(i, done); });
    }
    function order() {
      // the frame under the scroll position first, then the one that sets the scale, then coarse to fine
      var first = clamp(Math.round((target - T0) / STEP), 0, N - 1), seen = {}, out = [];
      function push(i) { if (i >= 0 && i < N && !seen[i]) { seen[i] = 1; out.push(i); } }
      push(first); push(SQUARE); push(N - 1); push(0);
      for (var s = 16; s >= 1; s >>= 1) for (var i = 0; i < N; i += s) push(i);
      return out;
    }
    function startLoading() {
      var q = order(), live = 0, MAX = 5;
      (function next() {
        while (live < MAX && q.length) { live++; load(q.shift(), function () { live--; next(); }); }
      })();
    }
    function nearest(i) {
      if (frames[i]) return i;
      for (var d = 1; d < N; d++) { if (i - d >= 0 && frames[i - d]) return i - d; if (i + d < N && frames[i + d]) return i + d; }
      return -1;
    }

    /* at rest, swap the scrub frame for the full-resolution one so the still is as sharp as the file */
    function wantSharp(i) {
      if (sharp.i === i || sharp.want === i || !blobs[i] || !window.createImageBitmap) return;
      if (scrubH >= Math.min(cv.height, FH) - 8) return;
      sharp.want = i;
      createImageBitmap(blobs[i]).then(function (bmp) {
        if (sharp.want !== i) { if (bmp.close) bmp.close(); return; }
        if (sharp.bmp && sharp.bmp.close) sharp.bmp.close();
        sharp.bmp = bmp; sharp.i = i; sharp.want = -1; key = '';
      }).catch(function () { sharp.want = -1; });
    }

    function readScroll() {
      var r = track.getBoundingClientRect(), span = r.height - window.innerHeight;
      prog = span > 0 ? clamp(-r.top / span, 0, 1) : 0;
      var q = clamp(prog / 0.86, 0, 1), e = 1 - Math.pow(1 - q, 1.7);   // quick away from the back, slow into the edge, then it holds
      target = T0 + (T1 - T0) * e;
    }

    function paint() {
      var f = clamp((th - T0) / STEP, 0, N - 1), i0 = Math.floor(f), i1 = Math.min(i0 + 1, N - 1), t = f - i0;
      var rest = th === target, ir = Math.round(f);
      if (rest) wantSharp(ir);
      var useSharp = rest && sharp.i === ir && sharp.bmp;
      var a = frames[i0] ? i0 : -1, b = frames[i1] ? i1 : -1, single = -1;
      if (useSharp || a < 0 || b < 0 || t < 0.02 || t > 0.98 || a === b) single = nearest(ir);
      var k = [cv.width, useSharp ? 's' + ir : single >= 0 ? 'n' + single : a + ':' + b + ':' + t.toFixed(3)].join('|');
      if (k !== key) {
        key = k;
        var w = cv.width, h = cv.height;
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        if (useSharp) ctx.drawImage(sharp.bmp, 0, 0, w, h);
        else if (single >= 0) ctx.drawImage(frames[single], 0, 0, w, h);
        else if (a >= 0 && b >= 0) {                   // premultiplied blend of two neighbours: 1.5 degrees apart, so no ghosting
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 1 - t; ctx.drawImage(frames[a], 0, 0, w, h);
          ctx.globalAlpha = t; ctx.drawImage(frames[b], 0, 0, w, h);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        }
      }

      /* The caliper. The fixed jaw stands on the rule's zero; the other jaw, the red index and the
         number all sit at the width for this angle, so the three always agree. The picture is slid
         so the body in the frame that is actually on screen sits between the two jaws. */
      var wmm = facing(th);
      if (cssW) {
        var e;
        if (single >= 0) e = extOf(single);
        else if (a >= 0 && b >= 0) { var ea = extOf(a), eb = extOf(b); e = [lerp(ea[0], eb[0], t), lerp(ea[1], eb[1], t)]; }
        else e = extOf(ir);
        var gap = wmm * mmpx, gx = snap(x0 + gap), cx = snap(x0 + gap / 2 - (e[0] + e[1]) / 2 * cssW);
        if (cx !== cxOn) { cxOn = cx; cv.style.transform = 'translate3d(' + cx + 'px,0,0)'; }
        if (gx !== gxOn) { gxOn = gx; var tr = 'translate3d(' + gx + 'px,0,0)'; jawB.style.transform = tr; read.style.transform = tr; }
        var pp = clamp((wmm - D_MM) / (W_MM - D_MM), 0, 1).toFixed(3);          // narrow screens slide the readout across the index with this
        if (pp !== pOn) { pOn = pp; read.style.setProperty('--p', pp); }
      }

      var mm = wmm.toFixed(1);
      if (mm !== numOn) { numOn = mm; elNum.textContent = mm; }
      // the big number is the claim, so it is shown only once the phone is edge-on; on the way there the
      // jaws and the rule under them do the measuring, and a half-turned width is a number nobody asked for
      var edge = th >= 86.5, ln = edge ? 'edge' : 'go', shown = wmm < 5.65;
      if (shown !== readOn) { readOn = shown; sec.classList.toggle('is-read', shown); }
      if (ln !== lineOn) {
        lineOn = ln;
        for (var i = 0; i < lines.length; i++) lines[i].classList.toggle('is-on', lines[i].getAttribute('data-line') === ln);
        sec.classList.toggle('is-edge', edge);
      }
    }

    function tick(t) {
      raf = requestAnimationFrame(tick);
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016; last = t;
      readScroll();
      var d = target - th;
      if (Math.abs(d) < 0.03) th = target; else th += d * (1 - Math.exp(-dt * 9));
      paint();
    }
    function run(on) {
      if (on === running) return; running = on;
      if (on) { last = 0; raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf);
    }

    var io = null, rz = 0;
    function onResize() { clearTimeout(rz); rz = setTimeout(size, 120); }
    function start() {
      if (root.classList.contains('still')) return;
      size(); readScroll(); th = target;
      if (!started) { started = true; startLoading(); }
      if ('IntersectionObserver' in window) {
        if (!io) io = new IntersectionObserver(function (en) { run(en[0].isIntersecting && !root.classList.contains('still')); }, { rootMargin: '200px 0px' });
        io.observe(track);
      } else run(true);
      window.addEventListener('resize', onResize);
    }
    function stop() { run(false); if (io) io.disconnect(); window.removeEventListener('resize', onResize); }

    return { start: start, stop: stop, state: function () { return { th: th, target: target, prog: prog, loaded: nLoaded, scrub: [scrubW, scrubH], canvas: [cv.width, cv.height], sharp: sharp.i, dir: dir, measured: ext.filter(Boolean).length, mmpx: mmpx, x0: x0, jaw: gxOn, shift: cxOn }; } };
  })();

  function motionMode() {
    var still = !!(mqReduce && mqReduce.matches);
    root.classList.toggle('still', still);
    if (!turn) return;
    if (still) turn.stop(); else turn.start();
  }
  motionMode();
  if (mqReduce) { if (mqReduce.addEventListener) mqReduce.addEventListener('change', motionMode); else if (mqReduce.addListener) mqReduce.addListener(motionMode); }

  /* =============================================================== card check */
  /* The visitor drags the drawn card's edge until it matches a real card. A card is 85.60 mm wide,
     so that gives pixels per millimetre for this screen, and the drawing is sized from it. */
  var DEF = 3.78, MIN = 2.4, MAX = 8, KEY = 'mango.pxmm';
  var CARD_W = 85.6, CARD_H = 53.98;
  var secM = byId('measure'), cal = byId('cal'), bench = byId('calBench'), handle = byId('calHandle'), say = byId('calSay');
  var trueBox = byId('true'), crop = byId('trueCrop');

  if (secM && cal && bench && handle) {
    var pxmm = DEF, matched = false, sayT = 0, maxNow = MAX, cardMm = CARD_W;
    try { var saved = parseFloat(window.localStorage.getItem(KEY)); if (saved >= MIN && saved <= MAX) { pxmm = saved; matched = true; } } catch (e) { /* storage may be off */ }

    var fit = function () {
      var w = bench.clientWidth, upright = w < 565;   // too narrow for a card lying down at phone scales, so stand it up
      cal.classList.toggle('is-upright', upright);
      cardMm = upright ? CARD_H : CARD_W;
      maxNow = Math.max(MIN + 0.5, Math.min(MAX, Math.floor((w - 1) / cardMm * 100) / 100));
      handle.setAttribute('aria-valuemax', maxNow.toFixed(2));
    };
    var ends = function () {
      if (!crop || !trueBox) return;
      trueBox.classList.toggle('at-end', crop.scrollLeft + crop.clientWidth >= crop.scrollWidth - 2);
    };
    var speak = function () {
      if (say) say.textContent = matched ? 'Scale set: ' + clamp(pxmm, MIN, maxNow).toFixed(2) + ' pixels to the millimetre.' : 'Back to the starting size.';
    };
    var apply = function (announce) {
      var v = clamp(pxmm, MIN, maxNow);
      secM.style.setProperty('--pxmm', v.toFixed(3));
      handle.setAttribute('aria-valuenow', v.toFixed(2));
      handle.setAttribute('aria-valuetext', 'Outline ' + Math.round(cardMm * v) + ' pixels wide');
      if (crop && trueBox) { trueBox.classList.toggle('is-cropped', crop.scrollWidth > crop.clientWidth + 1); ends(); }
      clearTimeout(sayT);
      if (announce) sayT = setTimeout(speak, 500);
    };
    var store = function () { try { if (matched) window.localStorage.setItem(KEY, pxmm.toFixed(3)); else window.localStorage.removeItem(KEY); } catch (e) { /* fine */ } };
    var setTo = function (v, fine) { var q = fine ? 1000 : 100; pxmm = clamp(Math.round(v * q) / q, MIN, maxNow); matched = true; apply(true); };
    var nudge = function (d) { setTo(pxmm + d); store(); };

    /* the card's own right edge */
    var drag = null;
    handle.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = { id: e.pointerId, x: e.clientX, from: clamp(pxmm, MIN, maxNow) };
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
      cal.classList.add('is-drag');
    });
    handle.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      setTo(drag.from + (e.clientX - drag.x) / cardMm, true);
    });
    var drop = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; cal.classList.remove('is-drag'); store();
    };
    handle.addEventListener('pointerup', drop);
    handle.addEventListener('pointercancel', drop);
    handle.addEventListener('keydown', function (e) {
      var d = 0;
      switch (e.key) {
        case 'ArrowRight': case 'ArrowUp': d = 0.02; break;
        case 'ArrowLeft': case 'ArrowDown': d = -0.02; break;
        case 'PageUp': d = 0.2; break;
        case 'PageDown': d = -0.2; break;
        case 'Home': d = MIN - pxmm; break;
        case 'End': d = maxNow - pxmm; break;
        default: return;
      }
      e.preventDefault(); nudge(d);
    });

    /* minus and plus: one step a press, a steady run when held */
    var hold = function (btn, d) {
      if (!btn) return;
      var t1 = 0, t2 = 0, held = false;
      var stop = function () { clearTimeout(t1); clearInterval(t2); };
      btn.addEventListener('pointerdown', function (e) {
        if (e.button) return; held = false; stop();
        t1 = setTimeout(function () { held = true; t2 = setInterval(function () { setTo(pxmm + d); }, 45); }, 380);
      });
      ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (n) { btn.addEventListener(n, function () { stop(); if (held) store(); }); });
      btn.addEventListener('click', function () { if (held) { held = false; return; } nudge(d); });
    };
    hold(byId('calMinus'), -0.02); hold(byId('calPlus'), 0.02);

    var reset = byId('calReset');
    if (reset) reset.addEventListener('click', function () { pxmm = DEF; matched = false; store(); fit(); apply(false); speak(); });

    if (crop) crop.addEventListener('scroll', ends, { passive: true });
    var rz2 = 0;
    window.addEventListener('resize', function () { clearTimeout(rz2); rz2 = setTimeout(function () { fit(); apply(false); }, 120); });
    fit(); apply(false);
  }

  window.__slim = { turn: turn ? turn.state : null };
})();
