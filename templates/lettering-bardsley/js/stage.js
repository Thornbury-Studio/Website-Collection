/* NELL BARDSLEY — "Try the pen", and the two typeface boards drawn by the
   same pen engine (Mullion on a red board, Ligger on a café window).

   The pen section is one sheet painted like an enamel sign board. The word
   is laid down in gold by a flat-edged nib, and the nib itself is drawn at
   the point of writing, so the visitor can see which way the edge is turned
   while the thick and thin strokes change.

   - On a wide screen the section pins and scroll moves the pen along the
     word. Scroll back and it un-writes.
   - Turning the slider, picking a typeface or typing a word takes over from
     scroll: the word writes itself once, on a timer, and stays written.
   - On small screens the word writes itself when it comes into view. */

(function (root, doc) {
  'use strict';

  if (!root.NIB) return;

  var BOARD_TOP = '#21483a', BOARD_BOT = '#163226', LINE = '#c9973a';

  function dpr() { return Math.min(root.devicePixelRatio || 1, 2); }

  function sizeTo(canvas, ctx) {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    var r = dpr();
    var bw = Math.round(w * r), bh = Math.round(h * r);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return true;
  }

  /* Gold leaf as a vertical gradient across the letter band. */
  function goldFill(ctx, y0, y1) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#fff0b5');
    g.addColorStop(.3, '#e3b551');
    g.addColorStop(.52, '#9a6a1c');
    g.addColorStop(.64, '#f1cd6e');
    g.addColorStop(1, '#a87a26');
    return g;
  }

  /* ---- typeface boards ---------------------------------------------------- */

  function initFaces() {
    var cards = Array.prototype.slice.call(doc.querySelectorAll('.face__c'));
    if (!cards.length) return;

    var built = cards.map(function (c) {
      return {
        el: c,
        ctx: c.getContext('2d'),
        lay: root.NIB.layout(c.getAttribute('data-word') || 'a', 0),
        angle: parseFloat(c.getAttribute('data-angle')) || 30,
        nib: parseFloat(c.getAttribute('data-nib')) || 72,
        round: c.getAttribute('data-round') === '1',
        color: c.getAttribute('data-color') || '#131211'
      };
    });

    function paint() {
      built.forEach(function (b) {
        if (!sizeTo(b.el, b.ctx)) return;
        var f = root.NIB.fit(b.lay, b.el.clientWidth, b.el.clientHeight, b.nib, 4, true);
        /* a soft painted shadow under the letters, then the letters */
        b.ctx.save();
        b.ctx.shadowColor = 'rgba(0,0,0,.45)';
        b.ctx.shadowOffsetX = 2; b.ctx.shadowOffsetY = 2; b.ctx.shadowBlur = 2;
        root.NIB.draw(b.ctx, b.lay, {
          angle: b.angle, nibW: b.nib, round: b.round, progress: 1,
          scale: f.scale, ox: f.ox, oy: f.oy, color: b.color
        });
        b.ctx.restore();
      });
    }

    paint();
    root.addEventListener('load', paint);
    if (root.ResizeObserver) {
      var ro = new ResizeObserver(paint);
      built.forEach(function (b) { ro.observe(b.el); });
    } else {
      root.addEventListener('resize', paint);
    }
  }

  /* ---- try the pen -------------------------------------------------------- */

  function initRig() {
    var rig = doc.getElementById('rig');
    var canvas = doc.getElementById('handCanvas');
    if (!rig || !canvas || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var top = doc.querySelector('.top');

    var wordIn  = doc.getElementById('handWord');
    var angleIn = doc.getElementById('handAngle');
    var outAngle = doc.getElementById('handAngleOut');
    var againB  = doc.getElementById('handAgain');
    var note    = doc.getElementById('handNote');
    var presets = Array.prototype.slice.call(doc.querySelectorAll('.presets__b button'));

    var state = {
      lay: root.NIB.layout('signwriter'),
      angle: 30,
      nib: 72,
      round: false,
      progress: 0,
      owned: false
    };

    var still = doc.documentElement.getAttribute('data-still') === '1';
    if (still) state.progress = 1;

    var pinQ = root.matchMedia('(min-width: 62rem) and (min-height: 40rem)');
    function pinned() { return pinQ.matches && !still; }

    /* Where the pen is right now, in glyph space, and which way it is going. */
    function penAt() {
      var lay = state.lay;
      var travelled = state.progress * lay.total;
      var last = null;
      for (var s = 0; s < lay.strokes.length; s++) {
        var st = lay.strokes[s];
        var want = travelled - st.at;
        if (want <= 0) break;
        var frac = Math.min(1, want / st.len);
        var end = st.cum[st.cum.length - 1] * frac;
        var pts = st.pts, cum = st.cum, i = 1;
        while (i < pts.length - 1 && cum[i] < end) i++;
        var a = pts[i - 1], b = pts[i];
        var t = Math.max(0, Math.min(1, (end - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1])));
        last = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      return last;
    }

    function drawBoard(w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, BOARD_TOP);
      g.addColorStop(1, BOARD_BOT);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.fillRect(0, 0, w, 3);
      var inset = Math.max(10, Math.min(w, h) * 0.05);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(inset + .5, inset + .5, w - inset * 2 - 1, h - inset * 2 - 1);
    }

    /* The nib: a short steel edge at the current angle, with the holder
       running up and to the right, as a right hand holds it. */
    function drawNib(f, p) {
      if (!p) return;
      var x = p[0] * f.scale + f.ox, y = -p[1] * f.scale + f.oy;
      var half = state.nib / 2 * f.scale;
      var a = state.angle * Math.PI / 180;
      var dx = Math.cos(a) * half, dy = -Math.sin(a) * half;
      ctx.save();
      ctx.lineCap = 'round';
      var len = Math.max(120, half * 9);
      var hx = x + len * 0.6, hy = y - len * 0.8;
      var fx = x + len * 0.12, fy = y - len * 0.16;
      ctx.shadowColor = 'rgba(0,0,0,.45)';
      ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 6; ctx.shadowBlur = 6;
      /* wooden holder */
      ctx.strokeStyle = '#d8b98c';
      ctx.lineWidth = Math.max(10, half * 0.9);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      /* metal ferrule and nib body */
      ctx.strokeStyle = '#b9bcbc';
      ctx.lineWidth = Math.max(7, half * 0.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      /* the flat writing edge, at the pen angle */
      ctx.strokeStyle = '#f2f4f4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
      ctx.strokeStyle = '#3d4142';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    function paint() {
      if (!sizeTo(canvas, ctx)) return;
      var w = canvas.clientWidth, h = canvas.clientHeight;
      drawBoard(w, h);
      var pad = Math.max(24, Math.min(w, h) * 0.12);
      var f = root.NIB.fit(state.lay, w, h, state.nib, pad);
      var M = root.NIB.metrics;
      var y0 = -M.asc * f.scale + f.oy, y1 = -M.base * f.scale + f.oy;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)';
      ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3; ctx.shadowBlur = 3;
      root.NIB.draw(ctx, state.lay, {
        angle: state.angle, nibW: state.nib, round: state.round,
        progress: state.progress,
        scale: f.scale, ox: f.ox, oy: f.oy,
        color: goldFill(ctx, y0, y1)
      });
      ctx.restore();

      if (!state.round) drawNib(f, penAt());
    }

    var queued = false, backstop = 0;
    function request() {
      if (queued) return;
      queued = true;
      function run() {
        if (!queued) return;
        queued = false;
        clearTimeout(backstop);
        paint();
      }
      requestAnimationFrame(run);
      backstop = setTimeout(run, 140);
    }

    function describe() {
      if (!outAngle) return;
      var a = state.angle;
      if (state.round) outAngle.textContent = 'A round pen: every stroke is the same thickness.';
      else if (a < 15) outAngle.textContent = 'Held nearly flat: upright strokes come out thick, cross-strokes almost vanish.';
      else if (a <= 60) outAngle.textContent = 'Held at a natural slant: thick and thin strokes, like handwriting.';
      else outAngle.textContent = 'Held nearly upright: cross-strokes go heavy and upright strokes go thin, like an old shop sign.';
    }

    /* -- scroll moves the pen (wide screens only) -- */
    function fromScroll() {
      if (state.owned || !pinned()) return;
      var rect = rig.getBoundingClientRect();
      var stick = top ? top.offsetHeight : 0;
      var pin = rig.firstElementChild;
      var travel = rect.height - (pin ? pin.getBoundingClientRect().height : 0);
      if (travel <= 0) { state.progress = 1; return; }
      /* finish the word two thirds of the way through, so it sits complete
         for a while before the section scrolls away */
      var p = (stick - rect.top) / (travel * 0.66);
      state.progress = Math.max(0, Math.min(1, p));
    }
    function onScroll() { fromScroll(); request(); }

    /* -- writing on a timer -- */
    var writing = 0, writeGuard = 0;
    function writeOut(ms) {
      if (still) { state.progress = 1; request(); return; }
      var dur = ms || 1100;
      var t0 = performance.now();
      var id = ++writing;
      clearTimeout(writeGuard);
      writeGuard = setTimeout(function () {
        if (id !== writing || state.progress >= 1) return;
        state.progress = 1;
        paint();
      }, dur + 500);
      (function step(now) {
        if (id !== writing) return;
        var p = Math.min(1, (now - t0) / dur);
        state.progress = 1 - Math.pow(1 - p, 3);
        paint();
        if (p < 1) requestAnimationFrame(step);
        else clearTimeout(writeGuard);
      })(t0);
    }

    function take() { state.owned = true; }

    /* Changing the pen re-writes the word so the change is seen at once and
       in full, not only on the part that has been written so far. */
    function rewrite() {
      take();
      if (state.progress < 1) { state.progress = 1; }
      request();
    }

    if (wordIn) {
      wordIn.addEventListener('input', function () {
        var lay = root.NIB.layout(wordIn.value.toLowerCase());
        if (!lay.strokes.length) {
          if (note) { note.textContent = 'Type a word in small letters.'; note.setAttribute('data-warn', '1'); }
          return;
        }
        if (note) { note.textContent = 'Small letters only, up to 14.'; note.removeAttribute('data-warn'); }
        state.lay = lay;
        take();
        writeOut(900);
      });
    }

    function markPreset(btn) {
      presets.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    presets.forEach(function (b) {
      b.setAttribute('aria-pressed', b.classList.contains('is-on') ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.angle = parseFloat(b.getAttribute('data-angle')) || 30;
        state.nib = parseFloat(b.getAttribute('data-nib')) || 72;
        state.round = b.getAttribute('data-round') === '1';
        if (angleIn) angleIn.value = String(state.angle);
        markPreset(b);
        describe();
        take();
        writeOut(900);
      });
    });

    if (angleIn) {
      angleIn.addEventListener('input', function () {
        state.angle = parseInt(angleIn.value, 10) || 0;
        state.round = false;
        markPreset(null);
        describe();
        rewrite();
      });
    }

    if (againB) againB.addEventListener('click', function () { take(); writeOut(1300); });

    root.addEventListener('scroll', onScroll, { passive: true });
    root.addEventListener('resize', function () { fromScroll(); request(); });
    if (root.ResizeObserver) new ResizeObserver(request).observe(canvas);

    if (!pinned()) {
      if (root.IntersectionObserver) {
        var io = new IntersectionObserver(function (en) {
          if (en[0] && en[0].isIntersecting) { io.disconnect(); writeOut(1400); }
        }, { threshold: 0.3 });
        io.observe(canvas);
      } else {
        writeOut(1200);
      }
    }

    pinQ.addEventListener
      ? pinQ.addEventListener('change', function () { fromScroll(); request(); })
      : pinQ.addListener(function () { fromScroll(); request(); });

    describe();
    fromScroll();
    paint();
    root.addEventListener('load', function () { fromScroll(); paint(); });
  }

  function start() { initFaces(); initRig(); }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();

})(window, document);
