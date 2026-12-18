/* Homepage interactions. Every section and service link remains native HTML. */
(() => {
  'use strict';
  const root = document.querySelector('.figma-home #main');
  if (!root) return;
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  function motionOff() {
    if (reduced.matches || html.classList.contains('asw-stop-animations')) return true;
    try { return !!JSON.parse(localStorage.getItem('asw-user-settings'))?.states?.['stop-animations']; }
    catch { return false; }
  }

  const hero = root.querySelector('.fh-hero');
  const phrases = Array.from(hero.querySelectorAll('.fh-phrases > span'));
  let phrase = 0, heroVisible = false, heroTimer = 0;
  function showPhrase(index) {
    phrase = index;
    phrases.forEach((node, i) => node.toggleAttribute('data-active', i === index));
  }
  function syncHero() {
    clearTimeout(heroTimer);
    if (motionOff()) { showPhrase(0); return; }
    if (!heroVisible || document.hidden || phrase >= phrases.length - 1) return;
    heroTimer = setTimeout(() => {
      if (!motionOff() && heroVisible && !document.hidden) { showPhrase(phrase + 1); syncHero(); }
    }, 1700);
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; syncHero(); }, { threshold: .25 }).observe(hero.querySelector('h1'));
  }

  // Keep the explanatory paragraphs in the HTML. Without JS they remain visible.
  const lifeButtons = Array.from(root.querySelectorAll('[data-fh-life-choice]'));
  const lifeItems = Array.from(root.querySelectorAll('[data-fh-life-item]'));
  function chooseLife(index) {
    lifeButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    lifeItems.forEach((item, i) => item.hidden = index !== i);
  }
  chooseLife(0);
  root.querySelector('.fh-life-controls').hidden = false;
  lifeButtons.forEach((button, index) => button.addEventListener('click', () => chooseLife(index)));

  const portrait = root.querySelector('.fh-portrait');
  const photo = portrait.querySelector('img'), photoToggle = portrait.querySelector('button');
  let scrollStarted = false, photoReady = photo.complete, photoManual = false, photoEntered = false;
  function setPortrait(entered) {
    if (portrait.dataset.fhFramed === String(entered)) return;
    if (portrait.hasAttribute('data-fh-framed') && !motionOff()) portrait.dataset.fhSlide = '';
    portrait.dataset.fhFramed = String(entered);
    photoToggle.setAttribute('aria-pressed', String(entered));
  }
  function paintPortrait() {
    if (motionOff()) { if (!photoManual) setPortrait(true); return; }
    if (photoManual || photoEntered) return;
    const box = portrait.getBoundingClientRect(), centre = (box.top + box.bottom) / 2;
    const wide = matchMedia('(min-width: 901px)').matches;
    const middle = centre >= innerHeight * (wide ? .32 : .42) && centre <= innerHeight * .60;
    const upperDesktop = wide && centre < innerHeight * .32 && box.top >= 68 && box.bottom >= innerHeight * .36;
    if (scrollStarted && photoReady && !document.hidden && (middle || upperDesktop)) photoEntered = true;
    setPortrait(photoEntered);
  }
  function photoLoaded() { photoReady = true; schedule(); }
  if (!photoReady) {
    photo.addEventListener('load', photoLoaded, { once: true });
    if (photo.decode) photo.decode().then(photoLoaded, () => {});
  }
  photoToggle.hidden = false;
  photoToggle.addEventListener('click', () => {
    photoManual = true;
    setPortrait(portrait.dataset.fhFramed !== 'true');
  });
  // Scrolling may move one automatic panel. A deliberate choice always takes priority.
  const servicesGrid = root.querySelector('.fh-services-grid');
  const services = Array.from(servicesGrid.querySelectorAll('.fh-service'), card => ({
    card, summary: card.querySelector('summary'), userOwned: false
  }));
  const stackedServices = matchMedia('(max-width: 900px)');
  const autoServices = new Set();
  let serviceScroll = false, serviceBusyUntil = 0;
  function takeService(service) {
    service.userOwned = true;
    autoServices.delete(service);
  }
  services.forEach(service => {
    // Native summary click also covers Enter, Space and assistive technology activation.
    service.summary.addEventListener('click', () => takeService(service));
    service.card.addEventListener('focusin', event => {
      if (event.target.closest('.fh-service-body')) takeService(service);
    });
  });
  function paintServices(still) {
    if (!serviceScroll) return;
    serviceScroll = false;
    if (still || document.hidden || performance.now() < serviceBusyUntil) return;
    const band = servicesGrid.getBoundingClientRect(), h = innerHeight, stacked = stackedServices.matches;
    let next = null;
    if (band.top < h * .68 && band.bottom > 104) {
      if (stacked) {
        for (const service of services) {
          const rect = service.summary.getBoundingClientRect();
          if (rect.top <= h * .62 && rect.bottom > 80) next = service;
        }
      } else {
        const interval = Math.min(108, h * .14);
        next = services[Math.min(services.length - 1, Math.floor((h * .68 - band.top) / interval))];
      }
    }
    const leaving = [];
    for (const service of autoServices) {
      if (service === next || service.card.contains(document.activeElement)) continue;
      if (stacked) {
        const rect = service.card.getBoundingClientRect();
        // Leave still-visible text alone on mobile; collapsing it would yank the next card up the screen.
        if (rect.bottom > 76 && rect.top < h) continue;
      }
      leaving.push(service);
    }
    leaving.forEach(service => {
      autoServices.delete(service);
      if (stacked) service.card.setAttribute('data-fh-offscreen', '');
      service.card.open = false;
      if (stacked) requestAnimationFrame(() => service.card.removeAttribute('data-fh-offscreen'));
    });
    const opening = next && !next.userOwned && !next.card.open && !next.card.contains(document.activeElement);
    if (opening) {
      next.card.open = true;
      autoServices.add(next);
    }
    if (opening || leaving.length) serviceBusyUntil = performance.now() + (opening || !stacked ? 330 : 75);
  }

  const steps = root.querySelector('[data-fh-steps]');
  const stepItems = Array.from(steps.children);
  const chapterLabels = Array.from(root.querySelectorAll('[data-fh-label]'), label => ({
    label,
    // Track the natural position, not the heading's temporarily sticky position on desktop.
    anchor: label.closest('.fh-process-grid') || label
  }));
  let frame = 0;
  function paint() {
    frame = 0;
    paintPortrait();
    const still = motionOff(), height = window.innerHeight;
    paintServices(still);
    const reading = height * .59, rect = steps.getBoundingClientRect();
    const railEnd = still ? rect.bottom : rect.top + clamp((reading - rect.top) / Math.max(1, rect.height)) * rect.height;
    const rings = stepItems.map(step => {
      const icon = step.querySelector('.fh-glyph').getBoundingClientRect();
      const distance = railEnd - (icon.top + icon.height / 2);
      return { reached: still || distance >= 0, progress: still ? 1 : clamp(distance / 76) };
    });
    const chapterGate = height * .76;
    const beforeChapter = chapterLabels.map(({ label, anchor }) => {
      const bounds = anchor.getBoundingClientRect();
      const resetGap = label.hasAttribute('data-fh-before') ? 0 : 8;
      return !still && bounds.top > chapterGate + resetGap;
    });
    steps.style.setProperty('--fh-process-progress', String((railEnd - rect.top) / Math.max(1, rect.height)));
    stepItems.forEach((step, i) => {
      step.toggleAttribute('data-fh-future', !rings[i].reached);
      step.style.setProperty('--fh-step-progress', String(rings[i].progress));
    });
    chapterLabels.forEach(({ label }, i) => label.toggleAttribute('data-fh-before', beforeChapter[i]));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function syncMotion() { syncHero(); schedule(); }
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', () => { if (scrollY > 2) scrollStarted = true; serviceScroll = true; schedule(); }, { passive: true });
  window.addEventListener('storage', event => { if (!event.key || event.key === 'asw-user-settings') syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  document.fonts?.ready.then(schedule);
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(root);
  if (window.MutationObserver) new MutationObserver(syncMotion).observe(html, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  if (reduced.addEventListener) reduced.addEventListener('change', syncMotion);
  else if (reduced.addListener) reduced.addListener(syncMotion);
  paint();

  if (window.IntersectionObserver) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target;
        reveal.unobserve(node);
        if (motionOff() || document.hidden || node.contains(document.activeElement)) continue;
        node.dataset.fhArrive = '';
        setTimeout(() => delete node.dataset.fhArrive, 850);
      }
    }, { threshold: .27, rootMargin: '-75px 0px -14px' });
    root.querySelectorAll('.fh-service summary,.fh-tools .tiles > a').forEach((node, index) => {
      node.style.setProperty('--fh-delay', `${[0,45,75][index % 3]}ms`);
      reveal.observe(node);
    });
  }
})();
