import { escapeHTML as e } from './jobs.mjs';

// The PNGs use the companies' own site icons. The three SVGs are from gilbarbara/logos
// at d6960edc1b7309d392c76e40d3a320df7f9ff85c.
const lists = {
  Amazon: {logo: 'practice-logos/amazon.png'},
  Google: {logo: 'practice-logos/google.svg'},
  Microsoft: {logo: 'practice-logos/microsoft.svg'},
  Meta: {logo: 'practice-logos/meta.svg'},
  Samsung: {logo: 'practice-logos/samsung.png', allTime: true},
  Tekion: {logo: 'companies/tekion.png', allTime: true, primaryCount: 28,
    supplement: 'https://github.com/snehasishroy/leetcode-companywise-interview-questions/blob/e095c259cfd036e3ddb6886e84d7075c2faac477/tekion/all.csv', supplementDate: '2026-07-12'},
  IBM: {logo: 'practice-logos/ibm.png', primaryCount: 24, supplementFile: '5. All.csv'},
  Oracle: {logo: 'practice-logos/oracle.png', allTime: true},
  'J.P. Morgan': {
    logo: 'practice-logos/jp-morgan.png', allTime: true, snapshotDate: '2026-07-12',
    source: 'https://github.com/snehasishroy/leetcode-companywise-interview-questions/blob/e095c259cfd036e3ddb6886e84d7075c2faac477/jpmorgan/all.csv',
  },
  'Morgan Stanley': {logo: 'practice-logos/morgan-stanley.png', allTime: true},
};
export const practiceCompanies = Object.keys(lists);
export const practiceLimit = 30;
export const practicePath = company => company ? `dsa/${company.toLowerCase().replaceAll('.', '').replaceAll(' ', '-')}/` : 'dsa/';

export function topQuestions(questions, company) {
  if (company) {
    return questions.filter(q => q.ranks[company]).sort((a, b) => a.ranks[company] - b.ranks[company]);
  }
  const score = q => Object.values(q.ranks).reduce((total, rank) => total + practiceLimit + 1 - rank, 0);
  return [...questions].sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title, 'en')).slice(0, practiceLimit);
}

function companyLogo(name, prefix) {
  return `<img class="practice-logo" src="${prefix}assets/${lists[name].logo}" width="24" height="24" alt="">`;
}

function practiceIcon(name, prefix, size = 20) {
  return `<svg class="ui-icon" aria-hidden="true" width="${size}" height="${size}"><use href="${prefix}assets/navigation.svg#${name}"></use></svg>`;
}

const levels = ['Easy', 'Medium', 'Hard'];

