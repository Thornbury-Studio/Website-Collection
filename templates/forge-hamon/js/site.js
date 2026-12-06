/* HAMON — a forge at Cleave Ford
 * Four things happen on this site and nothing else:
 *   1. the polish  — the reveal signature
 *   2. the state   — FORGE / BENCH
 *   3. the spine   — the working temperature you are currently reading at
 *   4. the table   — fold arithmetic, and the commission specification
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------
     1. The polish
     A curtain of the section's own ground retracts to the right. If there is
     no IntersectionObserver the content is simply shown — never hidden.
     --------------------------------------------------------------------- */

  var io = null;

  function showAll() {
    var all = doc.querySelectorAll('.reveal');
    for (var i = 0; i < all.length; i++) all[i].classList.add('in');
  }

  function rescanReveals(scope) {
    var nodes = (scope || doc).querySelectorAll('.reveal:not(.in)');
    if (!io) { showAll(); return; }
    for (var i = 0; i < nodes.length; i++) io.observe(nodes[i]);
  }

  if (reduced || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    /* Stagger siblings inside a group, capped at three steps so a long list
       never keeps the reader waiting. */
    var groups = doc.querySelectorAll('[data-stagger]');
    for (var g = 0; g < groups.length; g++) {
      var kids = groups[g].querySelectorAll('.reveal');
      for (var k = 0; k < kids.length; k++) {
        kids[k].style.setProperty('--d', (Math.min(k, 3) * 0.09) + 's');
      }
    }
    rescanReveals();

    /* Failsafe: if anything is still curtained after two seconds — a browser
       quirk, a zero-height container — uncover it rather than hide content. */
    window.setTimeout(function () {
      var stuck = doc.querySelectorAll('.reveal:not(.in)');
      for (var i = 0; i < stuck.length; i++) {
        var r = stuck[i].getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) stuck[i].classList.add('in');
      }
    }, 2000);
  }

  /* ---------------------------------------------------------------------
     2. The state — FORGE / BENCH
     --------------------------------------------------------------------- */

  var toggle = doc.getElementById('state');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var bench = root.getAttribute('data-theme') === 'bench';
      var next = bench ? 'forge' : 'bench';
      if (next === 'bench') root.setAttribute('data-theme', 'bench');
      else root.removeAttribute('data-theme');
      toggle.setAttribute('aria-label', 'Shop state: ' + (next === 'bench' ? 'bench, daylight' : 'forge, night') + '. Switch.');
      try { localStorage.setItem('hamon.state.v1', next); } catch (e) { /* private mode */ }
      if (window.hamonFoldRedraw) window.hamonFoldRedraw();
    });
  }

  /* ---------------------------------------------------------------------
     3. Menu
     --------------------------------------------------------------------- */

  var burger = doc.getElementById('burger');
  var drawer = doc.getElementById('drawer');
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', open ? 'false' : 'true');
      burger.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
      drawer.setAttribute('data-open', open ? 'false' : 'true');
    });
  }

  /* ---------------------------------------------------------------------
     4. The heat spine
     --------------------------------------------------------------------- */

  var spine = doc.getElementById('spine');
  if (spine) {
    var spineTemp = spine.querySelector('.spine-temp');
    var spineName = spine.querySelector('.spine-name');
    var stages = doc.querySelectorAll('[data-temp]');
    var ticking = false;

    function paintSpine() {
      ticking = false;
      var h = doc.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      spine.style.setProperty('--spine-p', p.toFixed(4));

      /* Whichever stage owns the upper third of the viewport is the one you
         are reading, so that is the temperature the rail shows. */
      var mark = window.innerHeight * 0.34;
      var active = null;
      for (var i = 0; i < stages.length; i++) {
        var r = stages[i].getBoundingClientRect();
        if (r.top <= mark && r.bottom > mark) { active = stages[i]; break; }
        if (r.top > mark) break;
        active = stages[i];
      }
      if (!active) active = stages[0];
      if (!active) return;
      var temp = active.getAttribute('data-temp');
      var name = active.getAttribute('data-stage') || '';
      if (spineTemp.textContent !== temp) {
        spineTemp.textContent = temp;
        spineName.textContent = name;
        root.style.setProperty('--heat', active.getAttribute('data-t') || '0');
      }
    }

    if (stages.length) {
      window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(paintSpine);
      }, { passive: true });
      window.addEventListener('resize', paintSpine);
      paintSpine();
    } else {
      spine.hidden = true;
    }
  }

  /* ---------------------------------------------------------------------
     5. The fold table
     Seven bars, 42 mm of billet. Every fold doubles the count and halves the
     layer. Nothing here is typed: layers = 7 * 2^n, layer = 42 mm / layers.
     --------------------------------------------------------------------- */

  var fold = doc.getElementById('fold');
  if (fold) {
    var BARS = 7;
    var BILLET_MM = 42;
    var ETCH_LIMIT_UM = 8;      /* below this the etch cannot bite a layer */
    var MAX_DRAWN = 260;        /* beyond this the face is homogeneous anyway */

    var MAX_FOLDS = 12;
    var current = 0;
    var btnFold = doc.getElementById('foldStrike');
    var btnReset = doc.getElementById('foldReset');
    var outLayers = doc.getElementById('foldLayers');
    var note = doc.getElementById('foldNote');
    var cv = doc.getElementById('foldCanvas');
    var ctx = cv.getContext('2d');

    function layersAt(n) { return BARS * Math.pow(2, n); }
    function layerUm(n) { return (BILLET_MM * 1000) / layersAt(n); }

    function fmtCount(v) { return v.toLocaleString('en-GB'); }

    /* Two fixed warps stand in for the ladder: a long bow from drawing the
       billet out, and a shorter one from the grinding grooves. Deterministic,
       so the pattern is the same billet at every fold count. */
    function warp(x, w) {
      var u = x / w;
      return Math.sin(u * 6.1 + 0.7) * 0.055 + Math.sin(u * 17.3 + 2.1) * 0.022 + Math.sin(u * 2.3) * 0.03;
    }

    function drawPattern(n) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var bench = root.getAttribute('data-theme') === 'bench';
      var dark = bench ? '#5d6066' : '#191c21';
      var light = bench ? '#cfcec9' : '#7f8a93';
      var base = bench ? '#b8b6b0' : '#0a0b0d';

      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      var layers = layersAt(n);
      var um = layerUm(n);
      var homogeneous = um < ETCH_LIMIT_UM || layers > MAX_DRAWN;

      if (homogeneous) {
        /* Past the etch limit the face is one steel. Only a faint tooth is
           left — which is exactly what it looks like. */
        ctx.fillStyle = bench ? '#c4c2bc' : '#14171b';
        ctx.fillRect(0, 0, w, h);
        for (var s = 0; s < 2600; s++) {
          var sx = ((s * 97.13) % w);
          var sy = ((s * 53.77) % h);
          ctx.fillStyle = (s % 2 ? light : dark);
          ctx.globalAlpha = 0.045;
          ctx.fillRect(sx, sy, 1.6, 1);
        }
        ctx.globalAlpha = 1;
        return;
      }

      var band = h / layers;
      /* The warp pushes bands up to ~0.11h off their nominal line, so the
         stack is drawn past both edges by that much or the corners go bald. */
      var pad = Math.ceil((0.12 * h) / band) + 1;
      for (var i = -pad; i < layers + pad; i++) {
        ctx.fillStyle = (i % 2) ? light : dark;
        ctx.globalAlpha = band < 2 ? 0.55 + band * 0.22 : 1;
        ctx.beginPath();
        var step = Math.max(3, w / 90);
        ctx.moveTo(0, i * band + warp(0, w) * h);
        for (var x = step; x <= w; x += step) ctx.lineTo(x, i * band + warp(x, w) * h);
        ctx.lineTo(w, (i + 1) * band + warp(w, w) * h);
        for (var x2 = w - step; x2 >= 0; x2 -= step) ctx.lineTo(x2, (i + 1) * band + warp(x2, w) * h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* Plain words only: what the visitor sees, and why we stop where we do. */
    function render(n) {
      current = n;
      var layers = layersAt(n);
      var um = layerUm(n);
      var gone = um < ETCH_LIMIT_UM || layers > MAX_DRAWN;
      outLayers.textContent = fmtCount(layers);
      outLayers.parentNode.classList.toggle('past', gone);

      if (n === 0) {
        note.textContent = 'Seven bars stacked into one block. Press Fold it.';
      } else if (n < 4) {
        note.textContent = 'Each fold doubles the layers. Keep going.';
      } else if (!gone) {
        note.textContent = 'This is the pattern you see on a finished blade. We stop at five folds.';
      } else {
        note.textContent = 'Too far: the layers are now too thin to see and the pattern has gone. That is why we stop at five.';
      }

      btnFold.disabled = n >= MAX_FOLDS;
      drawPattern(n);
    }

    btnFold.addEventListener('click', function () {
      render(Math.min(MAX_FOLDS, current + 1));
      /* A short dip, like a strike, so the change reads as an event. */
      if (!reduced) {
        cv.classList.add('hit');
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () { cv.classList.remove('hit'); });
        });
      }
    });
    btnReset.addEventListener('click', function () { render(0); });

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { drawPattern(current); }, 180);
    });

    window.hamonFoldRedraw = function () { drawPattern(current); };
    render(0);
  }

  /* ---------------------------------------------------------------------
     Layered parallax
     Each [data-speed] layer drifts against the scroll by its own amount, so
     the ghost word, the photograph and the words separate as you move. A
     photograph frame stays put and the picture slides inside it. Switched off
     entirely for prefers-reduced-motion.
     --------------------------------------------------------------------- */

  var layersPx = doc.querySelectorAll('[data-speed]');
  if (layersPx.length && !reduced) {
    var items = [];
    for (var li = 0; li < layersPx.length; li++) {
      var host = layersPx[li];
      var inner = host.querySelector('.plate-in > img');
      items.push({
        host: host,
        el: inner || host,
        speed: parseFloat(host.getAttribute('data-speed')) || 0,
        framed: !!inner
      });
    }
    var pxTick = false;
    function paintParallax() {
      pxTick = false;
      var vh = window.innerHeight;
      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        var r = it.host.getBoundingClientRect();
        if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
        /* Layers that start on the first screen (the hero) sit at rest at
           the top of the page; the rest are at rest when centred. */
        var offset = (r.top + window.scrollY < vh) ? -window.scrollY : (r.top + r.height / 2) - vh / 2;
        var y = -offset * it.speed;
        /* A framed picture only has 12% spare above and below. */
        if (it.framed) {
          var lim = r.height * 0.11;
          y = Math.max(-lim, Math.min(lim, y));
        }
        it.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
      }
    }
    window.addEventListener('scroll', function () {
      if (pxTick) return;
      pxTick = true;
      window.requestAnimationFrame(paintParallax);
    }, { passive: true });
    window.addEventListener('resize', paintParallax);
    paintParallax();
  }

  /* ---------------------------------------------------------------------
     6. The commission specification
     Static: it writes a specification and hands it to a mail client. There is
     nothing to POST to and the page does not pretend there is.
     --------------------------------------------------------------------- */

  var build = doc.getElementById('build');
  if (build) {
    /* Each shape carries the two numbers everything else is derived from: how
       tall it is for its length, and how thick the spine is at the heel. Those
       are the figures on blades.html, so the two pages cannot disagree. */
    var SHAPE = {
      gyuto: { name: 'Gyuto', std: 210, ratio: 0.2286, spine: 2.9, handle: 50, base: 520, min: 180, max: 270 },
      petty: { name: 'Petty', std: 135, ratio: 0.2074, spine: 2.2, handle: 45, base: 300, min: 120, max: 165 },
      bunka: { name: 'Bunka', std: 175, ratio: 0.2571, spine: 3.1, handle: 55, base: 560, min: 160, max: 200 },
      sujihiki: { name: 'Sujihiki', std: 270, ratio: 0.1407, spine: 2.6, handle: 70, base: 620, min: 210, max: 300 }
    };
    /* Steel in the words a buyer uses. The shop's own grade names stay in
       the e-mail only as a note for the forge. */
    var STEEL = {
      '26c3': { name: 'Carbon steel, sharpest edge', grade: '26C3', add: 0 },
      'w2': { name: 'Carbon steel, liveliest line', grade: 'W2', add: 40 },
      '1084': { name: 'Tough carbon steel, quiet line', grade: '1084', add: -30 },
      'sanmai': { name: 'Hard core in a soft outer layer', grade: 'san mai', add: 50 },
      'pw': { name: 'Folded pattern steel', grade: 'pattern-welded, five folds', add: 120 }
    };

    var fShape = doc.getElementById('fShape');
    var fSteel = doc.getElementById('fSteel');
    var fLength = doc.getElementById('fLength');
    var fLengthOut = doc.getElementById('fLengthOut');
    var fHandle = doc.getElementById('fHandle');
    var fName = doc.getElementById('fName');
    var sheet = doc.getElementById('sheet');
    var mailto = doc.getElementById('mailto');
    var copy = doc.getElementById('copy');
    var said = doc.getElementById('said');
    var lengthHint = doc.getElementById('lengthHint');

    function spec() {
      var sh = SHAPE[fShape.value];
      var st = STEEL[fSteel.value];
      var mm = parseInt(fLength.value, 10);

      /* Weight straight from the section: a wedge of height × spine × length,
         at 7.85 g/cm³, plus the handle. Same model as the catalogue. */
      var height = Math.round(mm * sh.ratio);
      var grams = Math.round((0.5 * height * sh.spine * mm / 1000) * 7.85 + sh.handle);
      var price = Math.round((sh.base + st.add + (mm - sh.std) * 1.2) / 5) * 5;

      var lines = [
        'HAMON: MY KNIFE',
        '',
        'Knife          ' + sh.name,
        'Blade length   ' + mm + ' mm',
        'Steel          ' + st.name,
        'Handle         ' + fHandle.options[fHandle.selectedIndex].text,
        'Weight         about ' + grams + ' g',
        'Guide price    £' + price,
        'Ready in       22 weeks',
        'For            ' + (fName.value.trim() || '—')
      ];
      return lines.join('\n');
    }

    /* The shape decides what lengths are sane, so it retunes the slider. */
    function applyShape() {
      var sh = SHAPE[fShape.value];
      fLength.min = sh.min;
      fLength.max = sh.max;
      /* A new shape starts at its usual length. */
      fLength.value = sh.std;
      lengthHint.textContent = 'Usual ' + sh.std + ' mm · range ' + sh.min + ' to ' + sh.max + ' mm';
      /* A bunka is a san-mai blade here; nothing else is offered in it. */
      if (fShape.value === 'bunka') { fSteel.value = 'sanmai'; }
    }

    function update() {
      var text = spec();
      sheet.textContent = text;
      fLengthOut.textContent = fLength.value;
      mailto.href = 'mailto:forge@hamonforge.example?subject=' +
        encodeURIComponent('Commission — ' + SHAPE[fShape.value].name + ' ' + fLength.value + ' mm') +
        '&body=' + encodeURIComponent(text + '\n(Steel grade: ' + STEEL[fSteel.value].grade + ')\n\n');
      said.textContent = '';
    }

    fShape.addEventListener('change', function () { applyShape(); update(); });
    [fSteel, fHandle].forEach(function (el) { el.addEventListener('change', update); });
    fLength.addEventListener('input', update);
    fName.addEventListener('input', update);
    applyShape();

    copy.addEventListener('click', function () {
      var text = spec();
      function ok() { said.textContent = 'Specification copied.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, function () { said.textContent = 'Select the text above to copy it.'; });
      } else {
        said.textContent = 'Select the text above to copy it.';
      }
    });

    update();
  }
})();
