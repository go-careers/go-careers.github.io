import { escapeHTML as e } from './jobs.mjs';

export const practiceCompanies = ['Amazon', 'Google', 'Microsoft', 'Meta'];
export const practicePath = company => company ? `dsa/${company.toLowerCase()}/` : 'dsa/';

export function topQuestions(questions, company) {
  if (company) {
    return questions.filter(q => q.ranks[company]).sort((a, b) => a.ranks[company] - b.ranks[company]);
  }
  const score = q => Object.values(q.ranks).reduce((total, rank) => total + 21 - rank, 0);
  return [...questions].sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title, 'en')).slice(0, 20);
}

// Amazon's mark comes from the official amazon.jobs favicon. The other marks are from gilbarbara/logos
// at d6960edc1b7309d392c76e40d3a320df7f9ff85c (Google, Microsoft and Meta icons).
function companyLogo(name, prefix) {
  const extension = name === 'Amazon' ? 'png' : 'svg';
  return `<img class="practice-logo" src="${prefix}assets/practice-logos/${name.toLowerCase()}.${extension}" width="24" height="24" alt="">`;
}

function practiceIcon(name, prefix, size = 20) {
  return `<svg class="ui-icon" aria-hidden="true" width="${size}" height="${size}"><use href="${prefix}assets/navigation.svg#${name}"></use></svg>`;
}

const levels = ['Easy', 'Medium', 'Hard'];

export function practicePage(data, company, prefix) {
  const questions = topQuestions(data.questions, company);
  const date = new Intl.DateTimeFormat('en-GB', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(data.snapshotDate));
  const title = company ? `${company} problem set` : 'Interview problem set';
  const listLinks = [null, ...practiceCompanies].map(name => {
    const mark = name ? companyLogo(name, prefix) : practiceIcon('practice-lists', prefix);
    return `<a href="${prefix}${practicePath(name)}"${name === company ? ' aria-current="page"' : ''}><span class="practice-mark">${mark}</span>${name || 'Across companies'}</a>`;
  }).join('');
  const sources = practiceCompanies.map(name => `<a href="${e(data.source)}${name}/3.%20Six%20Months.csv">${name}</a>`).join(' · ');
  const topics = [...new Set(questions.map(q => q.topic))].sort();
  const options = values => values.map(value => `<option>${e(value)}</option>`).join('');
  const items = questions.map((q, i) => {
    const names = practiceCompanies.filter(name => q.ranks[name]);
    const logos = names.map(name => `<span class="practice-mark" title="${name}">${companyLogo(name, prefix)}</span>`).join('');
    const warmup = q.slug === 'two-sum' ? `<div class="practice-warmup"><p>Try <code>[2, 7, 11, 15]</code> with a target of <code>9</code>.</p><details><summary>Reveal the indices</summary><p><code>[0, 1]</code> points to 2 and 7.</p></details></div>` : '';
    return `<tr data-problem="${e(q.slug)}" data-level="${e(q.difficulty)}" data-topic="${e(q.topic)}">
      <td class="practice-status" data-enhanced hidden><label><input type="checkbox" aria-label="Mark ${e(q.title)} as solved"></label></td>
      <td class="practice-title-cell"><div class="practice-title-line"><span class="practice-rank" aria-label="Rank ${i + 1}">${String(i + 1).padStart(2, '0')}</span><a class="practice-question-link" href="https://leetcode.com/problems/${e(q.slug)}/" aria-label="${e(q.title)} on LeetCode">${e(q.title)}</a></div>
      <details class="practice-brief"><summary aria-label="${e(q.topic)} · Question brief for ${e(q.title)}">${e(q.topic)}</summary><p>${e(q.prompt)}</p><p class="practice-mobile-companies">Top 20 at ${names.join(', ')}.</p>${warmup}</details></td>
      <td><span class="practice-level" data-level="${q.difficulty}">${q.difficulty}</span></td>
      <td class="practice-company-column"><div class="practice-marks" role="img" aria-label="${names.join(', ')}">${logos}</div></td></tr>`;
  }).join('');
  const progress = levels.map(level => {
    const total = questions.filter(q => q.difficulty === level).length;
    return `<li><span class="practice-level" data-level="${level}">${level}</span><span data-progress-level="${level}">0</span><span> / ${total}</span></li>`;
  }).join('');
  return `<main id="main" class="practice-page"><div class="container practice-layout">
    <header class="practice-head"><div class="practice-cover" aria-hidden="true">${company ? companyLogo(company, prefix) : practiceIcon('code', prefix, 32)}</div><div><h1>${title}</h1>
    <p>${company ? `20 DSA questions ranked by reported frequency at ${company}.` : '20 DSA questions ranked across four company interview lists.'} Open a title on LeetCode or expand its topic for the question brief.</p></div></header>
    <aside class="practice-rail" aria-label="Study lists and progress"><nav aria-label="Question lists" class="practice-switch"><h2>Company lists</h2><div>${listLinks}</div></nav>
    <section class="practice-progress" data-enhanced hidden aria-labelledby="progress-heading"><h2 id="progress-heading">Your progress</h2><div class="practice-progress-body"><div class="practice-ring"><div><strong data-solved-total>0 / ${questions.length}</strong><span>Solved</span></div></div><ul>${progress}</ul></div><p id="practice-storage">Marked as solved in this browser.</p></section></aside>
    <section class="practice-problems" aria-label="Ranked problems"><form id="practice-filter-form" class="practice-filters" role="search" data-enhanced hidden><label class="practice-search">${practiceIcon('search', prefix, 17)}<span class="sr-only">Search problems</span><input id="practice-query" type="search" placeholder="Search problems" autocomplete="off"></label>
    <label class="practice-choice"><span>Difficulty</span><select id="practice-difficulty" aria-label="Filter by difficulty"><option value="">All levels</option>${options(levels)}</select></label><label class="practice-choice"><span>Topic</span><select id="practice-topic" aria-label="Filter by topic"><option value="">All topics</option>${options(topics)}</select></label></form>
    <div class="practice-list-caption"><h2>Ranked problems</h2><span id="practice-count" role="status">${questions.length} problems</span></div>
    <table class="practice-table"><caption class="sr-only">${title}, ordered by rank</caption><thead><tr><th scope="col" class="practice-status" data-enhanced hidden><span class="practice-status-heading">Solved</span></th><th scope="col">Problem</th><th scope="col">Difficulty</th><th scope="col" class="practice-company-column">Company lists</th></tr></thead><tbody>${items}</tbody></table>
    <div id="practice-empty" hidden><strong>No matching problems</strong><button type="reset" form="practice-filter-form" id="practice-reset">Clear filters</button></div>
    <details class="practice-sources"><summary>How are questions ranked?</summary><p>Each company list follows reported interview frequency in the six-month community snapshot dated <time datetime="${e(data.snapshotDate)}">${e(date)}</time>. Ties follow the source order. Actual interviews vary by team and role.</p><p>The combined list awards 20 points for first place down to one point for twentieth in each company list. We add the points and break ties alphabetically.</p><p>Source lists on GitHub · ${sources}</p></details></section></div></main>`;
}
