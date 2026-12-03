/* Filtering never replaces source rows or persists free-text search terms. */
(function () {
  'use strict';
  var form = document.getElementById('filter');
  var rows = Array.from(document.querySelectorAll('.issue'));
  if (!form || !window.kvListPager || !rows.length) return;
  var query = document.getElementById('query');
  var topic = document.getElementById('topic');
  var publisher = document.getElementById('publisher');
  var list = document.getElementById('issue-list');
  var pager = window.kvListPager({rows: rows, status: document.getElementById('result-count'), query: query, start: list || rows[0], end: list || rows[rows.length - 1], empty: document.getElementById('empty'), label: '공식 자료'});
  function apply() {
    var term = query.value.trim().toLocaleLowerCase();
    pager.filter(rows.filter(function (row) {
      return (!term || row.textContent.toLocaleLowerCase().includes(term)) &&
        (!topic || !topic.value || (row.dataset.topic || '').split(' ').includes(topic.value)) &&
        (!publisher || !publisher.value || row.dataset.publisher === publisher.value);
    }));
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
  form.addEventListener('input', function (e) { if (!e.isComposing) apply(); });
  form.addEventListener('compositionend', apply);
  form.addEventListener('change', apply);
  form.addEventListener('reset', function () { setTimeout(function () { apply(); query.focus(); }, 0); });
  window.addEventListener('pageshow', function () { setTimeout(apply, 0); });
  apply();
})();
