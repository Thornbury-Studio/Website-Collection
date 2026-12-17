/* The gallery that runs under the whole story. Fourteen lights keep walking it
   while the world above gets on with things. On day 20 thirteen of them come
   up; one is still below until day 25. The line sits behind the page, so
   photographs pass over it. Driven only by the normal scroll. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var root = document.documentElement, story = document.getElementById("story");
  var canvas = document.createElement("canvas");
  canvas.id = "thread"; canvas.setAttribute("aria-hidden", "true");
  story.parentNode.insertBefore(canvas, story);
  var c = canvas.getContext("2d");

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function el(s) { return document.querySelector(s); }
  function layout(s) {                       // where an element sits before any transform (the map slowly zooms)
    var e = el(s), r = e.getBoundingClientRect(), y = window.scrollY, w = e.offsetWidth, h = e.offsetHeight;
    var cx = r.left + r.width / 2, cy = r.top + y + r.height / 2;
    return { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2, cx: cx, cy: cy, w: w, h: h };
  }
  function box(s) {
    var r = el(s).getBoundingClientRect(), y = window.scrollY;
    return { l: r.left, r: r.right, t: r.top + y, b: r.bottom + y, cx: r.left + r.width / 2, cy: r.top + y + r.height / 2, h: r.height };
  }

  var W = 0, H = 0, DPR = 1, narrow = false, P = [], holds = [], folded = 0, outTop = 0, outRun = 1, lampsOut = 0, endY = 0, mapBox = null, mcv = null, mc = null;

  /* The route is one unbroken line. Where the screen holds still for a sideways
     walk, the page's height for that stretch is folded away, and the route runs
     across the screen instead. So a light never has to leap from one piece of the
     route to another: walked(scroll) is how far the route has moved on screen. */
  function walked(y) {
    var off = 0;
    for (var i = 0; i < holds.length; i++) off += Math.max(0, Math.min(holds[i].run, y - holds[i].t));
    return y - off;
  }

  /* a vertex: where it is on the page, and the scroll position at which the
     lights get there */
  function add(x, y, k, rail) { P.push({ x: x, y: y - folded, k: k === undefined ? y - H * 0.6 : k, rail: rail !== false }); }
  function turn(x, y) {                       // down to y, then along to x
    var from = P[P.length - 1].x, half = Math.max(90, Math.min(H * 0.32, Math.abs(x - from) * 0.3));
    add(from, y, y - H * 0.6 - half); add(x, y, y - H * 0.6 + half);
  }
  function held(sel, x0, x1, at, rail) {      // a screen that stays put: walk across it
    var s = box(sel), run = Math.max(1, s.h - H);
    add(x0, s.t + H * at, s.t);
    holds.push({ t: s.t, run: run });
    folded += run;
    add(x1, s.t + run + H * at, s.t + run, rail);
    return s;
  }

  function measure() {
    W = root.clientWidth; H = parseFloat(root.style.getPropertyValue("--screen")) || window.innerHeight;
    narrow = W <= 820; DPR = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.75);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";

    var map = layout(".mapfig .frame"), pit = box(".pit .frame"), gal = box(".gallery"), one = box(".germans .one .frame"),
      two = box(".germans .two .frame"), fun = box(".funeral"), j8 = box('[data-ch="j8"]'), j14 = box('[data-ch="j14"]'),
      count = box(".count"), last = box(".berthou"), bert = box(".berthou .frame");
    var edge = 11, gutter = narrow ? edge : 46;
    var way = narrow ? edge : Math.min(W * 0.56, Math.max(W * 0.455, box(".below .words").r + 70));
    var x = function (v) { return narrow ? edge : v; };
    P = []; holds = []; folded = 0;
    /* the walk goes across the map itself, along the traced road, so on the map the
       lights are tied to the scroll exactly as they are everywhere else */
    mapBox = map;
    add(narrow ? edge : map.cx, map.t - H * 0.16);
    if (narrow) turn(map.cx, map.t - H * 0.05);
    var M = window.MAPROUTE, mk = map.w / M.w, mlen = 0, md = [0], mi;
    for (mi = 1; mi < M.pts.length; mi++) { mlen += Math.hypot(M.pts[mi][0] - M.pts[mi - 1][0], M.pts[mi][1] - M.pts[mi - 1][1]) * mk; md.push(mlen); }
    var kTop = Math.max(P[P.length - 1].k + 1, map.t - H * 0.6), span = map.h * 0.95;
    for (mi = 0; mi < M.pts.length; mi++) add(map.l + M.pts[mi][0] * mk, map.t + M.pts[mi][1] * mk, kTop + md[mi] / mlen * span);
    turn(x(pit.cx), (map.b + pit.t) / 2);

    // the layer the lights are drawn on while they are over the map
    var fr = el(".mapfig .frame");
    if (!mcv) {
      mcv = document.createElement("canvas"); mcv.setAttribute("aria-hidden", "true");
      mcv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2";
      fr.appendChild(mcv); mc = mcv.getContext("2d");
    }
    mcv.width = Math.round(fr.offsetWidth * DPR); mcv.height = Math.round(fr.offsetHeight * DPR);
    turn(gutter, Math.min(gal.t + H * 0.25, (pit.b + gal.t) / 2 + H * 0.2));
    var film = root.classList.contains("playing");       // the walk must clear the film's lower bar
    held("#gate", gutter, W * 0.78, film ? (narrow ? 0.79 : 0.85) : 0.915, false);      // the walk has its own ground line
    var gate = box("#gate");
    turn(x(one.cx), (gate.b + one.t) / 2);
    turn(x(two.cx), (one.b + two.t) / 2);
    turn(way, fun.t + H * 0.3);
    if (!narrow) {                            // day 14: feeling for a way up
      turn(way - 45, j14.t + j14.h * 0.2); turn(way + 70, j14.t + j14.h * 0.42);
      turn(way - 30, j14.t + j14.h * 0.64); turn(way, j14.t + j14.h * 0.84);
    }
    var out = held("#out", way, gutter, film ? (narrow ? 0.78 : 0.84) : 0.9);
    outTop = out.t; outRun = Math.max(1, out.h - H); lampsOut = j8.t;
    add(gutter, count.b - H * 0.1);
    turn(x(bert.cx), last.t + (bert.t - last.t) * 0.4);
    add(x(bert.cx), bert.cy); endY = bert.cy;

    var len = 0;
    P.forEach(function (p, i) {
      if (i) {
        p.k = Math.max(p.k, P[i - 1].k + 1);
        len += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y);
      }
      p.len = len;
    });
    wasY = -1;
  }

  function between(a, b, f) { return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, len: a.len + (b.len - a.len) * f }; }
  function find(key, value) {
    var i = 1;
    if (value <= P[0][key]) return between(P[0], P[1], 0);
    while (i < P.length - 1 && value > P[i][key]) i++;
    return between(P[i - 1], P[i], clamp((value - P[i - 1][key]) / (P[i][key] - P[i - 1][key] || 1)));
  }

  var glow = document.createElement("canvas"); glow.width = glow.height = 64;
  (function () {
    var g = glow.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, "rgba(255,170,70,.55)"); f.addColorStop(1, "rgba(255,150,50,0)");
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  })();

  function light(x, y, lit, pale, flicker, dark) {
    if (lit > 0.01) {
      var g = dark ? 15 : 9;
      c.globalAlpha = Math.min(1, lit * flicker * (dark ? 1 : 0.6)); c.drawImage(glow, x - g, y - g, g * 2, g * 2);
      c.globalAlpha = lit;
      if (!dark) { c.fillStyle = "#3b2408"; c.beginPath(); c.arc(x, y, 4.6, 0, 6.29); c.fill(); }
      c.fillStyle = dark ? "#c9741c" : "#ee951f";
      c.beginPath(); c.arc(x, y, 3.2, 0, 6.29); c.fill();
      c.fillStyle = "#ffe2a6"; c.beginPath(); c.arc(x, y, 1.6, 0, 6.29); c.fill();
    }
    if (lit < 0.99) {
      c.globalAlpha = 1 - lit; c.fillStyle = pale ? "#d6ccbe" : "#2c261f";
      c.beginPath(); c.arc(x, y, 2.6, 0, 6.29); c.fill();
    }
    c.globalAlpha = 1;
  }

  /* Small touches on a few of the dots: two wear a cap and one carries a shovel.
     r is the radius of the dot as it is drawn, so each piece fits its dot. */
  var CAPS = { 2: true, 8: true }, SHOVEL = 5;
  function size(lit, dark) { return (lit > 0.5 ? (dark ? 3.8 : 4.6) : 3) * (narrow ? 0.92 : 1); }
  function cap(x, y, r, night) {
    r *= 1.12;
    var base = y - r * 0.38;                      // pulled down over the top of the dot
    c.fillStyle = night ? "#d8c7a2" : "#4a3524";
    c.beginPath();
    c.moveTo(x - r * 0.98, base);
    c.bezierCurveTo(x - r * 0.98, base - r * 1.25, x + r * 0.98, base - r * 1.25, x + r * 0.98, base);
    c.quadraticCurveTo(x + r * 1.6, base - r * 0.04, x + r * 1.6, base + r * 0.4);      // the peak
    c.quadraticCurveTo(x, base - r * 0.16, x - r * 0.98, base + r * 0.12);
    c.fill();
  }
  function shovel(x, y, night, lean) {         // slung over its shoulder, behind it
    c.save();
    c.translate(x, y); c.rotate(0.72 + lean); c.scale(narrow ? 0.95 : 1.1, narrow ? 0.95 : 1.1);
    c.strokeStyle = night ? "#ecdcb6" : "#5c432c"; c.lineWidth = 1.7; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, 7); c.lineTo(0, -9); c.moveTo(-1.8, 7.2); c.lineTo(1.8, 7.2); c.stroke();
    c.fillStyle = night ? "#f6f1e6" : "#4b4844";
    c.beginPath(); c.moveTo(-2.8, -9); c.lineTo(2.8, -9); c.lineTo(2.8, -12.4);
    c.quadraticCurveTo(0, -15.6, -2.8, -12.4); c.closePath(); c.fill();
    c.restore();
  }

  /* How far along the route the lights are. It follows the scroll on a soft
     spring, so a corner that the scroll takes quickly is still walked round. */
  var at = 0, ats = [], sps = [], PACE = [1, 0.72, 1.28, 0.86, 1.42, 0.66, 1.12, 0.92, 1.34, 0.7, 1.2, 0.8, 1.4, 0.95];
  for (var n = 0; n < PACE.length; n++) { ats.push(0); sps.push(0); }
  function follow(to, dt) {                    // each light has its own pace, so they spread and gather as you scroll
    for (var j = 0; j < PACE.length; j++) {
      var kk = 49 * PACE[j], dmp = 2 * Math.sqrt(kk);
      for (var step = Math.min(dt, 0.1); step > 0; step -= 1 / 120) {
        var h = Math.min(step, 1 / 120);
        sps[j] += (kk * (to - ats[j]) - dmp * sps[j]) * h;
        ats[j] += sps[j] * h;
      }
      ats[j] = Math.max(to - H * 1.3, Math.min(to + H * 1.3, ats[j]));
    }
    at = ats[0];
  }

  var wasY = -1, seenAt = 0, clear = true;
  function draw(time) {
    requestAnimationFrame(draw);
    var y = window.scrollY, t = time / 1000;
    if (!P.length) return;
    if (mc) { mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, mcv.width, mcv.height); }
    var dt = (time - seenAt) / 1000; seenAt = time;
    var rise = smooth(0.05, 0.62, (y - outTop) / outRun);     // day 20
    var on = y > P[0].k - H && y < endY + H * 0.2;
    if (!on) { if (!clear) { c.clearRect(0, 0, canvas.width, canvas.height); clear = true; } return; }
    var target = find("k", y).len;
    if (clear || wasY < 0 || Math.abs(y - wasY) > H * 1.5) { for (var j = 0; j < ats.length; j++) { ats[j] = target; sps[j] = 0; } at = target; }     // a cut, not a walk
    else follow(target, dt);
    clear = false; wasY = y;
    var head = find("len", at), off = walked(y);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);

    /* the roadway: two thin rails, there before anyone walks them */
    var runs = [], run = [P[0]], i;
    for (i = 1; i < P.length; i++) {
      if (!P[i].rail) { runs.push(run); run = [P[i]]; } else run.push(P[i]);
    }
    runs.push(run);
    c.lineJoin = "round"; c.lineCap = "butt";
    var dim = root.classList.contains("night") || root.classList.contains("deep");
    var steel = dim ? "rgba(150,134,116,.8)" : "rgba(112,92,68,.8)";
    [[7, "source-over"], [5, "destination-out"]].forEach(function (pass) {
      c.globalCompositeOperation = pass[1];
      c.lineWidth = pass[0];
      c.strokeStyle = pass[1] === "source-over" ? steel : "#000";
      runs.forEach(function (r) {
        if (r.length < 2) return;
        c.beginPath();
        c.moveTo(r[0].x, r[0].y - off);
        for (var j = 1; j < r.length - 1; j++) c.arcTo(r[j].x, r[j].y - off, r[j + 1].x, r[j + 1].y - off, 18);
        c.lineTo(r[r.length - 1].x, r[r.length - 1].y - off);
        c.stroke();
      });
    });
    c.globalCompositeOperation = "source-over";
    if (y <= P[0].k - 1) return;                              // the roadway shows first, then they set off
    var page = head.y - off + y;
    var dark = page > lampsOut - H * 0.9 && y < outTop - H * 0.35;
    var lamps = 1 - smooth(lampsOut - H * 0.25, lampsOut + H * 0.15, y + H * 0.5);
    var night = root.classList.contains("night") || root.classList.contains("deep");
    var voice = window.AIR ? window.AIR.voice : 0;
    function place(j, back) { var p = find("len", ats[j] - back); return { x: p.x, y: p.y - off }; }
    function paint(list) {
      list.forEach(function (d) {
        if (d.lone) { light(d.x, d.y, d.lit, d.dark, d.fl, d.dark); return; }
        var r = size(d.lit, d.dark);
        if (d.i === SHOVEL) shovel(d.x, d.y, night, Math.sin(t * 2.4) * 0.07);
        light(d.x, d.y, d.lit, d.pale, d.fl, d.dark);
        if (CAPS[d.i]) cap(d.x, d.y, r, night);
      });
    }

    /* thirteen walking in file; on day 20 they come up over their portrait */
    var photo = rise > 0 ? el("#out .frame").getBoundingClientRect() : null, list = [];
    for (i = 0; i < 13; i++) {
      var spot = place(i, i * (narrow ? 15 : 24));
      var px = spot.x + Math.sin(t * 1.1 + i * 2.1) * 1.2, py = spot.y + Math.cos(t * 0.9 + i * 1.7) * 1.2;
      var lit = lamps;
      if (rise > 0) {
        var f = clamp(rise * 1.35 - i * 0.027); f = f * f * (3 - 2 * f);
        px += (photo.left + photo.width * (i + 0.5) / 13 - px) * f;
        py += (photo.top - 22 - py) * f - Math.sin(f * Math.PI) * 40;
        lit = f;
      }
      list.push({ i: i, x: px, y: py, lit: lit, pale: dark && rise < 0.1, dark: dark,
        fl: 0.82 + 0.18 * Math.sin(t * 5 + i * 2.6) + voice * 0.5 });
    }
    /* one apart from the others, still below after day 20 */
    var one = place(13, 235 * (1 - rise));
    list.push({ i: 13, lone: true, x: one.x, y: one.y, lit: lamps * (1 - rise), dark: dark, fl: 0.8 + 0.2 * Math.sin(t * 4.3) + voice * 0.5 });
    paint(list);

    /* over the map the lights are drawn a second time, on a layer inside the frame, so
       they sit on top of the picture instead of behind it */
    if (mc && mapBox) {
      var top = mapBox.t - off, sub = [];
      list.forEach(function (d) {
        var lx = d.x - mapBox.l, ly = d.y - top;
        if (lx > -14 && lx < mapBox.w + 14 && ly > -14 && ly < mapBox.h + 14) sub.push({ i: d.i, lone: d.lone, x: lx, y: ly, lit: d.lit, pale: d.pale, dark: d.dark, fl: d.fl });
      });
      if (sub.length) {
        var main = c; c = mc; c.setTransform(DPR, 0, 0, DPR, 0, 0);
        paint(sub); c.globalAlpha = 1; c = main;
      }
    }
  }

  var filming = false;
  new MutationObserver(function () {
    var now = root.classList.contains("playing");
    if (now !== filming) { filming = now; measure(); }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  var wait = 0;
  function later() { clearTimeout(wait); wait = setTimeout(measure, 120); }
  window.addEventListener("resize", later);
  window.addEventListener("load", later);
  if (document.fonts) document.fonts.ready.then(later);
  if (window.ResizeObserver) new ResizeObserver(later).observe(story);
  later();
  requestAnimationFrame(draw);
})();
