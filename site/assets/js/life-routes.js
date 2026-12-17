/* The life-event links are separate choices, not steps. */
(() => {
  'use strict';
  const list = document.querySelector('[data-life-routes]');
  if (!list || !window.IntersectionObserver) return;
  const section = list.closest('#who');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (section) new IntersectionObserver(([entry]) => {
    section.toggleAttribute('data-life-in-view', entry.isIntersecting);
  }, { rootMargin: '-72px 0px 0px' }).observe(section);

  const inView = new IntersectionObserver(entries => {
    if (reduce.matches || document.documentElement.classList.contains('asw-stop-animations')) return;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const route = el.closest('.aud-route');
      if (el.classList.contains('aud-mark')) {
        route.classList.add('aud-lit');
      } else {
        route.classList.add('aud-nudge');
        window.setTimeout(() => route.classList.remove('aud-nudge'), 510);
      }
      inView.unobserve(el);
    }
  }, { threshold: .85, rootMargin: '-80px 0px -90px 0px' });
  list.querySelectorAll('.aud-mark, .aud-action').forEach(el => inView.observe(el));
})();
