/* Wide tables on phones (2026-12-11, review v12 D-A2). The 400px rules in space-theme fit the three-column tables on one
   screen; a table that still overflows its .table-scroll box gets a short line above it («좌우로 밀어 보기», phones only,
   in CSS) and a fade on the side that has more columns. Re-checked on resize, on scroll, after the web font loads and
   when a table is redrawn (the statistics explorer renders its table in place). */
(function () {
  'use strict';
  var boxes = Array.prototype.slice.call(document.querySelectorAll('.table-scroll'));
  if (!boxes.length) return;
  function update(box) {
    var more = box.scrollWidth - box.clientWidth > 2;
    var hint = box.previousElementSibling;
    var has = !!(hint && hint.classList && hint.classList.contains('kv-scroll-hint'));
    box.classList.toggle('kv-scrollable', more);
    box.classList.toggle('kv-more-right', more && box.scrollLeft + box.clientWidth < box.scrollWidth - 2);
    box.classList.toggle('kv-more-left', more && box.scrollLeft > 2);
    if (more && !has) {
      hint = document.createElement('p');
      hint.className = 'kv-scroll-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '좌우로 밀어 보기';
      box.parentNode.insertBefore(hint, box);
    } else if (!more && has) {
      hint.parentNode.removeChild(hint);
    }
  }
  function all() { boxes.forEach(update); }
  boxes.forEach(function (box) {
    box.addEventListener('scroll', function () { update(box); }, { passive: true });
    if (window.MutationObserver) new MutationObserver(function () { update(box); }).observe(box, { childList: true, subtree: true });
  });
  var t = 0;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(all, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  all();
})();