export function practicePage(data, company, prefix) {
  const questions = topQuestions(data.questions, company);
  const formatDate = new Intl.DateTimeFormat('en-GB', {dateStyle: 'long', timeZone: 'UTC'});
  const title = company ? `${company} interview prep` : 'DSA interview prep';
  const listLinks = [null, ...practiceCompanies].map(name => {
    const mark = name ? companyLogo(name, prefix) : practiceIcon('practice-lists', prefix);
    return `<a href="${prefix}${practicePath(name)}"${name === company ? ' aria-current="page"' : ''}><span class="practice-mark">${mark}</span>${name || 'Across companies'}</a>`;
  }).join('');
  const sources = (company ? [company] : practiceCompanies).map(name => {
    const list = lists[name];
    const csv = list.allTime ? '5. All.csv' : '3. Six Months.csv';
    const folder = `${data.source}${encodeURIComponent(name)}/`;
    const url = list.source || folder + encodeURIComponent(csv);
    const date = formatDate.format(new Date(list.snapshotDate || data.snapshotDate));
    const window = list.allTime ? 'All time' : 'Six months';
    if (!list.primaryCount) return `<li><a href="${e(url)}">${name}</a> · ${window} · ${date}</li>`;
    const supplement = list.supplement || folder + encodeURIComponent(list.supplementFile);
    const supplementDate = formatDate.format(new Date(list.supplementDate || data.snapshotDate));
    return `<li>${name} · <a href="${e(url)}">Ranks 1–${list.primaryCount}</a> · ${window} · ${date}<br><a href="${e(supplement)}">Ranks ${list.primaryCount + 1}–${practiceLimit}</a> · All time · ${supplementDate}</li>`;
  }).join('');
  const topics = [...new Set(questions.map(q => q.topic))].sort();
  const options = values => values.map(value => `<option>${e(value)}</option>`).join('');
  const items = questions.map((q, i) => {
    const names = practiceCompanies.filter(name => q.ranks[name]);
    const visibleNames = company ? [company, ...names.filter(name => name !== company)] : names;
    const logos = visibleNames.slice(0, 4).map(name => `<span class="practice-mark" title="${name}">${companyLogo(name, prefix)}</span>`).join('');
    const overflow = names.length > 4 ? `<span class="practice-extra">+${names.length - 4}</span>` : '';
    const access = q.premium ? ' · LeetCode Premium' : '';
    const warmup = q.slug === 'two-sum' ? `<div class="practice-warmup"><p>Try <code>[2, 7, 11, 15]</code> with a target of <code>9</code>.</p><details><summary>Reveal the indices</summary><p><code>[0, 1]</code> points to 2 and 7.</p></details></div>` : '';
    return `<tr id="problem-${e(q.slug)}" data-problem="${e(q.slug)}" data-level="${e(q.difficulty)}" data-topic="${e(q.topic)}">
      <td class="practice-status" data-enhanced hidden><label><input type="checkbox" aria-label="Mark ${e(q.title)} as solved"></label></td>
      <td class="practice-title-cell"><div class="practice-title-line"><span class="practice-rank" aria-label="Rank ${i + 1}">${String(i + 1).padStart(2, '0')}</span><a class="practice-question-link" href="https://leetcode.com/problems/${e(q.slug)}/" aria-label="${e(q.title)} on LeetCode${q.premium ? ' Premium' : ''}">${e(q.title)}</a></div>
      <details class="practice-brief"><summary aria-label="${e(q.topic)} · Question brief for ${e(q.title)}${access}">${e(q.topic)}${access}</summary><p>${e(q.prompt)}</p><p class="practice-companies">On the ${names.join(', ')} ${names.length === 1 ? 'list' : 'lists'}.</p>${warmup}</details></td>
      <td><span class="practice-level" data-level="${q.difficulty}">${q.difficulty}</span></td>
      <td class="practice-company-column"><div class="practice-marks" role="img" aria-label="${names.join(', ')}" title="${names.join(', ')}">${logos}${overflow}</div></td></tr>`;
  }).join('');
  const progress = levels.map(level => {
    const total = questions.filter(q => q.difficulty === level).length;
    return `<li><span class="practice-level" data-level="${level}">${level}</span> <span><b data-progress-level="${level}">0</b> / ${total}</span></li>`;
  }).join('');
  return `<main id="main" class="practice-page"><header class="practice-banner"><div class="container practice-overview">
    <div class="practice-head"><div class="practice-heading">${company ? `<span class="practice-cover">${companyLogo(company, prefix)}</span>` : ''}<h1>${title}</h1></div>
    <p>${company ? `Practice ${questions.length} problems from community-reported ${company} interviews.` : `Work through ${questions.length} ranked LeetCode problems drawn from ${practiceCompanies.length} company interview lists.`}</p>
    <div class="practice-resume"><a id="practice-next" href="#problem-${e(questions[0].slug)}"><span>Start practicing</span> <span aria-hidden="true">↓</span></a><span id="practice-next-title">${e(questions[0].title)}</span></div></div>
    <section class="practice-progress" data-enhanced hidden aria-labelledby="progress-heading"><div class="practice-progress-heading"><h2 id="progress-heading">Your progress</h2><strong data-solved-total>0 / ${questions.length}</strong></div><progress id="practice-meter" aria-labelledby="progress-heading" value="0" max="${questions.length}"></progress><ul>${progress}</ul><p id="practice-storage">Solved problems are saved in this browser.</p></section></div></header>
    <div class="container practice-layout"><nav aria-label="Question lists" class="practice-switch"><details open><summary>Company lists <span>${company || 'Across companies'}</span></summary><div>${listLinks}</div></details></nav>
    <section id="ranked-problems" class="practice-problems" aria-labelledby="problem-heading"><div class="practice-list-caption"><h2 id="problem-heading" tabindex="-1">Ranked problems</h2><span id="practice-count" role="status">${questions.length} problems</span></div>
    <form id="practice-filter-form" class="practice-filters" role="search" data-enhanced hidden><label class="practice-search">${practiceIcon('search', prefix, 17)}<span class="sr-only">Search problems</span><input id="practice-query" type="search" placeholder="Search problems" autocomplete="off"></label>
    <label class="practice-choice"><span class="sr-only">Difficulty</span><select id="practice-difficulty" aria-label="Filter by difficulty"><option value="">All levels</option>${options(levels)}</select></label><label class="practice-choice"><span class="sr-only">Topic</span><select id="practice-topic" aria-label="Filter by topic"><option value="">All topics</option>${options(topics)}</select></label><label class="practice-unsolved"><input id="practice-unsolved" type="checkbox">Unsolved only</label></form>
    <table class="practice-table"><caption class="sr-only">${title}, ordered by rank</caption><thead><tr><th scope="col" class="practice-status" data-enhanced hidden><span class="practice-status-heading">Solved</span></th><th scope="col">Problem</th><th scope="col">Difficulty</th><th scope="col" class="practice-company-column">Company lists</th></tr></thead><tbody>${items}</tbody></table>
    <div id="practice-empty" hidden><strong>No matching problems</strong><button type="reset" form="practice-filter-form" id="practice-reset">Clear filters</button></div>
    <details class="practice-sources"><summary>How are questions ranked?</summary><p>Company lists follow community-reported interview frequency. Ties keep the source order. Where a list uses two sources, we keep the first list’s ranks and fill the remaining places with the highest-ranked distinct problems from the second.</p><p>Across companies, first place earns ${practiceLimit} points and each subsequent rank earns one fewer. We add each problem’s points and break ties alphabetically.</p><ul>${sources}</ul></details></section></div></main>`;
}
