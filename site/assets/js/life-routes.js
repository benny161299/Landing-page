/* Open service timeline. Links, icons and text work without motion or JS. */
(() => {
  'use strict';
  const axis = document.querySelector('[data-life-routes]');
  if (!axis || !window.IntersectionObserver) return;
  const routes = [...axis.querySelectorAll('.aud-route')];
  const section = axis.closest('#who');
  const wide = matchMedia('(min-width: 840px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const html = document.documentElement;
  const stop = () => reduce.matches || html.classList.contains('asw-stop-animations');
  let visible = false, raf = 0;
  function render() {
    raf = 0;
    if (stop()) { axis.style.removeProperty('--aud-progress'); return; }
    if (!visible || wide.matches) return;
    const region = axis.getBoundingClientRect();
    const front = window.innerHeight * .65;
    const fill = Math.max(0, Math.min(1, (front - region.top - 18) / Math.max(1, region.height - 18)));
    axis.style.setProperty('--aud-progress', fill.toFixed(3));
    for (const route of routes) {
      const y = route.getBoundingClientRect().top + 18;
      if (y <= front && y >= 64) route.classList.add('aud-lit');
    }
  }
  function queue() { if (visible && !raf) raf = requestAnimationFrame(render); }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; queue(); }).observe(axis);
  if (section) new IntersectionObserver(([entry]) => {
    section.toggleAttribute('data-life-in-view', entry.isIntersecting);
  }, { rootMargin: '-72px 0px 0px' }).observe(section);
  const iconObserver = new IntersectionObserver(entries => {
    if (!wide.matches || stop()) return;
    for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add('aud-lit');
  }, { threshold: .45 });
  routes.forEach(route => iconObserver.observe(route));
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  reduce.addEventListener('change', queue);
})();
