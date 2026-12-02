/* Static HTML remains the complete, usable fallback. No query is written to a URL. */
(() => {
  'use strict';
  const root = document.getElementById('explorer');
  if (!root) return;
  const input = document.getElementById('ix-query');
  const items = [...root.querySelectorAll('.ix-item')];
  const buttons = [...root.querySelectorAll('.ix-topics button')];
  let topic = '전체';
  let composing = false;
  const normalize = value => value.normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/g, '');
  const entries = items.map(element => ({element, haystack: normalize(element.textContent + ' ' + (element.dataset.topic || '') + ' ' + (element.dataset.population || ''))}));
  function render() {
    const query = normalize(input.value.trim());
    let guides = 0, tables = 0;
    entries.forEach(({element, haystack}) => {
      const matches = (!query || haystack.includes(query)) && (topic === '전체' || element.dataset.topic === topic);
      element.hidden = !matches;
      if (matches) element.dataset.kind === 'guide' ? guides++ : tables++;
    });
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
    document.getElementById('ix-guides').hidden = guides === 0;
    document.getElementById('ix-tables').hidden = tables === 0;
    document.getElementById('ix-empty').hidden = guides + tables !== 0;
    document.getElementById('ix-status').textContent = `${topic === '전체' ? '전체 주제' : topic}${query ? ' · 검색 적용' : ''} · 안내 ${guides}개 / 수록표 ${tables}개`;
  }
  function reset() { input.value = ''; topic = '전체'; composing = false; render(); input.focus(); }
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; render(); });
  input.addEventListener('input', event => { if (!composing && !event.isComposing) render(); });
  buttons.forEach(button => button.addEventListener('click', () => { topic = button.dataset.topic; render(); }));
  document.getElementById('ix-reset').addEventListener('click', reset);
  document.getElementById('ix-empty-reset').addEventListener('click', reset);
  window.addEventListener('pageshow', render);
  document.getElementById('ix-tools').hidden = false;
  render();
})();
