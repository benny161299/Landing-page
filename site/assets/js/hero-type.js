/* Home only. Leave the complete headline intact, even when the overlay is active. */
(() => {
  'use strict';
  const slot = document.querySelector('[data-hero-type]');
  if (!slot || !window.matchMedia || !window.IntersectionObserver) return;
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const current = slot.querySelector('[data-hero-current]');
  const original = slot.querySelector('.hero-type-static').textContent;
  const phrases = [original, 'בפנסיה שלכם', 'בביטוח שלכם', 'בחיסכון שלכם', 'בעתיד שלכם'].map(s => Array.from(s));
  let index = 0, length = phrases[0].length, deleting = true, visible = false, timer = null;

  function stopped() {
    if (reduced.matches || html.classList.contains('asw-stop-animations')) return true;
    try {
      return Boolean(JSON.parse(localStorage.getItem('asw-user-settings'))?.states?.['stop-animations']);
    } catch { return false; }
  }
  function reset() {
    window.clearTimeout(timer);
    timer = null;
    index = 0;
    length = phrases[0].length;
    deleting = true;
    slot.classList.remove('is-typing');
  }
  function draw() { current.textContent = phrases[index].slice(0, length).join(''); }
  function wait(ms) { timer = window.setTimeout(step, ms); }
  function step() {
    if (stopped() || !visible || document.hidden) { reset(); return; }
    if (deleting) {
      length -= 1;
      draw();
      if (length > 0) { wait(48); return; }
      index = (index % (phrases.length - 1)) + 1;
      deleting = false;
      wait(165);
    } else {
      length += 1;
      draw();
      if (length < phrases[index].length) { wait(66); return; }
      deleting = true;
      wait(1280);
    }
  }
  function sync() {
    if (stopped() || !visible || document.hidden) { reset(); return; }
    if (timer !== null) return;
    draw();
    slot.classList.add('is-typing');
    wait(1450);
  }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(slot);
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['class'] });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
