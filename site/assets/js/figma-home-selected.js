/* Homepage motion. All text and controls are present in the source and work without it. */
(() => {
  'use strict';

  const root = document.documentElement;
  const hero = document.querySelector('.fh-hero');
  const phrases = [...hero.querySelectorAll('.fh-phrases > span')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forcedColors = matchMedia('(forced-colors: active)');
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = 'cubic-bezier(.22,.8,.25,1)';
  let motionAllowed = false;
  let heroVisible = true;
  let active = 0;
  let timer = 0;

  function savedStop() {
    try { return Boolean(JSON.parse(localStorage.getItem('asw-user-settings'))?.states?.['stop-animations']); }
    catch (_) { return false; }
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
    if (!motionAllowed || !heroVisible || document.hidden || hero.matches(':focus-within')) return;
    timer = setTimeout(() => {
      setPhrase((active + 1) % phrases.length, true);
      schedulePhrase();
    }, 1700);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.intersectionRatio >= .25;
      schedulePhrase();
    }, { threshold: .25 }).observe(hero.querySelector('h1'));
  }


  // Auto-open once. An explicit open or close wins over later scrolling.
  // Without JS these are still ordinary native disclosures.
  const services = [...document.querySelectorAll('.fh-service')].map(card => ({
    card, summary: card.querySelector('summary'), autoHandled: false, inkTimer: 0
  }));
  const stackedServices = matchMedia('(max-width: 860px)');
  let serviceFrame = 0;
  let lastServiceScroll = scrollY;

  function finishInk(service) {
    clearTimeout(service.inkTimer);
    service.card.removeAttribute('data-fh-ink');
  }

  function openService(service) {
    service.autoHandled = true;
    if (service.card.open) return;
    if (motionAllowed) {
      service.card.setAttribute('data-fh-ink', '');
      service.inkTimer = setTimeout(() => finishInk(service), 1050);
    }
    service.card.open = true;
  }

  services.forEach(service => {
    service.summary.addEventListener('click', event => {
      event.preventDefault();
      if (!service.card.open) { openService(service); return; }
      service.autoHandled = true;
      finishInk(service);
      service.card.open = false;
    });
    service.card.addEventListener('focusin', event => {
      if (event.target !== service.summary && !service.summary.contains(event.target)) {
        // A fast tab to a service link must not land on visually hidden content.
        finishInk(service);
      }
    });
  });

  function checkServiceScroll() {
    if (serviceFrame) return;
    serviceFrame = requestAnimationFrame(() => {
      serviceFrame = 0;
      const current = scrollY;
      if (current === lastServiceScroll) return;
      lastServiceScroll = current;
      if (current < 1 || document.hidden) return;
      const trigger = innerHeight * (stackedServices.matches ? .52 : .78);
      const arriving = services.filter(({ card, autoHandled }) => !autoHandled && !card.open && card.getBoundingClientRect().top + 24 <= trigger);
      arriving.forEach(openService);
    });
  }

  // Keep the original markup, spacing and accessible heading names, including inline SVGs.
  function splitWords(heading) {
    if (heading.id === 'rev-h') {
      // This heading is a column flexbox; keep all its words in one flex child.
      const text = document.createElement('span');
      text.append(...heading.childNodes);
      heading.append(text);
    }
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return /\S/.test(node.data) && !node.parentElement.closest('svg, [aria-hidden="true"]')
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [], words = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const children = document.createDocumentFragment();
      for (const part of node.data.split(/(\s+)/)) {
        if (!part) continue;
        if (!/\S/.test(part)) { children.append(part); continue; }
        const word = document.createElement('span');
        word.className = 'fh-heading-word';
        word.textContent = part;
        children.append(word);
        words.push(word);
      }
      node.replaceWith(children);
    }
    return words;
  }

  // A sticky title must be driven by its natural position, not its stuck position.
  const anchorFor = node => node.closest('.fh-process-grid') || node;
  const headings = [...document.querySelectorAll('[data-fh-heading]')].map(node => ({ node, anchor: anchorFor(node) }));
  const labels = [...document.querySelectorAll('[data-fh-label]')].map(node => ({ node, anchor: anchorFor(node) }));
  const axis = document.querySelector('.fh-steps');
  const steps = [...axis.children].map(node => ({ node, icon: node.querySelector('.fh-glyph') }));
  const header = document.querySelector('header.top');
  const progressBar = document.createElement('span');
  progressBar.className = 'fh-scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  header.append(progressBar);
  let scrubbing = false, desktopHeadingsActive = false, frame = 0;

  function scrubAnimation(node, from, to, duration, delay = 0) {
    const animation = node.animate([from, to], { duration, delay, easing: ease, fill: 'both' });
    animation.pause();
    animation.currentTime = 0;
    return animation;
  }

  function enableDesktopHeadings() {
    if (desktopHeadingsActive) return;
    desktopHeadingsActive = true;
    headings.forEach(heading => {
      heading.original = [...heading.node.childNodes];
      heading.node.replaceChildren(...heading.original.map(node => node.cloneNode(true)));
      const words = splitWords(heading.node);
      // Preserve option 2's timing ratio; scroll rather than a clock runs its playhead.
      heading.duration = 85 + (words.length - 1) * 112 + 470;
      heading.animations = words.map((word, index) => scrubAnimation(word,
        { opacity: 0, transform: 'translateX(.18em) translateY(.14em)' },
        { opacity: 1, transform: 'translate(0)' }, 470, 85 + index * 112));
      const icon = heading.node.querySelector(':scope > svg[aria-hidden="true"]');
      if (icon) heading.animations.push(scrubAnimation(icon, { opacity: 0 }, { opacity: 1 }, 470, 85));
      heading.last = -1;
    });
  }

  function disableDesktopHeadings() {
    if (!desktopHeadingsActive) return;
    desktopHeadingsActive = false;
    headings.forEach(heading => {
      heading.animations.forEach(animation => animation.cancel());
      heading.node.replaceChildren(...heading.original);
      heading.animations = null;
      heading.original = null;
    });
  }

  function enableScrub() {
    labels.forEach(label => {
      label.animation = scrubAnimation(label.node.firstElementChild,
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' }, 420);
      label.last = -1;
    });
    scrubbing = true;
    root.classList.add('fh-motion-active');
  }

  function disableScrub() {
    disableDesktopHeadings();
    labels.forEach(label => {
      label.animation.cancel();
      label.node.style.removeProperty('--fh-rule-progress');
    });
    steps.forEach(({ node }) => {
      node.removeAttribute('data-fh-future');
      node.style.removeProperty('--fh-ring-progress');
      node.style.removeProperty('--fh-number-progress');
    });
    axis.style.removeProperty('--fh-timeline-progress');
    root.classList.remove('fh-motion-active');
    scrubbing = false;
  }

  function paint() {
    frame = 0;
    if (!scrubbing) return;
    const mobile = stackedServices.matches;
    // A narrow viewport always gets its original, fully visible heading markup.
    if (mobile) disableDesktopHeadings();
    else enableDesktopHeadings();
    const height = innerHeight;
    const top = scrollY;
    const max = document.scrollingElement.scrollHeight - height;
    // On mobile this trigger only applies to the small section labels.
    const travel = mobile ? Math.min(144, Math.max(120, height * .09 + 64)) : Math.min(175, Math.max(95, height * .22));
    const read = mobile ? header.getBoundingClientRect().bottom + travel + 12 : height * .94;
    const topOf = item => (mobile ? item.node : item.anchor).getBoundingClientRect().top;
    const headingTimes = desktopHeadingsActive ? headings.map(item => clamp((read - topOf(item)) / travel)) : [];
    const labelTimes = labels.map(item => clamp((read - topOf(item) + (mobile ? 0 : 22)) / (travel * .62)));
    const rail = axis.getBoundingClientRect();
    const railEnd = Math.max(rail.top, Math.min(rail.bottom, height * .61));
    const iconDistances = steps.map(({ icon }) => {
      const box = icon.getBoundingClientRect();
      return railEnd - box.top - box.height / 2;
    });
    // Writes are batched after all layout reads. The same scroll position always yields the same state.
    if (desktopHeadingsActive) headings.forEach((item, i) => {
      const time = headingTimes[i] * item.duration;
      if (item.last === time) return;
      item.last = time;
      item.animations.forEach(animation => { animation.currentTime = time; });
    });
    labels.forEach((item, i) => {
      const progress = labelTimes[i];
      if (item.last === progress) return;
      item.last = progress;
      item.animation.currentTime = progress * 520;
      item.node.style.setProperty('--fh-rule-progress', 1 - (1 - progress) ** 2);
    });
    progressBar.style.setProperty('--fh-page-progress', max > 0 ? clamp(top / max) : 1);
    axis.style.setProperty('--fh-timeline-progress', clamp((railEnd - rail.top) / Math.max(1, rail.height)));
    steps.forEach(({ node }, i) => {
      const distance = iconDistances[i];
      node.toggleAttribute('data-fh-future', distance < 0);
      node.style.setProperty('--fh-ring-progress', clamp(distance / 76));
      node.style.setProperty('--fh-number-progress', clamp(distance / 45));
    });
  }

  function requestPaint() { if (scrubbing && !frame) frame = requestAnimationFrame(paint); }
  function syncMotion() {
    const allowed = !reduced.matches && !forcedColors.matches && !root.classList.contains('asw-stop-animations') && !savedStop();
    if (motionAllowed !== allowed) {
      motionAllowed = allowed;
      if (!allowed) {
        setPhrase(0, false);
        services.forEach(finishInk);
      }
      schedulePhrase();
    }
    const shouldScrub = allowed && typeof Element.prototype.animate === 'function';
    if (shouldScrub !== scrubbing) {
      if (shouldScrub) { enableScrub(); paint(); }
      else disableScrub();
    }
    if (root.classList.contains('fh-motion-pending')) root.classList.remove('fh-motion-pending');
  }

  [reduced, forcedColors].forEach(query => {
    if (query.addEventListener) query.addEventListener('change', syncMotion);
    else if (query.addListener) query.addListener(syncMotion);
  });
  new MutationObserver(syncMotion).observe(root, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('scroll', checkServiceScroll, { passive: true });
  window.addEventListener('resize', requestPaint, { passive: true });
  window.visualViewport?.addEventListener('resize', requestPaint, { passive: true });
  window.addEventListener('pageshow', requestPaint);
  window.addEventListener('storage', event => { if (!event.key || event.key === 'asw-user-settings') syncMotion(); });
  document.addEventListener('visibilitychange', schedulePhrase);
  hero.addEventListener('focusin', schedulePhrase);
  hero.addEventListener('focusout', () => setTimeout(schedulePhrase, 0));
  document.fonts?.ready.then(requestPaint);
  if ('ResizeObserver' in window) new ResizeObserver(requestPaint).observe(document.body);
  syncMotion();
})();
