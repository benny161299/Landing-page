/* nav.js — ניווט ראשי: תפריט מובייל, תתי-תפריטים, קישור דילוג. נטען בכל עמוד. */
(function () {
  'use strict';
  const { doc, $, $$, el, svgEl } = window.RL;

  const menuBtn = $('.menu-btn'), nav = $('#nav');

  function closeSubs(except) {
    $$('.sub-btn').forEach((b) => {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      const s = doc.getElementById(b.getAttribute('aria-controls'));
      if (s) s.classList.remove('open');
    });
  }

  const header = $('.top');
  const compact = matchMedia('(max-width: 1000px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = doc.documentElement;
  const themeBtn = $('.theme-toggle');
  const canUseDrawer = Boolean(header && menuBtn && nav && window.HTMLDialogElement?.prototype.showModal);

  function initMobileDrawer() {
    const close = el('button', { type: 'button', class: 'menu-btn rl-drawer-close', 'aria-label': 'סגירת תפריט ניווט', autofocus: '' });
    const shade = el('div', { class: 'rl-drawer-shade', 'aria-hidden': 'true' });
    const pane = el('div', { class: 'rl-drawer-pane' });
    const dialog = el('dialog', { id: 'rl-menu-dialog', class: 'rl-menu-dialog', 'aria-label': 'תפריט ניווט' }, [close, shade, pane]);
    const navHome = doc.createComment('navigation home');
    const themeHome = doc.createComment('theme toggle home');
    nav.before(navHome);
    if (themeBtn) themeBtn.before(themeHome);
    doc.body.append(dialog);
    root.classList.add('rl-drawer-ready');
    let closeTimer = 0, closing = false;

    function position() {
      const button = menuBtn.getBoundingClientRect();
      dialog.style.setProperty('--rl-drawer-top', `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
      dialog.style.setProperty('--rl-drawer-button-top', `${button.top}px`);
      dialog.style.setProperty('--rl-drawer-button-right', `${innerWidth - button.right}px`);
    }

    const motionOff = () => reducedMotion.matches || root.classList.contains('asw-stop-animations') || root.classList.contains('rl-menu-motion-off');

    function syncSavedMotion() {
      // Honor the saved accessibility setting even if the widget is still loading.
      let stopped = false;
      try { stopped = Boolean(JSON.parse(localStorage.getItem('asw-user-settings'))?.states?.['stop-animations']); }
      catch (_) {}
      root.classList.toggle('rl-menu-motion-off', stopped);
    }

    function finish(focusTarget) {
      clearTimeout(closeTimer);
      closing = false;
      menuBtn.setAttribute('aria-expanded', 'false');
      dialog.classList.remove('rl-menu-entered', 'rl-menu-keyboard', 'rl-menu-closing');
      if (dialog.open) dialog.close();
      navHome.after(nav);
      if (themeBtn) themeHome.after(themeBtn);
      closeSubs();
      if (focusTarget) {
        if (!focusTarget.hasAttribute('tabindex')) focusTarget.tabIndex = -1;
        focusTarget.focus({ preventScroll: true });
      } else if (compact.matches) menuBtn.focus({ preventScroll: true });
      else $('.brand', header)?.focus({ preventScroll: true });
    }

    function dismiss(immediate, target) {
      if (!dialog.open) return;
      if (immediate || motionOff()) { finish(target); return; }
      if (closing) return;
      closing = true;
      menuBtn.setAttribute('aria-expanded', 'false');
      dialog.classList.remove('rl-menu-entered');
      dialog.classList.add('rl-menu-closing');
      closeTimer = setTimeout(() => finish(target), 320);
    }

    function openDrawer() {
      if (!compact.matches || dialog.open) return;
      syncSavedMotion();
      position();
      pane.append(nav);
      if (themeBtn) dialog.append(themeBtn);
      pane.scrollTop = 0;
      menuBtn.setAttribute('aria-expanded', 'true');
      dialog.showModal();
      // Establish the opening frame before applying the transition target.
      pane.getBoundingClientRect();
      dialog.classList.add('rl-menu-entered');
    }

    function syncMode() {
      const mobile = compact.matches;
      if (!mobile && dialog.open) finish();
      menuBtn.setAttribute('aria-controls', mobile ? dialog.id : nav.id);
      if (mobile) menuBtn.setAttribute('aria-haspopup', 'dialog');
      else menuBtn.removeAttribute('aria-haspopup');
      syncHeader();
    }

    function syncHeader() {
      header.classList.toggle('rl-top-scrolled', compact.matches && scrollY > 2);
    }

    menuBtn.addEventListener('click', openDrawer);
    close.addEventListener('click', () => dismiss(false));
    shade.addEventListener('click', () => dismiss(false));
    dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(false); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(false); });
    pane.addEventListener('transitionend', event => {
      if (closing && event.target === pane && event.propertyName === 'transform') finish();
    });
    nav.addEventListener('click', event => {
      if (!dialog.open || !event.target.closest('a[href]')) return;
      if (closing) { event.preventDefault(); return; }
      const link = event.target.closest('a[href]');
      const url = new URL(link.href);
      const samePage = url.origin === location.origin && url.pathname === location.pathname && url.search === location.search;
      const ordinaryClick = !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
      const target = samePage && ordinaryClick && url.hash ? doc.getElementById(url.hash.slice(1)) : null;
      dismiss(true, target);
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        const sub = $('.sub-btn[aria-expanded="true"]', nav);
        if (sub && !closing) { closeSubs(); sub.focus(); }
        else dismiss(false);
        return;
      }
      if (closing && ['Tab', 'Enter', ' '].includes(event.key)) { event.preventDefault(); return; }
      if (event.key !== 'Tab') return;
      dialog.classList.add('rl-menu-keyboard');
      const items = [close, ...$$('a[href], button', nav).filter(node => node.getClientRects().length), themeBtn].filter(Boolean);
      const index = items.indexOf(doc.activeElement);
      event.preventDefault();
      items[(index + (event.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    });
    nav.addEventListener('focusin', event => {
      if (dialog.open && !closing && event.target.matches(':focus-visible')) dialog.classList.add('rl-menu-keyboard');
    });
    compact.addEventListener('change', syncMode);
    reducedMotion.addEventListener('change', () => { if (closing && motionOff()) finish(); });
    window.addEventListener('resize', () => { if (dialog.open) position(); }, { passive: true });
    window.addEventListener('scroll', syncHeader, { passive: true });
    window.addEventListener('pageshow', syncHeader);
    syncMode();
  }

  if (canUseDrawer) initMobileDrawer();

  function setBackgroundInert(open) {
    doc.querySelectorAll('main, footer, .top-end > :not(.menu-btn), .brand, #quick-contact-widget').forEach((node) => { node.inert = open; });
  }

  function closeMenu() {
    if (!nav) return;
    nav.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    doc.body.classList.remove('nav-open');
    setBackgroundInert(false);
    closeSubs();
  }

  if (!canUseDrawer && nav && !$('.nav-close', nav)) {
    const navClose = el('button', {
      type: 'button',
      class: 'nav-close',
      'aria-label': 'סגור תפריט ניווט'
    }, [
      svgEl('svg', {
        viewBox: '0 0 24 24', width: '26', height: '26', fill: 'none',
        stroke: 'currentColor', 'stroke-width': '2.2', 'stroke-linecap': 'round',
        'aria-hidden': 'true', focusable: 'false'
      }, [
        svgEl('line', { x1: '5', y1: '5', x2: '19', y2: '19' }),
        svgEl('line', { x1: '19', y1: '5', x2: '5', y2: '19' })
      ])
    ]);
    nav.insertBefore(navClose, nav.firstChild);
    navClose.addEventListener('click', () => { closeMenu(); if (menuBtn) menuBtn.focus(); });
  }

  if (!canUseDrawer && menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const o = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', o ? 'true' : 'false');
      doc.body.classList.toggle('nav-open', o);
      setBackgroundInert(o);
      if (o) { const close = nav.querySelector('.nav-close'); if (close) close.focus(); }
    });
  }

  window.addEventListener('resize', () => {
    if (!canUseDrawer && !compact.matches && nav && nav.classList.contains('open')) {
      closeMenu();
    }
  });

  $$('.sub-btn').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = doc.getElementById(b.getAttribute('aria-controls'));
      const open = b.getAttribute('aria-expanded') !== 'true';
      closeSubs(b);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (s) s.classList.toggle('open', open);
    });
  });

  doc.addEventListener('click', (e) => {
    if (!e.target.closest('.has-sub')) closeSubs();
    if (e.target.closest('#nav a')) {
      if (canUseDrawer) closeSubs();
      else closeMenu();
    }
  });

  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && nav && nav.classList.contains('open')) {
      const items = Array.from(nav.querySelectorAll('a[href], button')).filter((n) => n.getClientRects().length && !n.disabled);
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (e.key !== 'Escape') return;
    const openBtn = $('.sub-btn[aria-expanded="true"]');
    if (openBtn) { closeSubs(); openBtn.focus(); }
    else if (nav && nav.classList.contains('open')) { closeMenu(); if (menuBtn) menuBtn.focus(); }
  });

  const skip = $('a.skip');
  if (skip) skip.addEventListener('click', (e) => {
    e.preventDefault();
    const m = doc.getElementById('main');
    if (m) { m.setAttribute('tabindex', '-1'); m.focus(); }
  });

  // The header toggle persists manual choice and keeps the accessible state in sync.
  if (themeBtn) {
    const themeMeta = doc.querySelector('meta[name="theme-color"]');
    const applyThemeAttr = (t) => {
      doc.documentElement.setAttribute('data-theme', t);
      if (themeMeta) themeMeta.setAttribute('content', t === 'dark' ? '#0C1F22' : '#14393D');
    };
    const setToggleState = (dark) => {
      themeBtn.setAttribute('aria-pressed', String(dark));
      themeBtn.setAttribute('aria-label', dark ? 'מעבר למצב בהיר' : 'מעבר למצב כהה');
    };
    const syncToggle = () => setToggleState(doc.documentElement.getAttribute('data-theme') === 'dark');
    syncToggle();
    doc.documentElement.addEventListener('rl:themechange', syncToggle);
    themeBtn.addEventListener('click', () => {
      const dark = doc.documentElement.getAttribute('data-theme') === 'dark';
      const next = dark ? 'light' : 'dark';
      try { localStorage.setItem('rl-theme', next); } catch (_) {}
      // Only an explicit click enables icon motion; first paint is always static.
      themeBtn.classList.add('tt-animate');
      applyThemeAttr(next);
      syncToggle();
    });
  }
})();
