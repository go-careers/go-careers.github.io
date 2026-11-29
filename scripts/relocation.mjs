import { activeJobs, escapeHTML as e, validDate } from './jobs.mjs';
import { indiaDate, windowEnd } from './job-window.mjs';
import { ingestionTime } from './ingestion.mjs';

const countryNames = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function relocationListings(rows, today) {
  if (!Array.isArray(rows)) throw new Error('Relocation listings must be an array.');
  const ids = new Set();
  const links = new Set();
  const jobs = rows.map(row => {
    const fail = message => { throw new Error(`Relocation job ${row?.id || '(unknown)'}: ${message}`); };
    if (!row || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id || '') || ids.has(row.id)) fail('invalid or duplicate id');
    for (const key of ['title', 'company', 'city', 'description', 'relocation_support', 'visa_support']) {
      if (typeof row[key] !== 'string' || !row[key].trim()) fail('missing ' + key);
    }
    if (row.experience !== undefined && (typeof row.experience !== 'string' || !row.experience.trim())) fail('experience must be non-empty text');
    if (!/^[A-Z]{2}$/.test(row.country) || ['IN', 'ZZ'].includes(row.country) || !countryNames.of(row.country)) fail('expected a destination country outside India');
    const source = new URL(row.source_url);
    if (source.protocol !== 'https:' || source.username || source.password || links.has(source.href)) fail('invalid or duplicate employer link');
    const ingested = ingestionTime(row.ingested_at);
    if (!ingested || !validDate(row.posted_date) || !validDate(row.verified_date) || row.verified_date < row.posted_date) fail('invalid publication, verification or ingestion date');
    if (row.expiry_date && (!validDate(row.expiry_date) || row.expiry_date < row.posted_date)) fail('invalid closing date');
    ids.add(row.id);
    links.add(source.href);
    return { ...row, ingested_at: ingested };
  });
  return activeJobs(jobs.filter(job => indiaDate(new Date(job.ingested_at)) <= today), today);
}

const flag = country => String.fromCodePoint(...[...country].map(letter => 0x1F1E6 + letter.charCodeAt(0) - 65));
const time = date => `<time datetime="${date}">${dateLabel.format(new Date(date))}</time>`;

export function relocationPage(jobs, companyMark) {
  const countries = [...new Set(jobs.map(job => job.country))].sort((a, b) => countryNames.of(a).localeCompare(countryNames.of(b)));
  const cards = jobs.map((job, index) => {
    const country = countryNames.of(job.country);
    const place = job.city === country ? country : `${job.city}, ${country}`;
    return `<article class="relocation-row" data-country="${job.country}" data-window-end="${windowEnd(job.posted_date)}" data-expiry="${job.expiry_date || ''}">
    <div class="relocation-role">
      <div class="relocation-card-top"><div class="relocation-identity">${companyMark(job, index)}<div><p class="relocation-company">${e(job.company)}</p>
        <p class="relocation-place"><span aria-hidden="true">${flag(job.country)}</span> ${e(place)}</p></div></div>
        <a class="row-link" href="${e(job.source_url)}" aria-label="View ${e(job.title)} at ${e(job.company)} on the employer’s site"><span>View<span class="opening-suffix"> opening</span></span> <span aria-hidden="true">↗</span></a></div>
      <h3>${e(job.title)}</h3>
      <dl class="relocation-experience"><dt>Years of experience</dt><dd>${e(job.experience ?? 'Not specified')}</dd></dl>
      <p class="relocation-description">${e(job.description)}</p>
    </div>
    <dl class="moving-support"><div><dt><span aria-hidden="true">📦</span> Moving assistance</dt><dd>${e(job.relocation_support)}</dd></div>
      <div><dt><span aria-hidden="true">🛂</span> Visa support</dt><dd>${e(job.visa_support)}</dd></div></dl>
    <p class="relocation-dates"><span>Posted ${time(job.posted_date)}</span><span>Checked ${time(job.verified_date)}</span></p>
  </article>`;
  }).join('');
  return `<main id="main" class="container collection-page relocation-page">
    <header class="relocation-hero"><div class="relocation-intro">
      <h1>Jobs abroad <em>with relocation</em></h1>
      <p>Find engineering jobs overseas and see what each employer offers for your move and visa.</p>
      <form class="relocation-search" id="relocation-search" role="search" hidden>
        <label class="sr-only" for="abroad-query">Search roles, companies or cities</label>
        <svg class="ui-icon" aria-hidden="true" width="19" height="19"><use href="../assets/navigation.svg#search"></use></svg>
        <input id="abroad-query" name="q" type="search" placeholder="Role, company or city" autocomplete="off">
        <button class="button" type="submit">Search</button>
      </form>
    </div><div class="relocation-photo"><img src="../assets/relocation-flight.webp" alt="" width="1152" height="740" fetchpriority="high"></div></header>
    <div class="relocation-directory">
      <aside class="destination-panel" id="destination-field" aria-label="Filter by destination" hidden>
        <h2 class="destination-heading">Destinations</h2>
        <div class="destination-choices" role="group" aria-label="Destinations">
          <button type="button" data-destination="" aria-pressed="true"><svg class="ui-icon" aria-hidden="true" width="18" height="18"><use href="../assets/navigation.svg#globe"></use></svg>All countries <span class="destination-total"></span></button>
          ${countries.map(code => `<button type="button" data-destination="${code}" aria-pressed="false"><span aria-hidden="true">${flag(code)}</span>${e(countryNames.of(code))}<span class="destination-total"></span></button>`).join('')}
        </div>
        <div class="destination-select filter-field"><label for="destination">Destination</label><select id="destination"><option value="" data-label="All countries">All countries</option>${countries.map(code => `<option value="${code}" data-label="${e(countryNames.of(code))}">${e(countryNames.of(code))}</option>`).join('')}</select></div>
      </aside>
      <section class="relocation-results" aria-labelledby="abroad-results-title"><div class="relocation-toolbar">
        <div class="relocation-heading"><h2 id="abroad-results-title" tabindex="-1">Open roles</h2><button id="abroad-clear-query" type="button" aria-label="Clear keyword search" hidden><span></span><b aria-hidden="true">×</b></button></div><p id="relocation-count" role="status">${jobs.length} ${jobs.length === 1 ? 'opening' : 'openings'}</p>
      </div><div class="relocation-list">${cards}</div>
      <div id="relocation-no-matches" class="empty-state" hidden><h3>No matching roles</h3><p>Try another role, company or destination.</p><button id="abroad-reset" type="button" class="button secondary">Clear filters</button></div>
      <div id="relocation-empty" class="empty-state"${jobs.length ? ' hidden' : ''}><h3>No current relocation openings</h3><p>Check back for newly verified roles or explore jobs in India.</p><a class="button secondary" href="../#opportunities">Browse jobs in India</a></div>
      </section>
    </div>
  </main>`;
}
