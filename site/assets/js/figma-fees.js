/* The illustrative homepage model is separate from the existing full calculator. */
(() => {
  'use strict';
  const host = document.querySelector('[data-fh-fees]');
  if (!host) return;
  const controls = Object.fromEntries(Array.from(host.querySelectorAll('[data-fee-input]'), input => [input.dataset.feeInput, input]));
  const valueLabel = Object.fromEntries(Array.from(host.querySelectorAll('[data-fee-value]'), node => [node.dataset.feeValue, node]));
  const get = name => host.querySelector(`[data-fee-${name}]`);
  const money = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 });
  const format = (name, number) => name === 'amount' ? money.format(number) : name === 'years' ? (number === 1 ? 'שנה אחת' : `${number} שנים`) : `${number.toFixed(2)}%`;
  const reset = get('reset');
  let pending = 0;
  function render(announce = false) {
    const [amount, years, feeA, feeB] = ['amount','years','feeA','feeB'].map(name => controls[name].valueAsNumber);
    const balance = fee => Math.round(amount * ((1 + .04) * (1 - fee / 100)) ** years);
    const a = balance(feeA), b = balance(feeB), diff = b - a;
    const greatest = Math.max(a,b), unit = 2 * 10 ** (Math.floor(Math.log10(greatest)) - 1);
    const limit = Math.ceil(greatest / unit) * unit;
    for (const [name, input] of Object.entries(controls)) {
      const label = format(name, input.valueAsNumber);
      valueLabel[name].textContent = label;
      input.setAttribute('aria-valuetext', label);
    }
    const diffText = money.format(Math.abs(diff));
    const summary = diff === 0 ? 'אין הפרש בין התרחישים' : diff > 0 ? 'יותר בצבירה בתרחיש ב׳' : 'יותר בצבירה בתרחיש א׳';
    get('difference').textContent = diffText;
    get('summary').textContent = summary;
    get('period').textContent = `צבירה משוערת לאחר ${format('years', years)}`;
    for (const [key, fee, value] of [['A',feeA,a],['B',feeB,b]]) {
      host.querySelector(`[data-fee-pct="${key}"]`).textContent = format('feeA', fee);
      host.querySelector(`[data-fee-balance="${key}"]`).textContent = money.format(value);
      host.querySelector(`[data-fee-bar="${key}"]`).style.setProperty('--fh-bar', value / limit);
    }
    get('limit').textContent = money.format(limit);
    if (announce) {
      clearTimeout(pending);
      pending = setTimeout(() => { get('announcement').textContent = `${summary}: ${diffText}`; }, 240);
    }
  }
  // The visible numbers update immediately; announce once after a gesture or key input.
  get('status').removeAttribute('role');
  get('status').removeAttribute('aria-atomic');
  const announce = document.createElement('p');
  announce.className = 'sr'; announce.setAttribute('role','status'); announce.dataset.feeAnnouncement = '';
  host.append(announce);
  for (const input of Object.values(controls)) {
    input.disabled = false;
    input.addEventListener('input', () => render(true));
  }
  reset.disabled = false;
  reset.addEventListener('click', () => {
    for (const input of Object.values(controls)) input.value = input.defaultValue;
    render(true);
  });
  window.addEventListener('pageshow', () => render());
  render();
})();
