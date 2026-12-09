/* Services page: choose a hair length and every length-priced table shows that column,
   while a band on the salon's own length-chart photo marks where that length ends.
   Without JavaScript the tables simply show all four lengths. */
(() => {
  const options = document.querySelectorAll('input[name="length"]');
  const tables = document.querySelectorAll('.js-length-table');
  const figure = document.getElementById('length-figure');
  const status = document.getElementById('length-status');
  if (!options.length || !tables.length) return;

  // Band edges as a share of the photo's height, matching the lines on the salon's chart.
  const bands = {
    short: { top: 0, bottom: 31.3, name: 'short', where: 'above the chin' },
    medium: { top: 31.3, bottom: 55, name: 'medium', where: 'above the collarbone' },
    long: { top: 55, bottom: 77.5, name: 'long', where: 'below the collarbone' },
    xlong: { top: 77.5, bottom: 100, name: 'extra long', where: 'below the bra line' },
  };
  const band = figure.querySelector('.length-band');

  const apply = key => {
    tables.forEach(table => {
      if (key) table.dataset.length = key;
      else delete table.dataset.length;
      table.querySelectorAll('.len').forEach(cell => cell.classList.toggle('is-chosen', cell.dataset.len === key));
    });

    const chosen = bands[key];
    if (chosen) {
      figure.dataset.length = key;
      band.style.top = `${chosen.top}%`;
      band.style.height = `${chosen.bottom - chosen.top}%`;
      band.querySelector('b').textContent = chosen.name;
      status.textContent = `Showing prices for ${chosen.name} hair, which ends ${chosen.where}.`;
    } else {
      delete figure.dataset.length;
      status.textContent = 'Showing all four lengths side by side.';
    }
  };

  options.forEach(input => input.addEventListener('change', () => apply(input.value)));
  const checked = document.querySelector('input[name="length"]:checked');
  apply(checked ? checked.value : '');

  /* Highlight the category in the jump bar whose section holds the line 45% down the screen.
     Above the first category (or below the last) nothing is highlighted. */
  const links = [...document.querySelectorAll('.jump a')];
  const pairs = links.map(a => [a, document.getElementById(a.hash.slice(1))]).filter(p => p[1]);
  let ticking = false;
  const update = () => {
    ticking = false;
    const line = window.innerHeight * 0.45;
    let current = null;
    pairs.forEach(([a, section]) => {
      const r = section.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) current = a;
    });
    links.forEach(a => a.classList.toggle('is-current', a === current));
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
