/* Home services: a brief entrance for the category dash and first few rows. */
(() => {
  'use strict';
  const section = document.querySelector('#services');
  if (!section || !window.IntersectionObserver || !window.matchMedia) return;
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stopClass = 'asw-stop-animations';

  function stopped() {
    if (reduced.matches || html.classList.contains(stopClass)) return true;
    try {
      return Boolean(JSON.parse(localStorage.getItem('asw-user-settings'))?.states?.['stop-animations']);
    } catch { return false; }
  }

  const visible = new IntersectionObserver(entries => {
    const skip = stopped() || document.hidden;
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .55) continue;
      const node = entry.target;
      visible.unobserve(node);
      if (skip || node.matches(':focus-visible')) continue;
      node.setAttribute('data-svc-entrance', '');
      // Keep the animation one-shot, including after a motion setting changes.
      const end = () => node.removeAttribute('data-svc-entrance');
      node.addEventListener('animationend', end, { once: true });
      node.addEventListener('animationcancel', end, { once: true });
      window.setTimeout(end, 450);
    }
  }, { threshold: .55, rootMargin: '-76px 0px -22px' });

  section.querySelectorAll('.svc-group').forEach(group => {
    const heading = group.querySelector('.svc-cat');
    if (heading) visible.observe(heading);
    Array.from(group.querySelectorAll('.svc > a')).slice(0, 3).forEach(row => visible.observe(row));
  });
})();
