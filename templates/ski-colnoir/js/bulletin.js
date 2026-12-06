/* COL NOIR — bulletin renderer. Reads today's model once and writes every
   figure, board and log line from it. SVG diagrams are drawn value-true:
   the depth bars, the wind arrow and the band ratings are the numbers. */
(function () {
  'use strict';
  var M = window.CN.today();
  var U = window.CNUI;
  var WORDS = window.CN.DANGER_WORDS;
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  var DCOL = ['', '#4f9d5b', '#e9c531', '#ee8b2c', '#d8272c', '#1a1a1a'];

  /* ---------------- issue strip + hero ---------------- */
  var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  $('isDate').textContent = days[M.date.getDay()] + ' ' + M.date.getDate() + ' ' + months[M.date.getMonth()] + ' ' + M.date.getFullYear();
  var spinning = M.lifts.filter(function (l) { return l.state === 'open' || l.state === 'delayed'; }).length;
  $('isLifts').innerHTML = 'Lifts running: <b>' + spinning + ' of ' + M.lifts.length + '</b>';
  var holds = M.lifts.filter(function (l) { return l.state === 'hold'; });
  if (holds.length) { var f = $('isFlash'); f.hidden = false; f.textContent = 'Stopped for wind: ' + holds.map(function (l) { return l.name; }).join(', '); }

  /* danger card */
  $('dgNum').innerHTML = M.danger.max + '<small>of 5</small>';
  $('dgWord').textContent = WORDS[M.danger.max];
  $('dgWhere').textContent = (M.danger.high === M.danger.tree && M.danger.tree === M.danger.low)
    ? 'The same at every height on the mountain.'
    : 'Highest above 2 400 m. ' + M.danger.tree + ' of 5 between 2 000 and 2 400 m, ' + M.danger.low + ' of 5 below 2 000 m.';
  Array.prototype.forEach.call($('dgScale').children, function (el, i) {
    if (i < M.danger.max) el.className = 'on-' + M.danger.max;
  });

  /* ---------------- hero video source ---------------- */
  var hv = $('heroVideo');
  (function () {
    var conn = navigator.connection || {};
    var want4k = window.innerWidth * (window.devicePixelRatio || 1) >= 2200 &&
                 !conn.saveData && (conn.downlink === undefined || conn.downlink > 4);
    if (want4k && hv.canPlayType('video/webm; codecs="vp9"')) {
      var s = document.createElement('source'); s.src = 'video/hero-4k.webm'; s.type = 'video/webm';
      hv.appendChild(s);
    }
    var m = document.createElement('source'); m.src = 'video/hero.mp4'; m.type = 'video/mp4';
    hv.appendChild(m);
    hv.load();
    if (!U.reduced) { var p = hv.play(); if (p && p.catch) p.catch(function () {}); }
  })();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { if (!U.reduced) { var p = hv.play(); if (p && p.catch) p.catch(function () {}); } }
      else hv.pause();
    }, { threshold: 0.05 }).observe($('hero'));
  }

  /* ---------------- SNOW ---------------- */
  function stat(v, unit, label, hot) {
    return '<div class="stat' + (hot ? ' hot' : '') + '"><b>' + v + '<small>' + unit + '</small></b><span>' + label + '</span></div>';
  }
  $('snowStats').innerHTML =
    stat(M.snow24, 'cm', 'New snow since yesterday', M.snow24 >= 20) +
    stat(M.snow48, 'cm', 'New snow in the last 2 days', false) +
    stat(M.snow72, 'cm', 'New snow in the last 3 days', false) +
    stat(M.depth.mid, 'cm', 'Snow depth mid-mountain (2 450 m)', false) +
    stat(M.depth.summit, 'cm', 'Snow depth at the top (3 260 m)', false);
  $('snowProse').innerHTML = (
    M.snow24 >= 20 ? '<strong>' + M.snow24 + ' cm of new snow overnight.</strong> The measuring board at mid-mountain was buried again by four this morning. Expect a queue at the gondola first thing; the forest stays quiet until about eleven. '
    : M.snow24 > 0 ? 'A light <strong>' + M.snow24 + ' cm</strong> of new snow overnight: enough to soften yesterday’s hard tracks, not enough on its own to raise the avalanche danger. '
    : 'No new snow overnight. ' + (M.weather.wind > 40 ? 'Up high the wind has packed the snow hard; sheltered spots are smoother. ' : 'The snow has settled and grips well almost everywhere. ')
  ) + 'The snow is ' + M.depth.base + ' cm deep at the bottom, ' + M.depth.mid + ' cm mid-mountain and ' + M.depth.summit + ' cm near the top.';

  /* depth diagram: mountain silhouette + three band bars */
  (function () {
    var svg = $('depthSvg');
    svg.innerHTML =
      '<path d="M10 225 L150 40 L210 140 L260 75 L330 155 L450 225 Z" fill="#eef1ee" stroke="#c9cfcb" stroke-width="1"/>' +
      '<line x1="10" y1="225" x2="450" y2="225" stroke="#16181a" stroke-width="2"/>';
    var bands = [
      { y: 200, label: 'Bottom, 1 840 m', v: M.depth.base },
      { y: 140, label: 'Middle, 2 450 m', v: M.depth.mid },
      { y: 80,  label: 'Top, 3 260 m', v: M.depth.summit }
    ];
    var max = Math.max(M.depth.summit, 1);
    bands.forEach(function (b) {
      var w = 30 + (b.v / max) * 150;
      var g = document.createElementNS(NS, 'g');
      g.innerHTML =
        '<line x1="240" y1="' + b.y + '" x2="450" y2="' + b.y + '" stroke="#d5dad7" stroke-width="1"/>' +
        '<rect x="240" y="' + (b.y - 9) + '" width="' + w + '" height="9" fill="#16181a"/>' +
        '<text x="240" y="' + (b.y + 16) + '" font-family="Archivo, sans-serif" font-size="12" fill="#667074">' + b.label + '</text>' +
        '<text x="' + (244 + w) + '" y="' + (b.y - 1) + '" font-family="Archivo, sans-serif" font-size="13" font-weight="700" fill="#16181a">' + b.v + ' cm</text>';
      svg.appendChild(g);
    });
  })();

  /* ---------------- WEATHER ---------------- */
  $('wxStats').innerHTML =
    stat(M.temp.base.toFixed(0) + '°', 'C', 'Temperature at the bottom (1 840 m)', false) +
    stat(M.temp.mid.toFixed(0) + '°', 'C', 'Temperature mid-mountain (2 450 m)', false) +
    stat(M.temp.summit.toFixed(0) + '°', 'C', 'Temperature at the top (3 260 m)', false) +
    stat(M.weather.wind, 'km/h', 'Wind at the top, blowing from the ' + U.dirWord(M.weather.dir), M.weather.wind > 55) +
    (M.freezing >= 1840
      ? stat(U.spaced(M.freezing), 'm', 'Height where it drops below 0 °C', false)
      : stat('Below 0°', 'C', 'Freezing all the way down to the village', false));
  $('wxProse').innerHTML =
    (M.weather.storm > 0.66 ? '<strong>Storm day.</strong> The higher you go, the less you can see. The forest runs are the best skiing today. ' :
     M.weather.storm > 0.33 ? 'Mixed sky with fair light. Cloud sits on the ridges and clears now and then. ' :
     '<strong>Clear blue sky.</strong> Cold, sunny and quiet. ') +
    'At the top, the wind is blowing from the ' + U.dirWord(M.weather.dir) + ' at ' + M.weather.wind + ' km/h' +
    (M.weather.wind > 55 ? '. Some top lifts may stop, and the wind is piling snow into the gullies below the ridge.' : ', calm enough for every lift to run.');

  /* wind diagram: compass ring + wind vector + lee shading */
  (function () {
    var svg = $('windSvg');
    var cx = 230, cy = 122, R = 86;
    var C = window.CN.COMPASS;
    var g = ['<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="#c9cfcb"/>'];
    for (var i = 0; i < 8; i++) {
      var a = (i * 45 - 90) * Math.PI / 180;
      var lx = cx + Math.cos(a) * (R + 18), ly = cy + Math.sin(a) * (R + 18) + 3;
      g.push('<text x="' + lx + '" y="' + ly + '" text-anchor="middle" font-family="Chivo Mono, monospace" font-size="10" fill="#667074">' + C[i] + '</text>');
      g.push('<line x1="' + (cx + Math.cos(a) * (R - 6)) + '" y1="' + (cy + Math.sin(a) * (R - 6)) + '" x2="' + (cx + Math.cos(a) * R) + '" y2="' + (cy + Math.sin(a) * R) + '" stroke="#c9cfcb"/>');
    }
    /* lee octants shaded (where slabs build) */
    var lee = (M.weather.dirI + 4) % 8;
    [-1, 0, 1].forEach(function (o) {
      var i2 = (lee + o + 8) % 8;
      var a1 = (i2 * 45 - 90 - 22.5) * Math.PI / 180, a2 = (i2 * 45 - 90 + 22.5) * Math.PI / 180;
      g.push('<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a1) * R) + ' ' + (cy + Math.sin(a1) * R) +
             ' A' + R + ' ' + R + ' 0 0 1 ' + (cx + Math.cos(a2) * R) + ' ' + (cy + Math.sin(a2) * R) + ' Z" fill="rgba(216,39,44,0.14)"/>');
    });
    /* wind vector: from dir toward centre, length = speed */
    var wa = (M.weather.dirI * 45 - 90) * Math.PI / 180;
    var len = 26 + (M.weather.wind / 90) * 52;
    var x1 = cx + Math.cos(wa) * R, y1 = cy + Math.sin(wa) * R;
    var x2 = cx + Math.cos(wa) * (R - len), y2 = cy + Math.sin(wa) * (R - len);
    g.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#d8272c" stroke-width="3"/>');
    var pa = Math.atan2(y2 - y1, x2 - x1);
    g.push('<path d="M' + x2 + ' ' + y2 + ' L' + (x2 - Math.cos(pa - 0.44) * 11) + ' ' + (y2 - Math.sin(pa - 0.44) * 11) +
           ' L' + (x2 - Math.cos(pa + 0.44) * 11) + ' ' + (y2 - Math.sin(pa + 0.44) * 11) + ' Z" fill="#d8272c"/>');
    g.push('<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-family="Chivo Mono, monospace" font-size="13" font-weight="500" fill="#16181a">' + M.weather.wind + '</text>');
    svg.innerHTML = g.join('');
    $('windCap').textContent = U.windText(M.weather.dir, M.weather.wind) + ' at the top. The red arrow points the way the wind blows; the red-shaded slopes are where it is piling up snow, so avalanches are more likely there.';
  })();

  /* ---------------- DANGER ---------------- */
  $('dangerProse').innerHTML =
    'Danger is <strong>' + M.danger.high + ' of 5 (' + WORDS[M.danger.high].toLowerCase() + ')</strong> above 2 400 m, ' +
    M.danger.tree + ' of 5 between 2 000 and 2 400 m and ' + M.danger.low + ' of 5 below 2 000 m. ' +
    (M.danger.high >= 4 ? 'Today, stay in the forest and on the groomed runs. The high slopes will still be there later in the week.' :
     M.danger.high === 3 ? 'Level 3 is where most avalanche accidents happen. Ride steep slopes one at a time, keep your distance, and know your way out before you drop in.' :
     'The snow is settling well. Take care on high, shaded slopes; enjoy the rest.');

  (function () {
    var svg = $('bandsSvg');
    var bands = [
      { label: 'Above 2 400 m', lv: M.danger.high, y: 55 },
      { label: '2 000 to 2 400 m', lv: M.danger.tree, y: 130 },
      { label: 'Below 2 000 m', lv: M.danger.low, y: 205 }
    ];
    var g = ['<path d="M18 232 L170 30 L240 130 L300 70 L442 232 Z" fill="#eef1ee" stroke="#c9cfcb"/>'];
    bands.forEach(function (b) {
      g.push('<line x1="18" y1="' + (b.y + 20) + '" x2="442" y2="' + (b.y + 20) + '" stroke="#d5dad7" stroke-dasharray="3 4"/>');
      g.push('<text x="18" y="' + (b.y - 14) + '" font-family="Archivo, sans-serif" font-size="13" fill="#667074">' + b.label + '</text>');
      for (var i = 0; i < 5; i++) {
        var on = i < b.lv;
        g.push('<rect x="' + (300 + i * 26) + '" y="' + (b.y - 6 - i * 4) + '" width="20" height="' + (10 + i * 4) + '" fill="' +
          (on ? DCOL[b.lv] : '#e2e6e2') + '"' + (on && b.lv === 5 ? ' stroke="#d8272c" stroke-width="2"' : '') + '/>');
      }
      g.push('<text x="252" y="' + (b.y + 8) + '" text-anchor="end" font-family="Archivo, sans-serif" font-weight="800" font-size="26" fill="#16181a">' + b.lv + '</text>');
      g.push('<text x="258" y="' + (b.y + 8) + '" font-family="Archivo, sans-serif" font-size="12" fill="#667074">of 5</text>');
    });
    svg.innerHTML = g.join('');
  })();

  /* problems with mini aspect roses */
  function rose(aspects, size) {
    var s = size || 74, c = s / 2, r = c - 3;
    var C = window.CN.COMPASS;
    var out = ['<svg class="rose" viewBox="0 0 ' + s + ' ' + s + '" role="img" aria-label="Loaded aspects: ' + aspects.join(', ') + '">'];
    for (var i = 0; i < 8; i++) {
      var a1 = (i * 45 - 90 - 22.5) * Math.PI / 180, a2 = (i * 45 - 90 + 22.5) * Math.PI / 180;
      var on = aspects.indexOf(C[i]) !== -1;
      out.push('<path d="M' + c + ' ' + c + ' L' + (c + Math.cos(a1) * r) + ' ' + (c + Math.sin(a1) * r) +
               ' A' + r + ' ' + r + ' 0 0 1 ' + (c + Math.cos(a2) * r) + ' ' + (c + Math.sin(a2) * r) + ' Z" fill="' +
               (on ? '#16181a' : '#e8ebe8') + '" stroke="#f5f6f4" stroke-width="1"/>');
    }
    out.push('<text x="' + c + '" y="9" text-anchor="middle" font-family="Chivo Mono, monospace" font-size="7" fill="#d8272c">N</text></svg>');
    return out.join('');
  }
  $('problems').innerHTML = M.problems.length
    ? M.problems.map(function (p) {
        return '<div class="problem"><h4>' + p.kind + '<small>On slopes facing ' + p.aspects.map(U.dirWord).join(', ') + (p.above ? ', above ' + U.spaced(p.above) + ' m' : '') + '</small></h4>' +
               rose(p.aspects) + '<p>' + p.note + '</p></div>';
      }).join('')
    : '<div class="problem"><h4>No special warning<small>Normal mountain care applies</small></h4>' + rose([]) + '<p>The patrol has not found a particular avalanche risk today. That describes the snow; it is not a promise.</p></div>';

  /* ---------------- LIFTS ---------------- */
  var stateWord = { open: 'Running', delayed: 'Opening late', hold: 'Stopped for wind', closed: 'Closed' };
  $('liftAside').textContent = spinning + ' of ' + M.lifts.length + ' running';
  $('liftBoard').innerHTML =
    '<div class="board-row head"><span>Lift</span><span>Type</span><span>Goes from, to</span><span>Right now</span></div>' +
    M.lifts.map(function (l) {
      return '<div class="board-row">' +
        '<span class="lift-name">' + l.name + '</span>' +
        '<span class="lift-kind">' + l.kind + '</span>' +
        '<span class="lift-alt">' + U.spaced(l.base) + ' m to ' + U.spaced(l.top) + ' m</span>' +
        '<span class="lift-state ' + l.state + '"><i></i>' + stateWord[l.state] + ' <small>' + l.why + '</small></span>' +
        '</div>';
    }).join('');

  /* ---------------- OBSERVATIONS ---------------- */
  $('obsList').innerHTML = M.obs.map(function (o) {
    return '<li><span class="t">' + o.t + '</span><span class="s">' + o.s + '</span><span class="m">' + o.m + '</span></li>';
  }).join('');

  /* ---------------- TERRAIN TEASER (3 sectors) ---------------- */
  var teaser = M.sectors.slice(0, 3);
  var stateWordS = { open: 'Open', closed: 'Closed', 'no-access': 'No lift access' };
  $('sectorTeaser').innerHTML = teaser.map(function (s) {
    return '<article class="sector">' +
      '<div class="sector-top"><div><h3>' + s.name + '</h3>' +
      '<p class="meta">Faces ' + U.dirWord(s.aspect) + ' · from ' + U.spaced(s.alt[0]) + ' to ' + U.spaced(s.alt[1]) + ' m · slopes up to ' + s.steep + '°</p></div>' +
      rose([s.aspect], 46).replace('class="rose"', 'class="mini-rose"') + '</div>' +
      '<span class="sector-state ' + (s.loaded && s.state === 'open' ? 'loaded' : s.state) + '">' +
      (s.loaded && s.state === 'open' ? 'Open, higher avalanche risk' : stateWordS[s.state]) + '</span>' +
      '<p>' + s.character + '</p></article>';
  }).join('');

  /* ---------------- snowfall overlay + wind audio ---------------- */
  U.setWind(M.weather.wind);
  (function () {
    if (U.reduced || M.snow24 < 6) return;
    var cv = document.getElementById('snowfall');
    cv.classList.add('on');
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w, h, flakes;
    function init() {
      w = window.innerWidth; h = window.innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      var n = Math.min(140, 30 + M.snow24 * 3);
      if (w < 760 || navigator.hardwareConcurrency < 4) n = (n / 2) | 0;
      flakes = [];
      for (var i = 0; i < n; i++) {
        flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 1.8, s: 0.5 + Math.random() * 1.4, p: Math.random() * 6.28 });
      }
    }
    var drift = (M.weather.wind / 90) * 1.6;
    var running = !document.hidden;
    function tick(t) {
      if (!running) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save(); ctx.scale(dpr, dpr);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeStyle = 'rgba(120,130,134,0.15)';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s; f.x += drift + Math.sin(t * 0.0006 + f.p) * 0.3;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x > w + 4) f.x = -4;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
      requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
      if (running) requestAnimationFrame(tick);
    });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(init, 200); });
    init();
    requestAnimationFrame(tick);
  })();

  /* band captions: each says something true about today */
  $('capSnow').innerHTML = 'Fresh snow since yesterday: <b>' + (M.snow24 > 0 ? M.snow24 + ' cm' : 'none') + '</b>';
  $('capLifts').innerHTML = 'Lifts running now: <b>' + spinning + ' of ' + M.lifts.length + '</b>';

  U.rise();
  U.video(document);
  U.parallax();
})();
