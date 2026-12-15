/* The morning shift. One dot for each of the 1,664 who went down: you scroll
   down the three shafts with them, the galleries fill, then the screen
   cuts to black. Driven only by the normal scroll. */
(function () {
  "use strict";

  var root = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sec = document.querySelector(".descent");
  var stage = sec.querySelector(".stage"), canvas = sec.querySelector("canvas"), flow = sec.querySelector(".flow");
  var chrome = document.querySelector(".chrome"), lead = sec.querySelector(".lead"), end = sec.querySelector(".end"), clock = sec.querySelector(".hour");
  var c = canvas.getContext("2d");
  // The blast is not shown: nobody saw it. The screen cuts to black, and then a
  // hand is against the glass.
  if (!still) root.classList.add("quiet");
  var cutAt = 0, press = window.PRESS = { on: false, w: 0, hand: 0, lamp: 0 };
  window.DESCENT = function () { return { top: sec.getBoundingClientRect().top + window.scrollY, hold: hold }; };

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function rnd(i, k) { var v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }

  /* ---------- the men ---------- */
  var MEN = 1664, men = [];
  for (var i = 0; i < MEN; i++) {
    var lv = rnd(i, 1);
    men.push({ shaft: i % 3, level: lv < 0.28 ? 0 : lv < 0.6 ? 1 : 2, wait: rnd(i, 2), jx: rnd(i, 3) - 0.5, along: rnd(i, 4) * 2 - 1,
      jy: rnd(i, 5) - 0.5, crowd: (rnd(i, 6) + rnd(i, 7) + rnd(i, 8)) / 1.5 - 1, up: rnd(i, 10), phase: rnd(i, 11) * 6.28 });
  }

  /* one soft lamp, drawn once and stamped many times */
  function sprite(inner, outer, size) {
    var s = document.createElement("canvas"); s.width = s.height = size;
    var g = s.getContext("2d"), f = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    f.addColorStop(0, inner); f.addColorStop(0.28, inner); f.addColorStop(1, outer);
    g.fillStyle = f; g.fillRect(0, 0, size, size);
    return s;
  }
  var lamp = sprite("rgba(255,226,166,1)", "rgba(255,190,100,0)", 32);
  var glow = sprite("rgba(255,184,96,.06)", "rgba(255,150,60,0)", 128);

  /* ---------- the world, measured in pixels down the page ---------- */
  var W = 0, H = 0, DPR = 1, narrow = false, surface = 0, deep = 0, levels = [], shafts = [], hold = 0, total = 0, top = 0;
  function measure() {
    W = root.clientWidth; H = parseFloat(root.style.getPropertyValue("--screen")) || window.innerHeight;
    narrow = W <= 820; DPR = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.75);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    surface = H * 1.14; deep = H * 3;
    levels = [surface + deep * 0.66, surface + deep * 0.83, surface + deep];
    // the words keep the left side, the shafts the right
    shafts = (narrow ? [0.2, 0.5, 0.8] : [0.54, 0.69, 0.84]).map(function (f) { return f * W; });
    hold = levels[2] - H * 0.74;          // the descent stops here and the blast plays
    total = hold + H * 2.35;             // the dark is given time
    sec.style.height = (still ? H * 1.6 : total + H) + "px";
    sec.querySelectorAll("[data-at]").forEach(function (el) {
      var at = el.getAttribute("data-at").split(" ");
      el.style.top = still ? "" : (Number(at[0]) * surface + Number(at[1]) * deep) + "px";
    });
    top = sec.getBoundingClientRect().top + window.scrollY;
  }

  /* ---------- one frame ---------- */
  var wasY = -1;
  function draw(time) {
    requestAnimationFrame(draw);
    var y = window.scrollY, moved = y !== wasY;
    wasY = y;
    if (still) return;                                  // words only, no drawing
    top = sec.getBoundingClientRect().top + y;
    var s = y - top;
    if (s < -H || s > total + H) { if (moved) { root.classList.remove("deep"); root.classList.remove("dusk"); chrome.style.background = ""; } press.on = false; cutAt = 0; root.classList.remove("blackout"); return; }
    var cam = Math.max(0, Math.min(hold, s));
    var t = time / 1000;

    // past the last metre the screen cuts to black, on a short clock of its own
    var q = clamp((s - hold) / (H * 2.1)), cut = q > 0.015;
    if (!cut) cutAt = 0; else if (!cutAt) cutAt = time;
    var since = cut ? time - cutAt : 0, clear = smooth(0.70, 0.90, q);
    // black is held, the lamp comes up, then the hand arrives at the pane
    press.lamp = smooth(1100, 1900, since);
    press.hand = smooth(1350, 2050, since);
    press.w = 1 - clear;
    press.on = cut && clear < 1;
    root.classList.toggle("blackout", cut && clear < 0.5);
    end.style.opacity = 0;
    if (cut) {
      canvas.style.opacity = 0;
      clock.textContent = "06:34";
      clock.parentNode.style.opacity = (0.55 * (1 - clear)).toFixed(3);
      root.classList.toggle("deep", clear < 0.5); root.classList.toggle("dusk", clear < 0.5);
      chrome.style.background = "";
      return;
    }

    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);

    /* No horizon and no edge: as the lights go down the whole screen fades from
       the light of the morning into the dark of the earth, evenly, the way the
       opening fades into night. */
    var ground = surface - cam, fade = smooth(H * 0.95, H * 0.1, ground);
    if (fade > 0.002) {
      var g = c.createLinearGradient(0, ground, 0, ground + H * 2);
      g.addColorStop(0, "#211b16"); g.addColorStop(1, "#0c0a09");
      c.globalAlpha = fade; c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    }
    if (fade > 0.002) {                                                   // the top bar fades with the screen, not in one step
      var mix = function (a, b) { return Math.round(a + (b - a) * fade); }, tone = mix(226, 14) + "," + mix(228, 12) + "," + mix(229, 11);
      chrome.style.background = "linear-gradient(rgba(" + tone + ",.97) 80%, rgba(" + tone + ",0))";
    } else chrome.style.background = "";
    lead.style.opacity = (1 - smooth(0.02, 0.3, fade)).toFixed(3);       // the first line leaves while the screen is still light
    var pale = smooth(0.2, 0.6, fade);

    // the names of the three pits: dark ink on the light, pale on the dark, one fading into the other
    if (ground > 0 && ground < H + 60) {
      c.font = "700 " + (narrow ? 10 : 12) + "px 'Old Standard TT', serif";
      c.textAlign = "center";
      [["rgba(21,18,15,", 1 - pale], ["rgba(236,230,220,", pale]].forEach(function (ink) {
        if (ink[1] < 0.01) return;
        c.fillStyle = ink[0] + (ink[1] * 0.92).toFixed(3) + ")";
        ["FOSSE 4", "FOSSE 3", "FOSSE 2"].forEach(function (name, k) {
          c.fillText(name, shafts[k], ground + (narrow ? 20 : 24) - (narrow ? 58 : 66));
        });
      });
    }
    var crowd = "rgb(" + Math.round(21 + 212 * pale) + "," + Math.round(18 + 207 * pale) + "," + Math.round(15 + 196 * pale) + ")";

    // shafts, galleries, depth
    c.lineWidth = 1;
    c.strokeStyle = "rgba(236,230,220,.16)";
    c.beginPath();
    /* the walls are carved, not laid over each other: where a gallery crosses a shaft the
       two open into one another, so each wall stops at the one it meets */
    var gal = levels.map(function (ly) { return ly - cam; });
    shafts.forEach(function (x) {
      var from = Math.max(0, ground), to = gal[2] - 12;
      if (to <= from) return;
      var y0 = from;
      gal.forEach(function (gy) {
        if (gy - 12 > y0) { var y1 = Math.min(gy - 12, to); if (y1 > y0) { c.moveTo(x - 9, y0); c.lineTo(x - 9, y1); c.moveTo(x + 9, y0); c.lineTo(x + 9, y1); } }
        y0 = Math.max(y0, gy + 12);
      });
    });
    gal.forEach(function (sy) {
      if (sy > -20 && sy < H + 20) {
        var x0 = W * 0.05;
        shafts.forEach(function (x) {
          [sy - 12, sy + 12].forEach(function (yy) { c.moveTo(x0, yy); c.lineTo(x - 9, yy); });
          x0 = x + 9;
        });
        [sy - 12, sy + 12].forEach(function (yy) { c.moveTo(x0, yy); c.lineTo(W * 0.95, yy); });
      }
    });
    c.stroke();
    c.textAlign = "left";
    c.globalAlpha = 1;
    c.font = "italic 400 " + (narrow ? 14 : 17) + "px 'Old Standard TT', serif";
    [100, 200, 300].forEach(function (m) {
      var sy = surface + deep * m / 340 - cam;
      if (sy > ground + 4 && sy > 0 && sy < H) {
        c.fillStyle = "rgba(236,230,220,.55)"; c.fillText(m + " m", narrow ? 10 : 34, sy + 5);
        c.fillStyle = "rgba(236,230,220,.2)"; c.fillRect(narrow ? 52 : 92, sy, narrow ? 14 : 34, 1);
      }
    });
    c.globalAlpha = 1;

    // the men: a crowd on the surface, a lamp each once they are under it
    var head = cam + H * 1.02;
    for (var i = 0; i < MEN; i++) {
      var m = men[i];
      var sx = shafts[m.shaft], ly = levels[m.level] + m.jy * 18;
      var cx = sx + m.crowd * W * (narrow ? 0.14 : 0.11), cy = surface - 4 - m.up * 30;
      var d = still ? ly + H : head - m.wait * H * 0.92, x, wy;
      if (d < surface - H * 0.22) { x = cx; wy = cy; }
      else if (d < surface) { var f = smooth(surface - H * 0.22, surface, d); x = cx + (sx + m.jx * 12 - cx) * f; wy = cy + (surface + 4 - cy) * f; }
      else if (d < ly) { x = sx + m.jx * 14; wy = d; }
      else {
        var side = sx + m.along * W * (narrow ? 0.3 : 0.2);
        side = Math.max(W * 0.06, Math.min(W * 0.94, side));
        var run = clamp((d - ly) / (Math.abs(side - sx) + 1));
        x = sx + (side - sx) * run + m.jx * 10; wy = ly;
      }

      /* the lights never hang still: in a shaft each one drifts up and down at
         its own pace, and in a gallery each one shuffles along it */
      if (d >= surface && d < ly) {
        wy += Math.sin(t * (0.14 + m.up * 0.22) + m.phase) * (20 + m.up * 70);
        wy = Math.max(surface + 6, Math.min(wy, ly - 4, head));
      } else if (d >= ly) x += Math.sin(t * (0.1 + m.up * 0.18) + m.phase) * (8 + m.up * 26);

      var size = narrow ? 6 : 7.5, py = wy - cam;
      if (py < -10 || py > H + 10) continue;
      if (wy < surface) {
        c.globalAlpha = 0.85; c.fillStyle = crowd;
        c.fillRect(x - 1.2, py - 1.2, narrow ? 2 : 2.4, narrow ? 2 : 2.4);
      } else {
        c.globalAlpha = 0.72 + 0.18 * Math.sin(t * 1.6 + m.phase);
        c.drawImage(lamp, x - size / 2, py - size / 2, size, size);
        if (i % 14 === 0) { var halo = narrow ? 24 : 34; c.drawImage(glow, x - halo, py - halo, halo * 2, halo * 2); }
      }
    }
    c.globalAlpha = 1;

    var mins = Math.round(34 * clamp((s - H * 0.3) / (hold - H * 0.3)));
    canvas.style.opacity = 1;
    clock.textContent = "06:" + (mins < 10 ? "0" : "") + mins;
    clock.parentNode.style.opacity = smooth(surface - H * 0.5, surface, cam).toFixed(3);
    root.classList.toggle("deep", fade > 0.5); root.classList.toggle("dusk", fade > 0.5);
  }

  function start() { measure(); wasY = -1; }
  window.addEventListener("resize", start);
  window.addEventListener("load", start);
  if (document.fonts) document.fonts.ready.then(start);
  start();
  requestAnimationFrame(draw);
})();
