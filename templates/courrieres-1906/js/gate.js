/* The door. Holds the page back until everything it needs is in: the fonts,
   every photograph, the hand, and all the recordings. Then the lamp flares,
   the two halves part, and the cover comes up. It never waits for ever: after
   twelve seconds without the last piece it opens anyway, and the rest keeps coming in. Loaded last. */
(function () {
  "use strict";
  var root = document.documentElement, gate = document.getElementById("door");
  if (!gate) { root.classList.remove("loading"); return; }

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var begun = performance.now(), MIN = still ? 0 : 1800, CAP = 12000;
  var total = 0, done = 0, shown = 0, opened = false;

  // keep the page out of reach (and out of the tab order) until it opens
  var held = [].slice.call(document.body.children).filter(function (n) { return n !== gate && n.tagName !== "SCRIPT"; });
  held.forEach(function (n) { n.setAttribute("inert", ""); });
  window.scrollTo(0, 0);

  function job(p) {
    var once = false;
    function fin() { if (!once) { once = true; done++; } }
    total++;
    Promise.resolve(p).then(fin, fin);
  }

  // the window itself, and the type
  job(new Promise(function (ok) { if (document.readyState === "complete") ok(); else window.addEventListener("load", ok, { once: true }); }));
  if (document.fonts && document.fonts.load) {
    job(Promise.all(['400 1em "Old Standard TT"', 'italic 400 1em "Old Standard TT"', '700 1em "Old Standard TT"']
      .map(function (f) { return document.fonts.load(f); })));
  }

  // every photograph, decoded, so nothing arrives late while the viewer scrolls
  var seen = {};
  [].forEach.call(document.images, function (im) {
    var src = im.currentSrc || im.src;
    if (!src || seen[src]) return;
    seen[src] = 1;
    job(new Promise(function (ok) {
      var i = new Image();
      i.onload = function () { if (i.decode) i.decode().then(ok, ok); else ok(); };
      i.onerror = ok;
      i.src = src;
    }));
  });

  // the hand: site.js says when both clips can play
  job(new Promise(function (ok) {
    var n = 0;
    (function look() {
      if (root.dataset.hand === "ready" || root.classList.contains("nogl") || ++n > 200) ok(); else setTimeout(look, 100);
    })();
  }));

  // the music and the voice. A page opened from a folder cannot fetch them, and just goes on.
  var S = window.SOUND || { music: {}, voice: {} };
  // The voice lines are kept in memory as blobs (window.VOICE_URL, path -> blob address), so the
  // film never waits on the network for a sentence. The film uses the plain path until one is in.
  var voicePaths = Object.keys(S.voice).map(function (k) { return S.voice[k]; });
  var urls = Object.keys(S.music).map(function (k) { return S.music[k]; }).concat(voicePaths);
  window.VOICE_URL = window.VOICE_URL || {};
  if (window.fetch && location.protocol !== "file:") {
    var queue = urls.slice(), active = 0;
    total += queue.length;
    (function pump() {
      while (active < 5 && queue.length) {
        active++;
        (function (u) {
          var isVoice = voicePaths.indexOf(u) > -1;
          fetch(u).then(function (r) { return r.ok ? (isVoice ? r.blob() : r.arrayBuffer()) : null; })
            .then(function (b) { if (b && isVoice && window.URL && URL.createObjectURL) window.VOICE_URL[u] = URL.createObjectURL(b); })
            .catch(function () {}).then(function () { active--; done++; pump(); });
        })(queue.shift());
      }
    })();
  }

  function open() {
    if (opened) return;
    opened = true;
    window.scrollTo(0, 0);
    gate.classList.add("lit");
    setTimeout(function () {
      gate.classList.add("open");
      root.classList.remove("loading");
      root.classList.add("opened");
      held.forEach(function (n) { n.removeAttribute("inert"); });
      setTimeout(function () { gate.remove(); }, still ? 20 : 1500);
    }, still ? 0 : 520);
  }

  (function tick() {
    var target = total ? done / total : 1, age = performance.now() - begun;
    shown += (target - shown) * 0.09;
    if (target === 1 && shown > 0.99) shown = 1;
    gate.style.setProperty("--p", shown.toFixed(3));
    if ((shown >= 1 && age >= MIN) || age > CAP) { gate.style.setProperty("--p", "1"); open(); return; }
    requestAnimationFrame(tick);
  })();
})();
