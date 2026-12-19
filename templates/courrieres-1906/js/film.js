/* The film. It scrolls the story itself, stops at each scene, tells it in
   captions (and a voice, where one is recorded), and keeps music under it.
   Scrolling by hand cuts the voice at once; when the hand stops, the film
   carries on from the scene on screen. The music follows that scene in either
   direction. The Pause button lets the page go for good. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var root = document.documentElement, SOUND = window.SOUND || { music: {}, voice: {} };

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function glide(p) { return (1 - Math.cos(Math.PI * p)) / 2; }        // never much faster than its average
  function even(p, r) {                    // a long pan: speed up over r, hold one speed, slow down over r
    var v = 1 / (1 - r);
    return p < r ? v * p * p / (2 * r) : p > 1 - r ? 1 - v * (1 - p) * (1 - p) / (2 * r) : v * (p - r / 2);
  }
  function H() { return parseFloat(root.style.getPropertyValue("--screen")) || window.innerHeight; }
  function el(s) { return document.querySelector(s); }
  function top(s) { return el(s).getBoundingClientRect().top + window.scrollY; }
  function tall(s) { return el(s).offsetHeight; }
  function centre(s) { return top(s) + (tall(s) - H()) / 2; }
  function end(s) { return top(s) + Math.max(0, tall(s) - H()); }
  function deep(f, extra) { var d = window.DESCENT(); return d.top + d.hold * f + H() * (extra || 0); }

  /* ---------- the telling ---------- */
  var SHOTS = [
    { at: function () { return 0; }, say: [["open", "Sit with me. This happened in the north of France, in March of 1906."]] },
    { at: function () { return centre("#eve"); }, to: function () { return centre("#eve") + H() * 0.15; }, pan: 13, say: [
      ["eve1", "Three days earlier, a fire had been found deep in the old workings, and a wall was built to hold it in."],
      ["eve2", "One man asked that nobody go down until it was out. He was not listened to."]] },
    { dip: true, at: function () { return deep(0, 0.2); }, to: function () { return deep(0, 0.75); }, pan: 6,
      say: [["down", "At six that Saturday, 1,664 men and boys took a lamp, and went down."]] },
    { at: function () { return deep(0, 0.75); }, to: function () { return deep(0, 1.75); }, pan: 6,
      say: [["pits", "Three pits, joined underground. Some of the boys were fourteen."]] },
    { at: function () { return deep(0, 1.75); }, to: function () { return deep(1, -0.04); }, pan: 4, say: [] },
    { at: function () { return deep(1, 0.12); }, travel: 1, rest: 2.2,
      say: [["blast", "Just after half past six, the dust caught fire."]] },
    { at: function () { return top(".map"); }, travel: 3.5,
      say: [["map", "The flame ran through 110 kilometres of tunnel in less than two minutes."]] },
    { at: function () { return top(".pit"); }, say: [["news", "Up on top, the town heard it. And they ran."]] },
    { at: function () { return centre(".gallery"); }, say: [["shift", "Most of the morning shift was still below."]] },
    { at: function () { return top("#gate"); }, to: function () { return end("#gate"); }, pan: 14, say: [
      ["gate1", "They came to the gate. Wives, mothers, fathers."],
      ["gate2", "Children climbed the walls to see."],
      ["gate3", "And there they stayed, waiting for a name."]] },
    { at: function () { return top("#germans"); }, to: function () { return end("#germans"); }, pan: 9, say: [
      ["help1", "On the twelfth, twenty-five German miners came, with masks to breathe."],
      ["help2", "France and Germany were close to quarrelling. They came anyway."]] },
    { at: function () { return end(".funeral"); }, say: [["snow", "They buried the first of the dead in a snowstorm."]] },
    { dip: true, at: function () { return centre("#below"); }, say: [["below", "Now here is what nobody saw."]] },
    { at: function () { return centre('[data-ch="j3"]'); }, say: [
      ["day3", "Three days after, the searching stopped. Part of the mine was closed to smother the fire."],
      ["day3b", "There were men still alive down there."]] },
    { at: function () { return centre('[data-ch="j8"]'); }, say: [
      ["day8", "They ate oats. They ate a horse. They ate the food their dead friends had carried."]] },
    { at: function () { return centre('[data-ch="j14"]'); }, say: [
      ["day14", "No morning, and no night. Only their hands on the wall, feeling for the way."]] },
    { dip: true, at: function () { return top("#out"); }, to: function () { return end("#out"); }, pan: 8, say: [
      ["out1", "Twenty days. Then thirteen men found their way to a shaft, and someone saw them."],
      ["out2", "The youngest was fourteen."]] },
    { at: function () { return top(".count") - H() * 0.7; }, to: function () { return centre(".count"); }, pan: 7,
      say: [["count", "One thousand and ninety-nine never came home."]] },
    { at: function () { return centre("#j25"); }, say: [["bert", "Five days later, one more came up. Auguste Berthou. Alone."]] },
    { at: function () { return top("#after"); }, to: function () { return end("#after"); }, pan: 14, say: [
      ["after1", "The miners were angry. By the end of March, forty thousand had stopped work."],
      ["after2", "The survivors took a train to Biarritz, by the sea."],
      ["after3", "That July, a law gave workers one day of rest in seven."]] },
    { at: function () { return top("#names"); }, to: function () { return end("#names"); }, pan: 10,
      say: [["names", "Remember them."], ["couplet", "Honoré Couplet was twenty when he came up. He lived to be ninety-one."]] },
    { at: function () { return top("#end"); }, say: [["word", "They called them rescapés. The ones who got away."]] }
  ];

  /* ---------- what is on screen: controls, caption, cinema bars ---------- */
  function make(tag, cls, parent, text) {
    var n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; (parent || document.body).appendChild(n); return n;
  }
  var bars = make("div", "cine"); bars.setAttribute("aria-hidden", "true"); make("i", "", bars); make("i", "", bars);
  var caption = make("p", "caption"); caption.setAttribute("aria-live", "polite");
  var dip = make("div", "dip"); dip.setAttribute("aria-hidden", "true");
  // on the cover, one worded button; once you are past it or have pressed it, small icons top right
  var controls = make("div", "player fresh");
  var go = make("button", "", controls), ear = make("button", "", controls);
  go.type = ear.type = "button";
  var SPEAKER = '<path d="M3 7.5h3l4-3.5v12l-4-3.5H3z"/>', LINE = '<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="';
  var ICON = {
    play: '<path d="M6 3.5l11 6.5-11 6.5z"/>',
    pause: '<path d="M5.5 3.5h3v13h-3zM11.5 3.5h3v13h-3z"/>',
    again: LINE + 'M4.5 10a5.5 5.5 0 1 0 1.9-4.2M5.6 2.4l.5 3.8 3.8-.4"/>',
    loud: SPEAKER + LINE + 'M13 7.4c1.2 1.5 1.2 3.7 0 5.2M15.4 5.2c2.4 2.7 2.4 6.9 0 9.6"/>',
    mute: SPEAKER + LINE + 'M13 7.8l4.4 4.4M17.4 7.8L13 12.2"/>'
  };
  function face(button, icon, label) {
    button.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true">' + ICON[icon] + "</svg><span>" + label + "</span>";
    button.setAttribute("aria-label", label); button.title = label;
  }
  face(ear, "mute", "Turn sound on");
  face(go, "play", "Start");
  make("p", "cue", controls, "or scroll");
  function past() { controls.classList.toggle("away", window.scrollY > window.innerHeight * 0.45); }
  addEventListener("scroll", past, { passive: true }); past();

  // the chapter line along the top of the lower bar; the number is the chapter's first scene
  var PARTS = [["The fire", 0], ["The blast", 2], ["The town", 7], ["Below", 12], ["The way out", 16], ["After", 19]];
  var strip = make("nav", "chapters"), marks = PARTS.map(function (part, k) {
    var b = make("button", "", strip), fill = make("b", "", make("i", "", b)), name = make("span", "", b, part[0]);
    b.type = "button"; b.setAttribute("aria-label", "Go to " + part[0]);
    b.addEventListener("click", function () { jump(k); });
    return { button: b, fill: fill };
  });
  strip.setAttribute("aria-label", "Film chapters");
  // keyboard order: header, the film buttons, the chapter links, then the story
  var railNav = document.querySelector(".rail");
  if (railNav) { railNav.parentNode.insertBefore(controls, railNav); railNav.parentNode.insertBefore(strip, railNav); }

  /* ---------- sound ---------- */
  var muted = true, tracks = {}, ctx = null, unlocked = false, voice = new Audio(), take = 0, voiceId = "";
  voice.preload = "auto";
  Object.keys(SOUND.music).forEach(function (k) {
    var a = new Audio(); a.loop = true; a.preload = "none"; a.src = SOUND.music[k];
    tracks[k] = { a: a, gain: 0, node: null };
  });
  var hasSound = Object.keys(SOUND.music).length + Object.keys(SOUND.voice).length > 0;
  ear.hidden = !hasSound;

  // A phone only starts a sound from inside a tap, and some ignore .volume, so
  // both are arranged on the first press of a button. A page opened from disk
  // cannot route audio, and uses .volume.
  function start(a) { var p = a.play(); if (p) p.catch(function () {}); }
  function unlock() {
    if (ctx && ctx.state === "suspended") ctx.resume();
    if (unlocked || !hasSound) return;
    unlocked = true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC && location.protocol !== "file:") {
      ctx = new AC();
      Object.keys(tracks).forEach(function (k) {
        var t = tracks[k];
        t.node = ctx.createGain(); t.node.gain.value = 0;
        ctx.createMediaElementSource(t.a).connect(t.node); t.node.connect(ctx.destination);
      });
    }
    Object.keys(tracks).forEach(function (k) { start(tracks[k].a); tracks[k].a.pause(); });
    if (SOUND.voice.open) { voice.src = SOUND.voice.open; start(voice); voice.pause(); }
  }

  // which piece belongs to what is on screen
  function zone() {
    var mid = window.scrollY + H() / 2;
    if (window.PRESS && window.PRESS.on) return "";                 // the blackout is silent
    if (mid >= top("#out")) return "after";
    if (mid >= top("#below")) return "below";
    if (mid >= top(".map")) return "town";
    return "above";
  }
  function mix(dt) {
    var here = muted || document.hidden ? "" : zone(), speaking = !voice.paused;
    Object.keys(tracks).forEach(function (k) {
      var t = tracks[k], want = k === here ? (speaking ? 0.24 : 0.7) : 0;
      var step = dt / (want > t.gain ? 2.4 : 1.8);
      t.gain = clamp(t.gain + Math.max(-step, Math.min(step, want - t.gain)));
      if (t.gain <= 0.001) { if (!t.a.paused) t.a.pause(); return; }
      if (t.node) t.node.gain.value = t.gain; else t.a.volume = t.gain;
      if (want > 0 && t.a.paused) start(t.a);
    });
  }
  function hush() {                        // the voice is cut, quickly but not with a click
    var mine = ++take;
    (function down(n) {
      if (mine !== take) return;
      if (n && !voice.paused) { voice.volume = n / 6; setTimeout(function () { down(n - 1); }, 22); } else voice.pause();
    })(5);
  }

  /* ---------- playing ---------- */
  var state = "off", shot = 0, phase = "", began = 0, fromY = 0, toY = 0, took = 0, line = 0, lineEnds = 0, wroteY = 0, started = false;
  var panMs = 0, settle = false, moved = 0, seenY = 0, touching = false, leftShot = -1, leftLine = 0;

  /* The caption is said as it is spoken: each word lights at its moment. The
     other drawings read AIR to move with the sound. */
  var HEARD = window.HEARD || { voice: {}, music: {} }, D36 = "0123456789abcdefghijklmnopqrstuvwxyz";
  var AIR = window.AIR = { voice: 0, music: 0 };
  var words = [], times = [], saying = "", saidAt = 0;
  function show(text, id, now) {
    if (!text) { caption.classList.remove("on"); saying = ""; return; }
    caption.textContent = "";
    var said = make("span", "", caption);      // one box, so the spaces between words survive
    var parts = text.split(" "), heard = HEARD.voice[id];
    words = parts.map(function (w, i) {
      if (i) said.appendChild(document.createTextNode(" "));
      return make("i", "", said, w);
    });
    times = heard && heard.w.length === parts.length ? heard.w : parts.map(function (w, i) { return i / parts.length * reading(text) / 1400; });
    saying = id; saidAt = now;
    caption.classList.add("on");
  }
  function speaking() { return !voice.paused && saying && voiceId === saying; }
  function follow(now, dt) {
    var t = speaking() ? voice.currentTime : (now - saidAt) / 1000;
    words.forEach(function (w, i) { w.classList.toggle("on", times[i] <= t + 0.08); });

    var loud = 0, bed = 0, env;
    if (speaking() && (env = HEARD.voice[saying])) loud = D36.indexOf(env.e.charAt(Math.floor(voice.currentTime * 25))) / 35;
    Object.keys(tracks).forEach(function (k) {
      var tr = tracks[k], e = HEARD.music[k];
      if (e && tr.gain > 0.01 && !tr.a.paused) bed += tr.gain * D36.indexOf(e.charAt(Math.floor(tr.a.currentTime * 10) % e.length)) / 35;
    });
    AIR.voice += (Math.max(0, loud) - AIR.voice) * Math.min(1, dt * 16);
    AIR.music += (Math.max(0, bed) - AIR.music) * Math.min(1, dt * 3);
  }
  function reading(text) { return 1100 + text.length * 62; }
  function speak(now) {
    var s = SHOTS[shot].say;
    if (line >= s.length) { show(""); lineEnds = now; return; }
    var id = s[line][0], text = s[line][1];
    show(text, id, now);
    lineEnds = now + reading(text);
    if (!SOUND.voice[id] || muted) { hush(); return; }
    var mine = ++take;
    // a line that cannot be heard falls back to its reading time, and is silenced so it cannot start late over the next one
    var fail = function () { if (mine === take) { voice.pause(); voiceId = ""; lineEnds = performance.now() + reading(text); } };
    voice.pause(); voice.src = (window.VOICE_URL && window.VOICE_URL[SOUND.voice[id]]) || SOUND.voice[id]; voiceId = id; voice.volume = 1;
    lineEnds = now + 30000;
    voice.onended = function () { if (mine === take) lineEnds = performance.now() + 500; };
    voice.onerror = fail;
    voice.onloadedmetadata = function () {      // the line's end follows its real length
      if (mine === take && isFinite(voice.duration)) lineEnds = Math.min(lineEnds, performance.now() + voice.duration * 1000 + 4500);
    };
    voice.onwaiting = function () {              // it ran dry part way: give it four seconds, then go on without it
      var at = voice.currentTime;
      setTimeout(function () { if (mine === take && !voice.paused && voice.readyState < 3 && voice.currentTime === at) fail(); }, 4000);
    };
    setTimeout(function () { if (mine === take && voice.currentTime < 0.05 && !voice.ended) fail(); }, 4000);   // never started
    var p = voice.play(); if (p) p.catch(fail);
  }
  function put(y) { window.scrollTo(0, y); wroteY = window.scrollY; }
  // the bottom bar is deeper than the top one, so each scene sits a little higher
  function lift(i) { return i ? H() * 0.035 : 0; }
  function startOf(i) { return SHOTS[i].at() + lift(i); }
  function cue(i, now, cut) {
    shot = i;
    var s = SHOTS[i];
    fromY = window.scrollY; toY = startOf(i); wroteY = fromY; began = now; line = -1;
    show("");
    if (s.dip || cut) { phase = "dip"; took = 700; dip.classList.add("on"); }
    else { phase = "travel"; took = 1000 * (s.travel || Math.max(1.4, Math.min(5.5, Math.abs(toY - fromY) / H() * 2.2))); }
  }
  // at the scene: hold, and pan across it if it is wider or taller than the screen
  function arrive(now) {
    var s = SHOTS[shot];
    phase = "hold"; began = now; line = 0;
    fromY = startOf(shot); panMs = s.to ? s.pan * 1000 : 0; settle = false;
    speak(now);
  }
  // pick up where the viewer has stopped, without pulling the page back
  function resume(now) {
    var y = window.scrollY, i = here(), s = SHOTS[i], a = startOf(i), b = s.to ? s.to() + lift(i) : a;
    shot = i; phase = "hold"; began = now; wroteY = y; settle = false; panMs = 0;
    if (i === SHOTS.length - 1 && y > a + H() * 0.15) { finish(); return; }   // reading the credits below
    var done = s.to && b > a ? clamp((y - a) / (b - a)) : 0;
    if (s.to && b > y) { fromY = y; panMs = Math.max(2500, s.pan * 1000 * (1 - done)); }
    else if (!s.to && Math.abs(a - y) < H() * 0.3) { fromY = y; toY = a; settle = true; }
    // the same scene again starts from the sentence that was cut off
    line = i === leftShot ? leftLine : Math.max(0, Math.min(s.say.length - 1, Math.floor(done * s.say.length)));
    speak(now);
  }

  function step(now) {
    var s = SHOTS[shot];
    if (phase === "dip") {
      if (now - began >= took) { put(startOf(shot)); phase = "undip"; began = now; dip.classList.remove("on"); }
    } else if (phase === "undip") {
      if (now - began >= 700) arrive(now);
    } else if (phase === "travel") {
      var p = clamp((now - began) / took);
      put(fromY + (startOf(shot) - fromY) * glide(p));
      if (p === 1) arrive(now);
    } else {
      var panned = 1;
      if (panMs) {
        panned = clamp((now - began) / panMs);
        put(fromY + (s.to() + lift(shot) - fromY) * even(panned, Math.min(0.35, 1400 / panMs)));
      } else if (settle) {
        panned = clamp((now - began) / 1600);
        put(fromY + (toY - fromY) * glide(panned));
      }
      if (line < s.say.length && now >= lineEnds) { line++; speak(now); }
      var told = line >= s.say.length;
      if (told && panned === 1 && now - began >= 1200 + (s.rest || 0) * 1000) {
        if (shot + 1 < SHOTS.length) cue(shot + 1, now); else finish();
      }
    }
  }

  function here() {                                // the scene on screen
    var y = window.scrollY + H() * 0.45, i = 0;
    for (var k = 0; k < SHOTS.length; k++) if (startOf(k) <= y) i = k;
    return i;
  }

  /* Four states. off: the film is not running. playing: it drives the page.
     waiting: the viewer is scrolling, and it starts again when they stop.
     ended: it reached the last scene, and starts again if they go back. */
  function enter() { controls.classList.remove("fresh"); root.classList.add("playing"); face(go, "pause", "Pause the film"); }
  function speaker() { face(ear, muted ? "mute" : "loud", muted ? "Turn sound on" : "Turn sound off"); }
  function play() {
    unlock();
    var first = !started, again = state === "ended" && window.scrollY >= top("#end") - 4;
    if (first && hasSound) { muted = false; speaker(); }
    started = true; state = "playing"; leftShot = -1;
    enter();
    var now = performance.now();
    if (again || (first && window.scrollY < H() * 0.6)) cue(0, now); else resume(now);
  }
  function quiet() {
    dip.classList.remove("on");
    hush(); show("");
  }
  function stop() {                                // the Pause button: the film lets go of the page
    if (state === "off") return;
    state = "off"; quiet();
    root.classList.remove("playing");
    face(go, "play", "Continue the film");
  }
  function finish() {
    state = "ended"; quiet();
    root.classList.remove("playing");
    face(go, "again", "Watch again");
    leftShot = shot; leftLine = SHOTS[shot].say.length;
  }
  function takeover() {                            // the viewer's hand: cut the voice, wait
    moved = performance.now();
    if (state === "playing") {
      leftShot = shot; leftLine = Math.max(0, line);
      state = "waiting"; quiet();
    }
  }

  function mark(p, f) {
    marks.forEach(function (m, k) {
      m.fill.style.transform = "scaleX(" + (k < p ? 1 : k > p ? 0 : f).toFixed(3) + ")";
      m.button.classList.toggle("on", k === p);
      if (k === p) m.button.setAttribute("aria-current", "step"); else m.button.removeAttribute("aria-current");
    });
  }
  var drawn = -1;
  function progress(y) {
    if (y === drawn) return;
    drawn = y;
    var i = here(), p = 0;
    for (var k = 1; k < PARTS.length; k++) if (PARTS[k][1] <= i) p = k;
    var a = startOf(PARTS[p][1]), b = startOf(p + 1 < PARTS.length ? PARTS[p + 1][1] : SHOTS.length - 1);
    mark(p, b > a ? clamp((y - a) / (b - a)) : 0);
  }
  function jump(k) {                        // fade through black to a chapter, and carry on from there
    unlock(); quiet(); enter();
    state = "playing"; leftShot = -1;
    mark(k, 0);
    cue(PARTS[k][1], performance.now(), true);
  }

  go.addEventListener("click", function () { if (state === "playing" || state === "waiting") stop(); else play(); });
  ear.addEventListener("click", function () {
    unlock();
    muted = !muted; speaker();
    if (muted) { hush(); if (state === "playing") lineEnds = performance.now() + 2500; }
  });

  // any hand on the page takes over from the film
  function mine(e) { return e.target && e.target.closest && e.target.closest(".player, .chapters"); }
  // A twitch of the wheel or a resting finger is not the viewer's hand: it takes about 30 px of
  // movement inside a third of a second. A real wheel click is 100 px, so it still takes over at once.
  var nudge = 0, nudgeAt = 0;
  window.addEventListener("wheel", function (e) {
    if (mine(e)) return;
    var t = performance.now(), d = (Math.abs(e.deltaY) + Math.abs(e.deltaX)) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H() : 1);
    if (t - nudgeAt > 350) nudge = 0;
    nudgeAt = t; nudge += d;
    if (nudge >= 30) takeover();
  }, { passive: true });
  // a tap does not stop the voice; a finger that moves does
  var touchX = 0, touchY = 0;
  window.addEventListener("touchstart", function (e) {
    if (mine(e)) return;
    var f = e.touches[0]; touchX = f ? f.clientX : 0; touchY = f ? f.clientY : 0;
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    var f = e.touches[0];
    if (!f || touching || mine(e)) return;
    if (Math.abs(f.clientX - touchX) + Math.abs(f.clientY - touchY) > 12) { touching = true; takeover(); }
  }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (n) {
    window.addEventListener(n, function () { touching = false; moved = performance.now(); }, { passive: true });
  });
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") stop();
    else if (/^(Arrow|Page|Home|End| )/.test(e.key) && !(e.key === " " && mine(e))) takeover();
  });
  window.addEventListener("resize", function () { drawn = -1; takeover(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stop(); Object.keys(tracks).forEach(function (k) { tracks[k].gain = 0; tracks[k].a.pause(); }); } });

  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    var y = window.scrollY;
    if (y !== seenY) { seenY = y; if (state !== "playing") moved = now; }
    // dragging the scrollbar or following a link sends no wheel, only a new position
    if (state === "playing" && phase !== "dip" && Math.abs(y - wroteY) > 40) takeover();
    // after the end, only going back up starts it again, so the credits can be read
    else if (state === "ended" && y < wroteY - H() * 0.5) { state = "waiting"; moved = now; enter(); }
    if (state === "playing") step(now);
    else if (state === "waiting" && !touching && now - moved > 1000) { state = "playing"; resume(now); }
    if (state === "playing" || state === "waiting") progress(window.scrollY);
    mix(dt);
    follow(now, dt);
  }
  requestAnimationFrame(frame);
  window.FILM = { shots: SHOTS, state: function () {
    var gains = {}; Object.keys(tracks).forEach(function (k) { gains[k] = +tracks[k].gain.toFixed(3); });
    return { playing: state === "playing", mode: state, shot: shot, phase: phase, line: line, gains: gains };
  } };
})();
