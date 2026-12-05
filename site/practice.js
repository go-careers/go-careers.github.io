(() => {
  const page = document.querySelector('.practice-page');
  if (!page) return;
  const rows = [...page.querySelectorAll('[data-problem]')];
  const form = document.getElementById('practice-filter-form');
  const query = document.getElementById('practice-query');
  const difficulty = document.getElementById('practice-difficulty');
  const topic = document.getElementById('practice-topic');
  const count = document.getElementById('practice-count');
  const empty = document.getElementById('practice-empty');
  const storageKey = 'go-careers:dsa:solved:';
  const entries = rows.map(row => ({
    row,
    checkbox: row.querySelector('input'),
    key: storageKey + row.dataset.problem,
    search: (row.querySelector('.practice-question-link').textContent + ' ' + row.dataset.topic).toLowerCase(),
  }));

  function filter() {
    const words = query.value.trim().toLowerCase().split(/\s+/);
    let visible = 0;
    for (const {row, search} of entries) {
      row.hidden = !words.every(word => search.includes(word)) || (difficulty.value && difficulty.value !== row.dataset.level) || (topic.value && topic.value !== row.dataset.topic);
      if (!row.hidden) visible++;
    }
    count.textContent = visible === rows.length ? `${visible} problems` : `${visible} of ${rows.length} problems`;
    empty.hidden = visible > 0;
  }
  function updateProgress() {
    const solved = entries.filter(entry => entry.checkbox.checked);
    page.querySelector('[data-solved-total]').textContent = `${solved.length} / ${rows.length}`;
    page.querySelector('.practice-ring').style.setProperty('--solved', `${solved.length / rows.length * 100}%`);
    for (const value of page.querySelectorAll('[data-progress-level]')) {
      value.textContent = solved.filter(entry => entry.row.dataset.level === value.dataset.progressLevel).length;
    }
  }
  let canStore = true;
  function storageUnavailable() {
    canStore = false;
    document.getElementById('practice-storage').textContent = 'Progress is available for this visit.';
  }
  function restoreProgress() {
    if (canStore) {
      try {
        for (const entry of entries) entry.checkbox.checked = localStorage.getItem(entry.key) === '1';
      } catch { storageUnavailable(); }
    }
    updateProgress();
  }
  for (const {row, checkbox, key} of entries) {
    const track = name => window.goCareersAnalytics?.track(name, {problem_id: row.dataset.problem});
    const link = row.querySelector('.practice-question-link');
    link.addEventListener('click', () => track('dsa_leetcode_click'));
    link.addEventListener('auxclick', event => {
      if (event.button === 1) track('dsa_leetcode_click');
    });
    const brief = row.querySelector('.practice-brief');
    brief.addEventListener('toggle', function onOpen() {
      if (!brief.open) return;
      brief.removeEventListener('toggle', onOpen);
      track('dsa_brief_open');
    });
    checkbox.addEventListener('change', () => {
      if (canStore) {
        try {
          if (checkbox.checked) localStorage.setItem(key, '1');
          else localStorage.removeItem(key);
        } catch { storageUnavailable(); }
      }
      updateProgress();
      if (checkbox.checked) track('dsa_marked_solved');
    });
  }
  form.addEventListener('submit', event => event.preventDefault());
  query.addEventListener('input', filter);
  difficulty.addEventListener('change', filter);
  topic.addEventListener('change', filter);
  form.addEventListener('reset', () => requestAnimationFrame(() => { filter(); query.focus(); }));
  window.addEventListener('storage', event => {
    if (!event.key || event.key.startsWith(storageKey)) restoreProgress();
  });
  window.addEventListener('pageshow', () => { restoreProgress(); filter(); });
  restoreProgress();
  for (const item of page.querySelectorAll('[data-enhanced]')) item.hidden = false;
  filter();
})();
