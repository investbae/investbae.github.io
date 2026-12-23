/* 막대 위 말풍선 — 값은 «표로 보기»에도 모두 있다 */
(function () {
  var tip = document.createElement('div'); tip.className = 'vf-tip'; tip.setAttribute('role', 'status');
  var root = document.querySelector('.vf'); if (!root) return; root.appendChild(tip);
  function show(el, x, y) {
    tip.textContent = el.getAttribute('data-tip'); tip.setAttribute('data-on', '');
    var w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + 'px';
    tip.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px';
  }
  function hide() { tip.removeAttribute('data-on'); }
  root.querySelectorAll('[data-tip]').forEach(function (el) {
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.getAttribute('data-tip'));
    el.addEventListener('pointermove', function (e) { show(el, e.clientX, e.clientY); });
    el.addEventListener('pointerleave', hide);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true });
})();
