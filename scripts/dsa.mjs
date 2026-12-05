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

export function practicePage(data, company, prefix) {
  const questions = topQuestions(data.questions, company);
  const date = new Intl.DateTimeFormat('en-GB', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(data.snapshotDate));
  const listLinks = [null, ...practiceCompanies].map(name =>
    `<a href="${prefix}${practicePath(name)}"${name === company ? ' aria-current="page"' : ''}>${name || 'Across companies'}</a>`).join('');
  const sources = practiceCompanies.map(name => `<a href="${e(data.source)}${name}/3.%20Six%20Months.csv">${name}</a>`).join(' · ');
  const items = questions.map((q, i) => {
    const badges = company ? '' : `<span class="practice-companies">Top 20 at ${practiceCompanies.filter(name => q.ranks[name]).join(', ')}</span>`;
    return `<li><span class="practice-rank" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div class="practice-question"><h3><a href="https://leetcode.com/problems/${e(q.slug)}/" aria-label="${e(q.title)} on LeetCode">${e(q.title)} <span aria-hidden="true">↗</span></a></h3>
      <p>${e(q.prompt)}</p><div class="practice-tags"><span class="practice-difficulty" data-level="${e(q.difficulty)}">${e(q.difficulty)}</span><span>${e(q.topic)}</span>${badges}</div></div></li>`;
  }).join('');
  return `<main id="main" class="practice-page">
    <header class="practice-hero"><div class="container practice-hero-inner"><div class="intro">
      <h1>DSA interview <em>practice.</em></h1><p>Explore data structures and algorithms questions reported in interviews. Start with the combined top 20 or choose a company for its own list.</p></div>
      <div class="practice-example"><h2>Two Sum</h2><p>Which two values add up to 9?</p><div class="practice-array" aria-label="Input array"><code>2</code><code>7</code><code>11</code><code>15</code></div>
      <details><summary>Reveal the indices</summary><p><code>[0, 1]</code> points to 2 and 7.</p></details></div></div></header>
    <div class="container practice-content"><nav class="practice-switch" aria-label="Question lists">${listLinks}</nav>
    <section aria-labelledby="practice-heading"><div class="practice-list-heading"><h2 id="practice-heading">${company ? `${company} top 20` : 'Top 20 across companies'}</h2><p>Open any question on LeetCode ↗</p></div>
      <ol class="practice-list" role="list">${items}</ol></section>
    <details class="practice-sources"><summary>How are questions ranked?</summary>
      <p>Each company list follows reported interview frequency in the six-month community snapshot dated <time datetime="${e(data.snapshotDate)}">${e(date)}</time>. Ties follow the source order. Actual interviews vary by team and role.</p>
      <p>The combined list awards 20 points for first place down to one point for twentieth in each company list. We add the points and break ties alphabetically.</p>
      <p>Source lists on GitHub · ${sources}</p></details></div></main>`;
}
