// "A day at INUGOYA": as each timetable row reaches the middle of the screen
// it is highlighted, and the photo beside the list crossfades to a picture of
// that part of the day (data-photo on the row). The list reads in full
// without JavaScript; under reduced motion the photo swaps without a fade.
const day = document.querySelector('[data-day]');

if (day) {
  const rows = [...day.querySelectorAll('.day__list li')];
  const [front, back] = day.querySelectorAll('.day__photo img');
  let shown = front;
  let hidden = back;
  let wanted = front.getAttribute('src');

  // Warm the cache once the section is close, so swaps never show a blank frame.
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    new Set(rows.map((r) => r.dataset.photo)).forEach((src) => { new Image().src = src; });
    obs.disconnect();
  }, { rootMargin: '50% 0px' }).observe(day);

  async function showPhoto(src) {
    wanted = src;
    if (shown.getAttribute('src') === src) return;
    hidden.src = src;
    try { await hidden.decode(); } catch { /* show it anyway */ }
    if (wanted !== src) return; // a later row took over while this one loaded
    hidden.classList.add('is-shown');
    shown.classList.remove('is-shown');
    [shown, hidden] = [hidden, shown];
  }

  function setActive(row) {
    rows.forEach((r) => r.classList.toggle('is-active', r === row));
    showPhoto(row.dataset.photo);
  }

  // While the section is on screen, the row nearest the screen's centre is "now".
  const mid = () => window.innerHeight / 2;
  const distance = (r) => { const b = r.getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - mid()); };
  let onScreen = false;
  let ticking = false;
  const update = () => {
    ticking = false;
    const nearest = rows.reduce((best, r) => (distance(r) < distance(best) ? r : best));
    if (!nearest.classList.contains('is-active')) setActive(nearest);
  };
  const request = () => { if (onScreen && !ticking) { ticking = true; requestAnimationFrame(update); } };
  new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; request(); }).observe(day);
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  rows[0].classList.add('is-active');
}
