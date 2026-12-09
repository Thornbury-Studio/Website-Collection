/* MANGO — the landing page below the hero: three live doors and the share card.
   Nothing here is driven by scroll position. The doors move on time or on the pointer. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ------------------------------------------------------------- doors */
  var doors = [].slice.call(document.querySelectorAll('.door'));
  var live = [];
  function watch(el, enter) {
    var st = { el: el, on: false, k: 0.5, target: null, hover: false, started: false };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        st.on = en[0].isIntersecting;
        if (st.on && !st.started) { st.started = true; enter(st); }
        kick();
      }, { rootMargin: '300px 0px' }).observe(el);
    } else { st.on = true; st.started = true; enter(st); }
    if (fine) {
      el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); st.hover = true; st.target = clamp((e.clientX - r.left) / r.width, 0, 1); kick(); });
      el.addEventListener('pointerleave', function () { st.hover = false; st.target = null; });
    }
    live.push(st); return st;
  }

  // Slim: the turntable, small. Frames arrive in the background; the nearest loaded one is drawn.
  var FR = 81, frames = new Array(FR), slim = null, slimCtx = null, slimShown = -1;
  function loadFrames() {
    var order = [62]; for (var i = 0; i < FR; i += 4) order.push(i); for (i = 0; i < FR; i++) order.push(i);
    var seen = {}, q = order.filter(function (n) { if (seen[n]) return false; seen[n] = 1; return true; }), active = 0;
    (function next() {
      while (active < 4 && q.length) (function (n) {
        active++; var im = new Image(); im.decoding = 'async';
        im.onload = function () { frames[n] = im; active--; slimShown = -1; kick(); next(); };
        im.onerror = function () { active--; next(); };
        im.src = 'img/turn-s/t_' + ('00' + n).slice(-3) + '.webp';
      })(q.shift());
    })();
  }
  function drawSlim(k) {
    if (!slimCtx) return;
    var want = Math.round(clamp(k, 0, 1) * (FR - 1)), best = -1;
    for (var d = 0; d < FR; d++) { if (frames[want - d]) { best = want - d; break; } if (frames[want + d]) { best = want + d; break; } }
    if (best < 0 || best === slimShown) return;
    slimShown = best; slimCtx.clearRect(0, 0, 600, 840); slimCtx.drawImage(frames[best], 0, 0, 600, 840);
  }
  doors.forEach(function (el) {
    var kind = el.getAttribute('data-door');
    if (kind === 'slim') {
      var cv = el.querySelector('canvas'); slimCtx = cv && cv.getContext('2d');
      slim = watch(el, loadFrames); slim.k = 62 / 80; slim.paint = drawSlim; slim.lo = 0.42; slim.hi = 1; slim.period = 7;
    } else if (kind === 'ripen') {
      var over = el.querySelector('.over');
      var st = watch(el, function () {}); st.k = 0.55; st.lo = 0.08; st.hi = 0.95; st.period = 6;
      st.paint = function (k) { if (over) over.style.setProperty('--k', k.toFixed(3)); };
    }
  });

  var raf = 0, t0 = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick(t) {
    raf = 0; if (!t0) t0 = t; var any = false, s = (t - t0) / 1000;
    for (var i = 0; i < live.length; i++) {
      var st = live[i]; if (!st.on || !st.paint) continue;
      var goal = st.k;
      if (st.hover && st.target != null) goal = st.lo + (st.hi - st.lo) * st.target;
      else if (!reduce) goal = st.lo + (st.hi - st.lo) * (0.5 - 0.5 * Math.cos(s * 6.2832 / st.period + i));
      st.k += (goal - st.k) * (st.hover ? 0.2 : 0.08);
      st.paint(st.k); if (!reduce || st.hover) any = true;
    }
    if (any && !document.hidden) kick();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  kick();

  /* -------------------------------------------------------- share card */
  var card = document.getElementById('shareCard'), ctx = card && card.getContext('2d');
  var sec = document.getElementById('share'), line = document.getElementById('shareLine'), note = document.getElementById('shareNote');
  var btnShare = document.getElementById('shareBtn'), btnCopy = document.getElementById('copyBtn'), btnSave = document.getElementById('saveBtn');
  var MARK = new Path2D('M42.35,6.56c13.80,-2.95 25.63,5.91 31.55,19.72c3.94,8.87 5.91,18.73 7.88,26.62c1.18,4.93 2.95,7.88 4.93,10.84c2.46,3.94 1.97,7.88 0,11.83c-1.47,2.95 -1.97,4.93 -3.94,7.88c-5.42,7.88 -15.77,11.33 -27.60,10.35c-17.74,-1.47 -35.49,-13.31 -42.89,-32.04c-0.23,-0.61 -0.45,-1.23 -0.66,-1.86c5.87,-0.53 10.79,-5.10 11.54,-11.20l0.72,-5.87c0.86,-7.02 -4.13,-13.42 -11.16,-14.28l-0.51,-0.06c0.94,-2.49 2.12,-4.88 3.52,-7.13c5.91,-9.36 15.77,-13.31 26.62,-14.79z');
  var FAM = '"Mona Sans", ui-sans-serif, system-ui, sans-serif';
  var found = null, best = null, saveUrl = null, cardBlob = null;
  try { best = parseInt(localStorage.getItem('mango.best'), 10) || null; } catch (err) { /* private mode */ }

  function cutsWord(n) { return n + (n === 1 ? ' cut' : ' cuts'); }
  function text(c, str, x, y, font, fill, spacing) {
    c.font = font; c.fillStyle = fill;
    if (spacing && 'letterSpacing' in c) c.letterSpacing = spacing;
    c.fillText(str, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
  }
  function phoneBox(still) {
    var n = 96, m = Math.max(8, Math.round(n * still.height / still.width)), t = document.createElement('canvas'); t.width = n; t.height = m;
    var x0 = n, y0 = m, x1 = -1, y1 = -1;
    try {
      var tc = t.getContext('2d', { willReadFrequently: true }); tc.drawImage(still, 0, 0, n, m);
      var d = tc.getImageData(0, 0, n, m).data;
      for (var y = 0; y < m; y++) for (var x = 0; x < n; x++) {
        var i = (y * n + x) * 4, mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        if (mx - mn > 46 || mx < 120) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    } catch (err) { x1 = -1; }
    if (x1 < 0) return { x: 0.3, y: 0.2, w: 0.4, h: 0.55 };
    return { x: x0 / n, y: y0 / m, w: (x1 - x0 + 1) / n, h: (y1 - y0 + 1) / m };
  }
  function paintCard(still) {
    if (!ctx) return;
    var W = 1080, H = 1350, c = ctx;
    c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H);
    if (still) {
      // find the phone in the frame (the only saturated thing in it), then crop so it fills the card the same on any screen
      var sw = still.width, sh = still.height, box = phoneBox(still);
      var sc = (H * 0.6) / Math.max(box.h * sh, 1);
      var dw = sw * sc, dh = sh * sc;
      var dx = W * 0.5 - (box.x + box.w / 2) * dw, dy = H * 0.375 - (box.y + box.h / 2) * dh;
      c.drawImage(still, dx, dy, dw, dh);
      // where the frame ends inside the card it runs out into the paper, so the card never shows the frame's edge
      var F = 120, P0 = 'rgba(244,241,234,0)', P1 = '#f4f1ea';
      var feather = function (x0, y0, x1, y1, rx, ry, rw, rh) { var fg = c.createLinearGradient(x0, y0, x1, y1); fg.addColorStop(0, P1); fg.addColorStop(1, P0); c.fillStyle = fg; c.fillRect(rx, ry, rw, rh); };
      if (dx > 0) feather(dx, 0, dx + F, 0, dx - 1, 0, F + 1, H);
      if (dx + dw < W) feather(dx + dw, 0, dx + dw - F, 0, dx + dw - F, 0, F + 1, H);
      if (dy > 0) feather(0, dy, 0, dy + F, 0, dy - 1, W, F + 1);
      if (dy + dh < H) feather(0, dy + dh, 0, dy + dh - F, 0, dy + dh - F, W, F + 1);
      // the words sit on clear paper, which starts under the phone's foot and never over it
      var pb = Math.max(H * 0.6, Math.min(dy + (box.y + box.h) * dh + 14, H * 0.74));
      var g = c.createLinearGradient(0, pb, 0, H); g.addColorStop(0, P0); g.addColorStop(0.45, 'rgba(244,241,234,0.94)'); g.addColorStop(1, P1);
      c.fillStyle = g; c.fillRect(0, pb, W, H - pb);
    } else {
      var lg = c.createLinearGradient(330, 800, 750, 300); lg.addColorStop(0, '#8fae3a'); lg.addColorStop(0.42, '#f5b11e'); lg.addColorStop(1, '#e4532b');
      c.save(); c.translate(540 - 260, 500 - 260); c.scale(5.2, 5.2); c.fillStyle = lg; c.fill(MARK); c.restore();
    }
    c.save(); c.translate(72, 70); c.scale(0.58, 0.58); c.fillStyle = '#1a1712'; c.fill(MARK); c.restore();
    text(c, 'Mango', 142, 113, '640 40px ' + FAM, '#1a1712', '-0.4px');
    c.textBaseline = 'alphabetic';
    if (found) {
      text(c, 'Found in ' + cutsWord(found) + '.', 72, 1116, '560 92px ' + FAM, '#1a1712', '-3.4px');
      text(c, 'No stone. Just a phone, 5.4 mm thick.', 72, 1182, '420 38px ' + FAM, '#5a5348', '-0.4px');
    } else {
      text(c, 'There is a phone', 72, 1060, '560 92px ' + FAM, '#1a1712', '-3.4px');
      text(c, 'in this mango.', 72, 1152, '560 92px ' + FAM, '#1a1712', '-3.4px');
    }
    text(c, 'Mango is a fictional concept.', 72, 1278, '420 28px ' + FAM, '#5a5348', '0px');
    card.setAttribute('aria-label', found ? 'A card to share: the phone, out of its mango, and the line, found in ' + cutsWord(found) + '.' : 'A card to share: the Mango mark and the line, there is a phone in this mango.');
    if (btnSave && card.toBlob) card.toBlob(function (b) {
      if (!b) return; cardBlob = b; if (saveUrl) URL.revokeObjectURL(saveUrl);
      saveUrl = URL.createObjectURL(b); btnSave.href = saveUrl; btnSave.hidden = false;
    }, 'image/jpeg', 0.9);
  }
  function words() {
    if (!line) return;
    if (found) {
      line.textContent = 'You found it in ' + cutsWord(found) + '. Hand someone this page and say nothing; see how many they need.';
      if (best && note) note.innerHTML = '<span class="share-best">Your best: ' + cutsWord(best) + '.</span>';
    }
  }
  if (ctx) {
    paintCard(null);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!found) paintCard(null); });
  }
  var snapTimer = 0;
  document.addEventListener('mango:found', function (e) {
    var n = e.detail && e.detail.cuts; if (!n) return;
    clearTimeout(snapTimer);
    // wait for the phone to finish turning, then keep that frame
    snapTimer = setTimeout(function () {
      if (!window.__mango || !window.__mango.snap) return;
      window.__mango.snap(function (stage) {
        found = n; if (!best || n < best) { best = n; try { localStorage.setItem('mango.best', String(n)); } catch (err) { /* private mode */ } }
        var keep = document.createElement('canvas'); keep.width = stage.width; keep.height = stage.height; keep.getContext('2d').drawImage(stage, 0, 0);
        paintCard(keep); words(); if (sec) sec.classList.add('is-ready');
      });
    }, reduce ? 1300 : 2900);
  });
  document.addEventListener('mango:reset', function () { clearTimeout(snapTimer); });

  function pageUrl() { return location.origin + location.pathname; }
  function shareText() { return found ? 'There is a phone in this mango. I found it in ' + cutsWord(found) + '.' : 'There is a phone in this mango.'; }
  function tell(msg) { if (note) note.textContent = msg; }
  function copy() {
    var url = pageUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { tell('Link copied. Paste it to whoever is nearest.'); }, function () { tell('Copy this: ' + url); });
    else tell('Copy this: ' + url);
  }
  if (btnCopy) btnCopy.addEventListener('click', copy);
  if (btnShare) btnShare.addEventListener('click', function () {
    var data = { title: 'Mango', text: shareText(), url: pageUrl() };
    if (!navigator.share) { copy(); return; }
    // the picture was encoded when the card was painted, so this stays inside the click
    if (cardBlob && window.File && navigator.canShare) {
      try { var f = new File([cardBlob], 'mango.jpg', { type: 'image/jpeg' }); if (navigator.canShare({ files: [f] })) data.files = [f]; } catch (err) { /* share the link alone */ }
    }
    navigator.share(data).catch(function (err) { if (err && err.name !== 'AbortError') copy(); });
  });
})();
