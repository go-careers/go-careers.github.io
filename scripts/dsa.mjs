import { escapeHTML as e } from './jobs.mjs';

// The PNGs use the companies' own site icons. The three SVGs are from gilbarbara/logos
// at d6960edc1b7309d392c76e40d3a320df7f9ff85c.
const lists = {
  Amazon: {logo: 'practice-logos/amazon.png'},
  Google: {logo: 'practice-logos/google.svg'},
  Microsoft: {logo: 'practice-logos/microsoft.svg'},
  Meta: {logo: 'practice-logos/meta.svg'},
  Samsung: {logo: 'practice-logos/samsung.png', allTime: true},
  Tekion: {logo: 'companies/tekion.png', allTime: true},
  IBM: {logo: 'practice-logos/ibm.png'},
  Oracle: {logo: 'practice-logos/oracle.png', allTime: true},
  'J.P. Morgan': {
    logo: 'practice-logos/jp-morgan.png', allTime: true, snapshotDate: '2026-07-12',
    source: 'https://github.com/snehasishroy/leetcode-companywise-interview-questions/blob/e095c259cfd036e3ddb6886e84d7075c2faac477/jpmorgan/all.csv',
  },
  'Morgan Stanley': {logo: 'practice-logos/morgan-stanley.png', allTime: true},
};
export const practiceCompanies = Object.keys(lists);
export const practicePath = company => company ? `dsa/${company.toLowerCase().replaceAll('.', '').replaceAll(' ', '-')}/` : 'dsa/';

export function topQuestions(questions, company) {
  if (company) {
    return questions.filter(q => q.ranks[company]).sort((a, b) => a.ranks[company] - b.ranks[company]);
  }
  const score = q => Object.values(q.ranks).reduce((total, rank) => total + 21 - rank, 0);
  return [...questions].sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title, 'en')).slice(0, 20);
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
  const title = company ? `${company} problem set` : 'Interview problem set';
  const listLinks = [null, ...practiceCompanies].map(name => {
    const mark = name ? companyLogo(name, prefix) : practiceIcon('practice-lists', prefix);
    return `<a href="${prefix}${practicePath(name)}"${name === company ? ' aria-current="page"' : ''}><span class="practice-mark">${mark}</span>${name || 'Across companies'}</a>`;
  }).join('');
  const sources = (company ? [company] : practiceCompanies).map(name => {
    const list = lists[name];
    const csv = list.allTime ? '5. All.csv' : '3. Six Months.csv';
    const url = list.source || `${data.source}${encodeURIComponent(name)}/${encodeURIComponent(csv)}`;
    const date = formatDate.format(new Date(list.snapshotDate || data.snapshotDate));
    return `<li><a href="${e(url)}">${name}</a> · ${list.allTime ? 'All time' : 'Six months'} · ${date}</li>`;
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
    return `<tr data-problem="${e(q.slug)}" data-level="${e(q.difficulty)}" data-topic="${e(q.topic)}">
      <td class="practice-status" data-enhanced hidden><label><input type="checkbox" aria-label="Mark ${e(q.title)} as solved"></label></td>
      <td class="practice-title-cell"><div class="practice-title-line"><span class="practice-rank" aria-label="Rank ${i + 1}">${String(i + 1).padStart(2, '0')}</span><a class="practice-question-link" href="https://leetcode.com/problems/${e(q.slug)}/" aria-label="${e(q.title)} on LeetCode${q.premium ? ' Premium' : ''}">${e(q.title)}</a></div>
      <details class="practice-brief"><summary aria-label="${e(q.topic)} · Question brief for ${e(q.title)}${access}">${e(q.topic)}${access}</summary><p>${e(q.prompt)}</p><p class="practice-companies">Top 20 at ${names.join(', ')}.</p>${warmup}</details></td>
      <td><span class="practice-level" data-level="${q.difficulty}">${q.difficulty}</span></td>
      <td class="practice-company-column"><div class="practice-marks" role="img" aria-label="${names.join(', ')}" title="${names.join(', ')}">${logos}${overflow}</div></td></tr>`;
  }).join('');
  const progress = levels.map(level => {
    const total = questions.filter(q => q.difficulty === level).length;
    return `<li><span class="practice-level" data-level="${level}">${level}</span><span data-progress-level="${level}">0</span><span> / ${total}</span></li>`;
  }).join('');
  return `<main id="main" class="practice-page"><div class="container practice-layout">
    <header class="practice-head"><div class="practice-cover" aria-hidden="true">${company ? companyLogo(company, prefix) : practiceIcon('code', prefix, 32)}</div><div><h1>${title}</h1>
    <p>${company ? `20 DSA questions ranked by ${lists[company].allTime ? 'all-time' : 'six-month'} interview frequency reported for ${company}.` : `20 DSA questions ranked across ${practiceCompanies.length} company interview lists.`} Open a title on LeetCode or expand its topic for the question brief.</p></div></header>
    <aside class="practice-rail" aria-label="Study lists and progress"><nav aria-label="Question lists" class="practice-switch"><h2>Company lists</h2><div>${listLinks}</div></nav>
    <section class="practice-progress" data-enhanced hidden aria-labelledby="progress-heading"><h2 id="progress-heading">Your progress</h2><div class="practice-progress-body"><div class="practice-ring"><div><strong data-solved-total>0 / ${questions.length}</strong><span>Solved</span></div></div><ul>${progress}</ul></div><p id="practice-storage">Marked as solved in this browser.</p></section></aside>
    <section class="practice-problems" aria-label="Ranked problems"><form id="practice-filter-form" class="practice-filters" role="search" data-enhanced hidden><label class="practice-search">${practiceIcon('search', prefix, 17)}<span class="sr-only">Search problems</span><input id="practice-query" type="search" placeholder="Search problems" autocomplete="off"></label>
    <label class="practice-choice"><span>Difficulty</span><select id="practice-difficulty" aria-label="Filter by difficulty"><option value="">All levels</option>${options(levels)}</select></label><label class="practice-choice"><span>Topic</span><select id="practice-topic" aria-label="Filter by topic"><option value="">All topics</option>${options(topics)}</select></label></form>
    <div class="practice-list-caption"><h2>Ranked problems</h2><span id="practice-count" role="status">${questions.length} problems</span></div>
    <table class="practice-table"><caption class="sr-only">${title}, ordered by rank</caption><thead><tr><th scope="col" class="practice-status" data-enhanced hidden><span class="practice-status-heading">Solved</span></th><th scope="col">Problem</th><th scope="col">Difficulty</th><th scope="col" class="practice-company-column">Company lists</th></tr></thead><tbody>${items}</tbody></table>
    <div id="practice-empty" hidden><strong>No matching problems</strong><button type="reset" form="practice-filter-form" id="practice-reset">Clear filters</button></div>
    <details class="practice-sources"><summary>How are questions ranked?</summary><p>We rank DSA problems by community-reported interview frequency. When a six-month list has fewer than 20 problems, we use its all-time list. Ties follow the source order. Actual interviews vary by team and role.</p><p>The combined list awards 20 points for first place down to one point for twentieth in each company list. We add the points and break ties alphabetically.</p><ul>${sources}</ul></details></section></div></main>`;
}
