// "A day at INUGOYA": as each timetable row reaches the middle of the screen
// it becomes the current hour, and the sky panel follows the clock from
// morning light to lights out. Every row stays readable without JavaScript.
const day = document.querySelector('[data-day]');

if (day) {
  const rows = [...day.querySelectorAll('.day__list li')];
  const nowTime = day.querySelector('.day__now time');
  const nowText = day.querySelector('.day__now span');

  // Sky colours by hour of day: [hour, background, text, sun, glow].
  const skies = [
    [8, '#f3e2c6', '#0d0c0b', '#fff6df', 'rgba(255, 228, 170, 0.75)'],
    [12, '#eee6dd', '#0d0c0b', '#fffaf0', 'rgba(255, 244, 214, 0.9)'],
    [16, '#e6cfc2', '#0d0c0b', '#ffd9a8', 'rgba(255, 190, 120, 0.75)'],
    [18, '#7a4b4b', '#ffffff', '#ffc38a', 'rgba(255, 170, 110, 0.6)'],
    [20, '#141210', '#ffffff', '#e9e4dc', 'rgba(233, 228, 220, 0.25)'],
  ];

  const skyFor = (hour) => skies.reduce((pick, s) => (hour >= s[0] ? s : pick), skies[0]);

  function setHour(row) {
    rows.forEach((r) => r.classList.toggle('is-active', r === row));
    const hour = parseFloat(row.dataset.hour);
    const [, bg, ink, sun, glow] = skyFor(hour);
    day.style.setProperty('--sky', bg);
    day.style.setProperty('--sky-ink', ink);
    day.style.setProperty('--sun', sun);
    day.style.setProperty('--glow', glow);
    // Sun travels a low arc from 8:00 (left) to 20:00 (right, below the horizon line).
    const t = Math.min(Math.max((hour - 8) / 12, 0), 1);
    day.style.setProperty('--sun-x', `calc(${(t * 100).toFixed(1)}% - ${(t * 44).toFixed(0)}px)`);
    day.style.setProperty('--sun-y', `${(t === 1 ? 92 : 70 - Math.sin(t * Math.PI) * 50).toFixed(1)}%`);
    nowTime.textContent = row.querySelector('time').textContent;
    nowTime.setAttribute('datetime', row.querySelector('time').getAttribute('datetime'));
    nowText.textContent = row.querySelector('span').textContent;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setHour(e.target); });
  }, { rootMargin: '-40% 0px -45% 0px' });
  rows.forEach((r) => io.observe(r));
  setHour(rows[0]);
}
