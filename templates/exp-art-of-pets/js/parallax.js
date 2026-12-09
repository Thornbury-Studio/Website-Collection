// Layered parallax: photographs drift slower than the page around them.
// Elements opt in with data-speed (negative moves up, positive moves down, in % of height).
// Uses GSAP ScrollTrigger; skipped entirely when the visitor asks for reduced motion.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduce && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  document.querySelectorAll('[data-speed]').forEach((el) => {
    const speed = parseFloat(el.dataset.speed);
    gsap.fromTo(el, { yPercent: -speed }, {
      yPercent: speed,
      ease: 'none',
      scrollTrigger: { trigger: el.closest('[data-parallax]') || el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}
