/* Chart and export share the unchanged MSS-H1 catalog rows and metadata. */
(() => {
  'use strict';
  const root = document.getElementById('market-explorer');
  const dataset = window.KVMI_CATALOG && window.KVMI_CATALOG.datasets.find(item => item.id === 'MSS-H1');
  if (!root || !dataset || !dataset.rows.length) return;
  let series = 'both', range = 'all';
  const number = new Intl.NumberFormat('ko-KR');
  const chart = document.getElementById('mx-chart');
  const columns = () => series === 'both' ? [1, 2] : [Number(series)];
  const rows = () => range === 'recent' ? dataset.rows.slice(-3) : dataset.rows;
  const label = value => String(value).replace(/_/g, ' ');
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function render() {
    const selectedRows = rows(), selectedColumns = columns();
    chart.replaceChildren();
    selectedRows.forEach(row => {
      const group = element('div', 'mx-year');
      group.append(element('h3', 'mx-year-label', label(row[0])));
      const values = element('div', 'mx-values');
      selectedColumns.forEach(column => {
        const bar = element('div', `mx-bar mx-series-${column}`);
        const heading = element('div', 'mx-bar-heading');
        heading.append(element('span', 'mx-bar-name', dataset.columns[column]), element('strong', 'mx-bar-value', `${number.format(row[column])} 억원`));
        const track = element('div', 'mx-track');
        track.setAttribute('aria-hidden', 'true');
        const fill = element('div', 'mx-fill');
        fill.style.width = `${Number(row[column]) / 100000 * 100}%`;
        track.append(fill); bar.append(heading, track); values.append(bar);
      });
      group.append(values); chart.append(group);
    });
    root.querySelectorAll('[data-series]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.series === series)));
    root.querySelectorAll('[data-range]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.range === range)));
    root.querySelector('.mx-legend-invest').hidden = !selectedColumns.includes(1);
    root.querySelector('.mx-legend-fund').hidden = !selectedColumns.includes(2);
    document.getElementById('mx-status').textContent = `${label(selectedRows[0][0])}–${label(selectedRows[selectedRows.length - 1][0])} · ${selectedRows.length}개 기간 · ${selectedColumns.map(index => dataset.columns[index]).join(' / ')} · 억원`;
  }
  root.querySelectorAll('[data-series]').forEach(button => button.addEventListener('click', () => { series = button.dataset.series; render(); }));
  root.querySelectorAll('[data-range]').forEach(button => button.addEventListener('click', () => { range = button.dataset.range; render(); }));
  document.getElementById('mx-csv').addEventListener('click', () => {
    const selectedColumns = columns();
    const records = [
      ['자료 ID', dataset.id], ['자료명', dataset.title], ['공표기관', dataset.provider],
      ['자료 기준', dataset.referenceDate], ['공표일', dataset.publicationDate],
      ['대상', dataset.population], ['단위', dataset.unit], ['출처', dataset.sourceUrl],
      ['이용조건', dataset.rights], ['이용조건 링크', dataset.licenseUrl],
      ['가공', dataset.transformation], ['주의', dataset.note],
      ['선택 기간', range === 'recent' ? '최근 3개 기간' : '전체 5개 기간'], [],
      [dataset.columns[0], ...selectedColumns.map(index => dataset.columns[index])],
      ...rows().map(row => [label(row[0]), ...selectedColumns.map(index => row[index])])
    ];
    const csv = '\uFEFF' + records.map(row => row.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(',')).join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
    const link = element('a'); link.href = url; link.download = `KVMI-MSS-H1-${series}-${range}.csv`;
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  render(); root.hidden = false;
})();
