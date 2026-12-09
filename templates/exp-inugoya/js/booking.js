// Registration form: checks the required answers, then opens WhatsApp with
// the details written out as one message. Nothing is sent from this page;
// the visitor reviews the message in WhatsApp and presses send.
const form = document.querySelector('[data-booking]');

if (form) {
  const PHONE = '6588323997';
  const error = form.querySelector('.form-error');

  const value = (name) => (form.elements[name]?.value || '').trim();
  const checked = (name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].map((i) => i.value);

  // Walks the questions in page order. A group of checkboxes or radios
  // ([data-required-group]) counts as answered when one is ticked.
  function firstProblem() {
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    for (const el of form.querySelectorAll('[data-required-group], input:not([type=checkbox]):not([type=radio]), select, textarea')) {
      if (el.matches('[data-required-group]')) {
        if (el.querySelector('input:checked')) continue;
        const label = el.querySelector('legend').textContent.replace('*', '').trim();
        return { el: el.querySelector('input'), message: `Please choose an answer for "${label}".` };
      }
      if (!el.checkValidity()) {
        el.setAttribute('aria-invalid', 'true');
        const label = form.querySelector(`label[for="${el.id}"]`).textContent.replace('*', '').trim();
        return { el, message: el.validity.valueMissing ? `Please fill in "${label}".` : `Please check "${label}".` };
      }
    }
    return null;
  }

  function message() {
    const lines = [
      'Hi INUGOYA! I would like to register.',
      '',
      `Service: ${checked('service').join(', ')}`,
      `Dates: ${value('start')}${value('end') ? ` to ${value('end')}` : ''}`,
      '',
      `Owner: ${[value('first'), value('last')].filter(Boolean).join(' ')}`,
      `Phone: ${value('phone')}`,
      `Email: ${value('email')}`,
      `Heard about us: ${checked('heard').join(', ')}${value('heard-other') ? ` (${value('heard-other')})` : ''}`,
      `Number of pets: ${value('pets')}`,
      '',
      `Pet: ${value('pet-name')}, ${value('breed')}, ${checked('gender')[0]}`,
      `Weight: ${value('weight')} | Date of birth: ${value('dob')}`,
      `PALS licence: ${value('licence')} | Microchip: ${value('microchip')}`,
      `Vaccination: ${checked('vaccination')[0]} | Sterilised: ${checked('sterilised')[0]}`,
      `Parasite treatment: ${checked('parasite')[0]}${value('product') ? `, ${value('product')}` : ''}${value('treated') ? ` on ${value('treated')}` : ''}`,
    ];
    if (value('message')) lines.push('', value('message'));
    return lines.join('\n');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const problem = firstProblem();
    if (problem) {
      error.textContent = problem.message;
      problem.el.focus();
      return;
    }
    error.textContent = '';
    window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(message())}`, '_blank', 'noopener');
  });

  // More than one pet: point to the message box for the others.
  const pets = form.elements.pets;
  const petsHint = form.querySelector('[data-pets-hint]');
  pets.addEventListener('change', () => { petsHint.hidden = pets.value === '1'; });
}
