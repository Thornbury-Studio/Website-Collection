// Shop filter: show one kind of product at a time. Without JavaScript all products show.
const bar = document.querySelector('[data-filters]');
if (bar) {
  const buttons = [...bar.querySelectorAll('button')];
  const items = [...document.querySelectorAll('[data-kind]')];
  const status = document.getElementById('filter-status');
  bar.hidden = false;
  buttons.forEach((btn) => btn.addEventListener('click', () => {
    const kind = btn.dataset.show;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    let shown = 0;
    items.forEach((li) => {
      const on = kind === 'all' || li.dataset.kind === kind;
      li.hidden = !on;
      if (on) shown += 1;
    });
    status.textContent = `${shown} product${shown === 1 ? '' : 's'} shown`;
  }));
}
