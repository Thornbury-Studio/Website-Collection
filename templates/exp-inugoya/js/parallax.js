// Layered parallax: each [data-speed] element drifts against the scroll by
// its own factor, measured from the centre of the viewport. Off when the
// visitor prefers reduced motion.
const layers = [...document.querySelectorAll('[data-speed]')];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

if (layers.length && !reduce.matches) {
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    request();
  }, { rootMargin: '20% 0px' });
  layers.forEach((el) => io.observe(el.parentElement));

  let ticking = false;
  const update = () => {
    const mid = window.innerHeight / 2;
    layers.forEach((el) => {
      if (!visible.has(el.parentElement)) return;
      const box = el.parentElement.getBoundingClientRect();
      const offset = (box.top + box.height / 2 - mid) * parseFloat(el.dataset.speed);
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
    ticking = false;
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  request();
}
