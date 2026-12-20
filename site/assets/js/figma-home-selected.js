/* Motion for the selected homepage design. Static content is always present. */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.fh-hero');
  const phrases = Array.from(hero.querySelectorAll('.fh-phrases > span'));
  // Only primary section headings. Exclude card titles, the reviews inside the banner,
  // the trust items, and headings in the shared header and footer.
  const headings = Array.from(document.querySelectorAll(
    '#quiz-h, #svc-h, #how-h, #who-h, #about-h, #rev-h, #tools-h, #home-faq-h, #home-h'
  ));
  let motionAllowed = false;
  let heroVisible = true;
  let active = 0;
  let timer = 0;

  function savedStop() {
    try {
      const saved = JSON.parse(localStorage.getItem('asw-user-settings'));
      return Boolean(saved && saved.states && saved.states['stop-animations']);
    } catch (_) { return false; }
  }

  function setPhrase(next, animate) {
    phrases[active].removeAttribute('data-entering');
    phrases[active].removeAttribute('data-active');
    active = next;
    phrases[active].setAttribute('data-active', '');
    if (animate) phrases[active].setAttribute('data-entering', '');
  }

  function schedulePhrase() {
    clearTimeout(timer);
    timer = 0;
    if (!motionAllowed || !heroVisible || document.hidden || hero.matches(':focus-within')) return;
    timer = setTimeout(function () {
      setPhrase((active + 1) % phrases.length, true);
      schedulePhrase();
    }, 2900);
  }

  // Split only text nodes, keeping spaces, inline markup, SVGs and the original heading title.
  function revealHeading(heading) {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return /\S/.test(node.data) && !node.parentElement.closest('svg, [aria-hidden="true"]')
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    // The reviews title is a column flexbox for its decorative rule and text.
    // Keep the text as one flex child so words stay on the same line.
    if (heading.id === 'rev-h') {
      const text = document.createElement('span');
      text.append(...heading.childNodes);
      heading.append(text);
    }
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let wordIndex = 0;
    nodes.forEach(function (node) {
      const children = document.createDocumentFragment();
      node.data.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (!/\S/.test(part)) { children.append(part); return; }
        const word = document.createElement('span');
        word.className = 'fh-heading-word';
        word.style.setProperty('--fh-word-index', wordIndex++);
        word.textContent = part;
        children.append(word);
      });
      node.replaceWith(children);
    });
    heading.setAttribute('data-fh-heading-reveal', '');
  }

  if ('IntersectionObserver' in window) {
    const entries = new IntersectionObserver(function (items) {
      items.forEach(function (item) {
        if (!item.isIntersecting) return;
        entries.unobserve(item.target);
        // Reveal once only, and never replay when motion is re-enabled.
        if (motionAllowed) revealHeading(item.target);
      });
    }, { rootMargin: '0px 0px -13% 0px', threshold: 0.08 });
    headings.forEach(function (heading) { entries.observe(heading); });
    new IntersectionObserver(function ([entry]) {
      heroVisible = entry.isIntersecting;
      schedulePhrase();
    }).observe(phrases[0].parentElement);
  }

  function syncMotion() {
    const allowed = !reduced.matches && !root.classList.contains('asw-stop-animations') && !savedStop();
    if (motionAllowed !== allowed) {
      motionAllowed = allowed;
      if (!motionAllowed) {
        setPhrase(0, false);
        headings.forEach(function (heading) { heading.removeAttribute('data-fh-heading-reveal'); });
      }
      schedulePhrase();
    }
  }

  if (reduced.addEventListener) reduced.addEventListener('change', syncMotion);
  else if (reduced.addListener) reduced.addListener(syncMotion);
  new MutationObserver(syncMotion).observe(root, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('storage', function (event) {
    if (!event.key || event.key === 'asw-user-settings') syncMotion();
  });
  document.addEventListener('visibilitychange', schedulePhrase);
  hero.addEventListener('focusin', schedulePhrase);
  hero.addEventListener('focusout', function () { setTimeout(schedulePhrase, 0); });
  syncMotion();
})();
