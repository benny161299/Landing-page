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
  const heroControls = hero.querySelector('.fh-hero-controls');
  const phrases = Array.from(hero.querySelectorAll('.fh-phrases > span'));
  const phrasesControls = Array.from(heroControls.querySelectorAll('[data-phrase]'));
  const heroPause = heroControls.querySelector('[data-hero-pause]');
  let currentPhrase = 0, heroVisible = false, paused = false, heroTimer = 0;
  function showPhrase(index) {
    currentPhrase = index;
    phrases.forEach((phrase, i) => phrase.dataset.active = String(i === index));
    phrasesControls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  function syncHero() {
    clearTimeout(heroTimer);
    const still = motionOff();
    heroPause.hidden = still || !window.IntersectionObserver;
    heroPause.setAttribute('aria-label', paused ? 'הפעלת החלפת הכותרת' : 'השהיית החלפת הכותרת');
    heroPause.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
    if (still || !heroVisible || paused || document.hidden) return;
    heroTimer = setTimeout(() => { showPhrase((currentPhrase + 1) % phrases.length); syncHero(); }, 4200);
  }
  heroControls.hidden = false;
  phrasesControls.forEach((button, index) => button.addEventListener('click', () => { paused = true; showPhrase(index); syncHero(); }));
  heroPause.addEventListener('click', () => { paused = !paused; syncHero(); });
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; syncHero(); }).observe(hero.querySelector('h1'));
  }
  syncHero();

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

  const reviewGroup = root.querySelector('.fh-review-items');
  const reviewItems = Array.from(reviewGroup.children);
  const reviewCounter = root.querySelector('[data-fh-review-count]');
  let review = 0;
  function showReview() {
    reviewItems.forEach((item, index) => item.hidden = index !== review);
    reviewCounter.textContent = `${review + 1} מתוך ${reviewItems.length}`;
  }
  reviewGroup.dataset.fhEnhanced = '';
  root.querySelector('.fh-review-controls').hidden = false;
  root.querySelectorAll('[data-fh-review]').forEach(button => button.addEventListener('click', () => {
    review = (review + Number(button.dataset.fhReview) + reviewItems.length) % reviewItems.length;
    showReview();
  }));
  showReview();

  const thread = root.querySelector('[data-fh-thread]');
  const threadStart = root.querySelector('[data-fh-thread-start]');
  const threadEnd = root.querySelector('[data-fh-thread-end]');
  const path = thread.querySelector('path'), tip = thread.querySelector('circle'), finish = thread.querySelector('rect');
  const steps = root.querySelector('[data-fh-steps]');
  const stepItems = Array.from(steps.children);
  let threadLength = 0, rootPage = 0, threadY1 = 0, threadY2 = 0, frame = 0, needsMeasure = true;
  function measureThread() {
    const origin = root.getBoundingClientRect(), from = threadStart.getBoundingClientRect(), to = threadEnd.getBoundingClientRect();
    rootPage = origin.top + scrollY;
    const x1 = Math.round(from.left + from.width / 2 - origin.left);
    threadY1 = Math.round(from.top + from.height / 2 - origin.top);
    const x2 = Math.round(to.right - origin.left - 5);
    threadY2 = Math.round(to.top - origin.top);
    const gutter = origin.width < 640 ? 9 : 18, r = origin.width < 640 ? 10 : 18;
    path.setAttribute('d', `M${x1} ${threadY1} H${gutter + r} Q${gutter} ${threadY1} ${gutter} ${threadY1 + r} V${threadY2 - r} Q${gutter} ${threadY2} ${gutter + r} ${threadY2} H${x2}`);
    thread.style.setProperty('--fh-thread-height', `${threadY2 + 7}px`);
    thread.dataset.ready = '';
    finish.setAttribute('transform', `translate(${x2} ${threadY2}) rotate(45)`);
    threadLength = path.getTotalLength();
  }
  function paint() {
    frame = 0;
    if (needsMeasure) { needsMeasure = false; measureThread(); }
    const still = motionOff(), height = window.innerHeight, relativeScroll = window.scrollY - rootPage;
    const progress = still ? 1 : clamp((height * .95 - threadY1 + relativeScroll) / Math.max(1, threadY2 - threadY1 + height * .31));
    thread.style.setProperty('--fh-thread-offset', String(1 - progress));
    finish.style.opacity = String(clamp((progress - .94) / .06));
    const tracing = progress > 0 && progress < 1 && !still;
    tip.style.opacity = tracing ? String(Math.min(1, progress * 25, (1 - progress) * 25)) : '0';
    if (tracing) {
      const point = path.getPointAtLength(threadLength * progress);
      tip.setAttribute('cx', point.x);
      tip.setAttribute('cy', point.y);
    }
    const reading = height * .59, rect = steps.getBoundingClientRect();
    const process = still ? 1 : clamp((reading - rect.top) / Math.max(1, rect.height));
    const pending = stepItems.map(step => !still && step.getBoundingClientRect().top + 49 > reading);
    steps.style.setProperty('--fh-process-progress', String(process));
    stepItems.forEach((step, i) => step.toggleAttribute('data-fh-future', pending[i]));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function remeasure() { needsMeasure = true; schedule(); }
  function syncMotion() { syncHero(); remeasure(); }
  window.addEventListener('resize', remeasure);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('storage', event => { if (!event.key || event.key === 'asw-user-settings') syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  document.fonts?.ready.then(remeasure);
  if (window.ResizeObserver) new ResizeObserver(remeasure).observe(root);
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
    root.querySelectorAll('.fh-service summary,.fh-step-meta,.fh-tools .tiles > a').forEach((node, index) => {
      node.style.setProperty('--fh-delay', `${[0,45,75][index % 3]}ms`);
      reveal.observe(node);
    });
  }
})();
