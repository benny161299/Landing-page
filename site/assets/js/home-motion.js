/* Home motion: portrait entrance and a scroll-linked glow around the contact form. */
(function () {
  'use strict';
  var main = document.getElementById('main');
  var form = main && main.querySelector('#home-form');
  if (!main || !form) return;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);
  var stopped = false;
  var css = document.createElement('style');
  css.textContent =
    '.sl-halo{position:absolute;pointer-events:none;z-index:5;opacity:0}' +
    '.sl-halo-glow{position:absolute;inset:0;border-radius:inherit;' +
    'box-shadow:0 0 18px 4px rgba(209,168,98,.55),0 0 44px 12px rgba(209,168,98,.22);' +
    'animation:sl-halo-pulse 3.4s ease-in-out infinite alternate}' +
    '@keyframes sl-halo-pulse{from{opacity:.72}to{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.sl-halo-glow{animation:none}}' +
    '@media print,(forced-colors:active){.sl-halo{display:none}}';
  document.head.appendChild(css);

  var halo = document.createElement('div');
  halo.className = 'sl-halo'; halo.setAttribute('aria-hidden', 'true');
  var haloGlow = document.createElement('div');
  haloGlow.className = 'sl-halo-glow';
  halo.appendChild(haloGlow);
  if (getComputedStyle(main).position === 'static') main.style.position = 'relative';
  main.insertBefore(halo, main.firstChild);

  var built = false, haloTop = 0, haloH = 0;
  var lastF = -1, raf = 0, buildTimer = 0, lastW = 0;
  var portrait = main.querySelector('.portrait');
  var portraitImg = portrait && portrait.querySelector('img');
  var portraitPlayed = false, portraitVisible = false, portraitReady = false, portraitTimer = 0;

  /* מיקום לפי פריסה (offsetTop/Left), לא לפי getBoundingClientRect: אנימציות חשיפה (transform) משנות את ה־rect לפי מקום הגלילה */
  function off(n) { var y = 0, x = 0, e = n; while (e && e !== main) { y += e.offsetTop; x += e.offsetLeft; e = e.offsetParent; } return e === main ? { x: x, y: y } : null; }

  /* "עצירת אנימציות" של הווידג'ט: הווידג'ט מוסיף מחלקה ל־<html> ושומר ב־localStorage. הבדיקה כפולה כדי לתפוס גם מצב שמור לפני שהווידג'ט נטען */
  function readStopped() {
    if (document.documentElement.classList.contains('asw-stop-animations')) return true;
    try {
      var raw = localStorage.getItem('asw-user-settings');
      if (raw) { var st = JSON.parse(raw).states; if (st && st['stop-animations']) return true; }
    } catch (e) {}
    return false;
  }

  function build() {
    buildTimer = 0;
    var w = main.clientWidth;
    var fo = off(form);
    if (!fo || w < 320) { halo.style.display = 'none'; built = true; return; }
    halo.style.display = '';
    var m = 0; /* ההילה צמודה למסגרת הכרטיס עצמו (המסגרת הפנימית), בלי מסגרת חיצונית מרוחקת */
    halo.style.left = (fo.x - m) + 'px';
    halo.style.top = (fo.y - m) + 'px';
    halo.style.width = (form.offsetWidth + 2 * m) + 'px';
    halo.style.height = (form.offsetHeight + 2 * m) + 'px';
    halo.style.borderRadius = (20 + m) + 'px ' + (20 + m) + 'px ' + (20 + m) + 'px ' + (4 + m) + 'px'; /* כמו הכרטיס: 20px 20px 20px 4px */
    haloTop = fo.y - m; haloH = form.offsetHeight + 2 * m; lastW = w;
    built = true; lastF = -1;
    update();
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function update() {
    raf = 0;
    if (!built) { build(); return; }
    var sy = window.scrollY || document.documentElement.scrollTop || 0;
    var vh = window.innerHeight;
    var still = reduced || stopped;
    var formPage = main.getBoundingClientRect().top + sy + haloTop;
    var fp = still ? 1 : clamp((sy + vh * 0.85 - formPage) / (haloH * 0.7 + vh * 0.05));   /* ההילה נוצרת בקצב הגלילה */
    var f = Math.round(fp * 100);
    if (f !== lastF) { lastF = f; halo.style.opacity = f / 100; }
  }

  /* Give the loaded, visible portrait a moment before playing the frame entrance. */
  function syncPortrait() {
    if (!portraitImg) return;
    clearTimeout(portraitTimer);
    if (reduced || stopped || !window.IntersectionObserver) {
      portraitImg.style.setProperty('--pp', '1');
      portrait.classList.add('in-frame');
      return;
    }
    if (portraitPlayed) return;
    portraitImg.style.setProperty('--pp', '0');
    portrait.classList.remove('in-frame');
    if (!portraitReady || !portraitVisible || document.hidden) return;
    var delay = window.scrollY < 24 ? 800 : 160;
    portraitTimer = setTimeout(function () {
      if (reduced || stopped || !portraitVisible || document.hidden) return;
      portraitPlayed = true;
      portraitImg.classList.add('portrait-motion-ready');
      portraitImg.style.setProperty('--pp', '1');
      portrait.classList.add('in-frame');
    }, delay);
  }
  function initPortrait() {
    syncPortrait();
    if (!portraitImg || !window.IntersectionObserver) return;
    function markPortraitReady() {
      if (portraitReady) return;
      portraitReady = true;
      syncPortrait();
    }
    if (portraitImg.decode) portraitImg.decode().then(markPortraitReady, markPortraitReady);
    else if (portraitImg.complete) markPortraitReady();
    else {
      portraitImg.addEventListener('load', markPortraitReady, { once: true });
      portraitImg.addEventListener('error', markPortraitReady, { once: true });
    }
    new IntersectionObserver(function (entries) {
      portraitVisible = entries[0].intersectionRatio >= .40;
      syncPortrait();
    }, { threshold: .40, rootMargin: '-72px 0px 0px 0px' }).observe(portrait);
    document.addEventListener('visibilitychange', syncPortrait);
  }

  function onScroll() { if (!raf) raf = requestAnimationFrame(update); }
  function scheduleBuild(ms) { if (buildTimer) clearTimeout(buildTimer); buildTimer = setTimeout(function () { requestAnimationFrame(build); }, ms || 120); }
  function onStopChange() { var s = readStopped(); if (s !== stopped) { stopped = s; lastF = -1; syncPortrait(); update(); } }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { scheduleBuild(200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { scheduleBuild(50); });
  if (window.ResizeObserver) {
    var first = true, lastH = main.scrollHeight;
    new ResizeObserver(function () {
      if (first) { first = false; return; }
      var h = main.scrollHeight, w = main.clientWidth;
      if (Math.abs(h - lastH) > 2 || w !== lastW) { lastH = h; scheduleBuild(150); }
    }).observe(main);
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { reduced = mq.matches; lastF = -1; syncPortrait(); update(); });

  /* חיבור לכפתור "עצירת אנימציות": מעקב אחרי המחלקה ב־<html> (שינוי באותו טאב) ואירוע storage (טאב אחר) */
  stopped = readStopped();
  initPortrait();
  if (window.MutationObserver) new MutationObserver(onStopChange).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('storage', function (e) { if (!e.key || e.key === 'asw-user-settings') onStopChange(); });

  /* בנייה ראשונה אחרי הטעינה, בזמן פנוי; גלילה לפני כן בונה מיד */
  function init() { if ('requestIdleCallback' in window) requestIdleCallback(build, { timeout: 800 }); else setTimeout(build, 200); }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
