import { ScrollTrigger } from "../vendor/gsap/ScrollTrigger.js";

var wide = window.matchMedia("(min-width: 761px)");

// Desktop: the home film is run by the scroll, so the page's general film loader must not start it.
export function reelPrep(root, offs, opts) {
  var el = root.querySelector("[data-reel]");
  if (!el || (opts && opts.reduced) || !wide.matches) return;
  var pic = el.querySelector("[data-film]");
  if (!pic) return;
  pic.removeAttribute("data-film");
  pic.setAttribute("data-reel-film", "");
  offs.push(function () {
    pic.removeAttribute("data-reel-film");
    pic.setAttribute("data-film", "");
  });
}

// The film sits under the headline as a strip, held on its still. Scrolling opens it to a full window and starts it.
export function reel(root, offs, opts) {
  var el = root.querySelector("[data-reel]");
  if (!el || (opts && opts.reduced) || !wide.matches) return;
  var stage = el.querySelector(".v-reel-stage");
  var win = el.querySelector(".v-reel-win");
  var pic = el.querySelector("[data-reel-film]");
  var v = pic && pic.querySelector("video");
  if (!stage || !win) return;

  var html = document.documentElement;
  var conn = navigator.connection || {};
  var lean = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
  var last = -1;
  var open = false;
  var seen = true;

  function fetched() {
    if (!v || lean || v.getAttribute("data-fetched")) return;
    v.setAttribute("data-fetched", "1");
    v.preload = "auto";
    v.load();
  }

  function play() {
    if (!v || lean) return;
    fetched();
    v.muted = true;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  function run(want) {
    if (!v || want === open) return;
    open = want;
    if (want) {
      try { v.currentTime = 0; } catch (err) { void err; }
      if (seen) play();
    } else {
      v.pause();
      pic.classList.remove("is-playing");
    }
  }

  function onPlaying() {
    if (open) pic.classList.add("is-playing");
  }

  function set(p) {
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    el.style.setProperty("--p", p.toFixed(4));
    run(p > 0.12);
  }

  function top() {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function stick() {
    return parseFloat(getComputedStyle(stage).top) || 0;
  }

  // How much of the window is hidden above and below the strip while it is closed.
  // The strip is cut a little above the middle, where the still is fullest.
  function measure() {
    var h = win.offsetHeight;
    var gap = Math.round(window.innerHeight * 0.05);
    var strip = Math.max(140, Math.min(h, window.innerHeight - top() - gap));
    var above = Math.max(0, Math.min(h - strip, h * 0.4 - strip / 2));
    el.style.setProperty("--ct", above.toFixed(1) + "px");
    el.style.setProperty("--cb", Math.max(0, h - strip - above).toFixed(1) + "px");
  }

  html.classList.add("v-reel-on");
  measure();
  set(0);

  var wait = 0;
  if (v) {
    v.addEventListener("playing", onPlaying);
    wait = window.setTimeout(fetched, 1200);
  }

  var st = ScrollTrigger.create({
    trigger: el,
    start: 0,
    end: function () { return Math.max(1, top() - stick()); },
    invalidateOnRefresh: true,
    onUpdate: function (self) { set(self.progress); },
    onRefresh: function (self) { measure(); set(self.progress); },
  });

  var io = new IntersectionObserver(function (entries) {
    seen = entries[0].isIntersecting;
    if (!v) return;
    if (!seen) v.pause();
    else if (open) play();
  }, { threshold: 0.02 });
  io.observe(el);

  offs.push(function () {
    st.kill();
    io.disconnect();
    window.clearTimeout(wait);
    if (v) {
      v.removeEventListener("playing", onPlaying);
      v.pause();
    }
    if (pic) pic.classList.remove("is-playing");
    html.classList.remove("v-reel-on");
    el.style.removeProperty("--p");
    el.style.removeProperty("--ct");
    el.style.removeProperty("--cb");
  });
}

// Questions: a link to one question opens it.
export function asked(root, offs) {
  var list = root.querySelector("[data-asked]");
  if (!list) return;

  function go() {
    var id = (location.hash || "").slice(1);
    if (!id) return;
    var d = document.getElementById(id);
    if (d && d.tagName === "DETAILS" && list.contains(d)) d.open = true;
  }

  go();
  window.addEventListener("hashchange", go);
  offs.push(function () { window.removeEventListener("hashchange", go); });
}
