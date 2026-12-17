/* The checklist is page-local only: no storage, analytics or network calls. */
(() => {
  'use strict';
  const checklist = document.querySelector('[data-prep-check]');
  if (!checklist) return;
  const boxes = [...checklist.querySelectorAll('input[type="checkbox"]')];
  const count = checklist.querySelector('[data-prep-count]');
  const marks = [...checklist.querySelectorAll('.prep-meter i')];
  function updateCount() {
    const checked = boxes.filter(box => box.checked).length;
    count.textContent = `${checked} מתוך ${boxes.length} סומנו`;
    marks.forEach((mark, index) => mark.classList.toggle('filled', index < checked));
  }
  checklist.classList.add('prep-ready');
  checklist.addEventListener('change', updateCount);
  window.addEventListener('pageshow', updateCount);
  updateCount();
})();
