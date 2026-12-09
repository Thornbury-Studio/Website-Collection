/* Motion: Lenis smooth scroll, layered photo parallax, and the sideways studio film.
   Skipped entirely when reduced motion is asked for or the libraries did not load. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  /* Smooth scroll that keeps native anchors, focus and sticky behaviour */
  if (window.Lenis) {
    var lenis = new window.Lenis({ lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* Parallax: each [data-depth] layer drifts at its own speed while its section crosses the screen */
  document.querySelectorAll('[data-depth]').forEach(function (el) {
    var depth = parseFloat(el.getAttribute('data-depth')) || 0;
    var section = el.closest('section') || el;
    var inHero = section.classList.contains('hero');
    gsap.fromTo(el, { yPercent: inHero ? 0 : depth * 60 }, {
      yPercent: -depth * 100,
      ease: 'none',
      scrollTrigger: { trigger: section, start: inHero ? 'top top' : 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* Studio film: on wide screens the section pins and vertical scroll walks the photos sideways */
  var film = document.querySelector('[data-film]');
  if (film) {
    var track = film.querySelector('.film-track');
    gsap.matchMedia().add('(min-width: 861px)', function () {
      film.classList.add('is-pinned');
      var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      /* Pin below the compact header, which is what shows by the time the film is reached */
      var headerOffset = function () {
        return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h-compact')) || 0;
      };
      var tween = gsap.to(track, {
        x: function () { return -distance(); },
        ease: 'none',
        scrollTrigger: {
          trigger: film,
          start: function () { return 'top ' + headerOffset() + 'px'; },
          /* Half a pixel of scroll per pixel of travel keeps the pinned stretch short */
          end: function () { return '+=' + Math.round(distance() * 0.5); },
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true
        }
      });
      return function () { film.classList.remove('is-pinned'); tween.scrollTrigger.kill(); tween.kill(); gsap.set(track, { clearProps: 'transform' }); };
    });
  }

  /* Images that finish loading late change heights; re-measure once everything is in */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
