/* Progressive navigation: source HTML retains every original row. */
(function () {
  'use strict';
  window.kvListPager = function (options) {
    var page = 1, matches = options.rows.slice(), size = options.size || 12, bars = [];
    function render(focus) {
      var pages = Math.max(1, Math.ceil(matches.length / size));
      page = Math.max(1, Math.min(page, pages));
      var visible = matches.slice((page - 1) * size, page * size);
      options.rows.forEach(function (row) { row.hidden = visible.indexOf(row) < 0; });
      options.status.textContent = matches.length ? '전체 ' + options.rows.length + '건 중 ' + matches.length + '건 · ' + ((page - 1) * size + 1) + '–' + Math.min(page * size, matches.length) + '번째 표시' : '전체 ' + options.rows.length + '건 중 검색 결과 0건';
      bars.forEach(function (bar) {
        bar.previous.disabled = page === 1;
        bar.next.disabled = page === pages || !matches.length;
        if (bar.pages !== pages) {   /* rebuild the options only when the page count changes (not under a focused box) */
          bar.select.textContent = ''; bar.pages = pages;
          for (var i = 1; i <= pages; i++) {
            var option = document.createElement('option');
            option.value = i; option.textContent = i + ' / ' + pages + ' 페이지';
            bar.select.appendChild(option);
          }
        }
        bar.select.value = page; bar.select.disabled = pages === 1;
      });
      if (options.empty) options.empty.hidden = matches.length !== 0;
      if (focus) { options.status.focus(); options.status.scrollIntoView({block: 'start'}); }
    }
    function controls(where, suffix) {
      var nav = document.createElement('nav');
      nav.className = 'kv-list-pages'; nav.setAttribute('aria-label', options.label + ' ' + suffix + ' 페이지 이동');
      function button(text, delta) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = text;
        b.addEventListener('click', function () { page += delta; render(true); }); nav.appendChild(b); return b;
      }
      var previous = button('이전', -1), select = document.createElement('select');
      select.setAttribute('aria-label', options.label + ' ' + suffix + ' 페이지 선택');
      select.addEventListener('change', function () { page = Number(select.value); render(false); });   /* T-B5 (review v12): the box keeps focus, so ↓ steps one page at a time; the status line announces */
      nav.appendChild(select);
      var next = button('다음', 1), back = document.createElement('a');
      back.href = '#' + options.query.id; back.textContent = '검색으로 돌아가기';
      back.addEventListener('click', function (e) { e.preventDefault(); options.query.focus(); options.query.scrollIntoView({block: 'center'}); });
      nav.appendChild(back); where(nav); bars.push({previous: previous, next: next, select: select});
    }
    options.status.tabIndex = -1; options.status.classList.add('kv-list-status');
    options.status.setAttribute('role', 'status'); options.status.setAttribute('aria-live', 'polite');
    controls(function (nav) { options.start.before(nav); }, '상단');
    controls(function (nav) { options.end.after(nav); }, '하단');
    render(false);
    return {filter: function (rows) { matches = rows; page = 1; render(false); }};
  };
  document.querySelectorAll('.static-table').forEach(function (section) {
    var table = section.querySelector('table'); if (!table) return;
    var rows = Array.from(table.querySelectorAll('tbody > tr')); if (rows.length <= 60) return;
    var wrap = table.closest('.table-scroll') || table;
    var search = document.createElement('div'); search.className = 'kv-table-search'; search.setAttribute('role', 'search');
    var label = document.createElement('label'); label.textContent = '이 표에서 검색';
    var query = document.createElement('input'); query.type = 'search'; query.id = 'table-query-' + section.id;
    label.htmlFor = query.id; search.appendChild(label); search.appendChild(query);
    var reset = document.createElement('button'); reset.type = 'button'; reset.textContent = '초기화'; search.appendChild(reset);
    var status = document.createElement('p'); search.appendChild(status); wrap.before(search);
    var empty = document.createElement('p'); empty.textContent = '검색 조건에 맞는 수록 행이 없습니다.'; empty.hidden = true; wrap.after(empty);
    table.classList.add('kv-paged-table');
    var pager = window.kvListPager({rows: rows, size: 24, status: status, query: query, start: wrap, end: empty, empty: empty, label: '수록 통계표'});
    function apply() { var term = query.value.trim().toLocaleLowerCase(); pager.filter(rows.filter(function (row) { return !term || row.textContent.toLocaleLowerCase().includes(term); })); }
    query.addEventListener('input', function (e) { if (!e.isComposing) apply(); }); query.addEventListener('compositionend', apply);
    reset.addEventListener('click', function () { query.value = ''; apply(); query.focus(); });
    window.addEventListener('pageshow', function () { setTimeout(apply, 0); });
  });
})();
