import { activeJobs, escapeHTML as e, validDate } from './jobs.mjs';
import { indiaDate, windowEnd } from './job-window.mjs';
import { ingestionTime } from './ingestion.mjs';
import { roleTopics } from './browse.mjs';

const countryNames = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const visaLabels = new Map([
  ['sponsorship', 'Sponsorship offered'], ['conditional', 'Case by case'],
  ['assistance', 'Visa assistance'], ['confirm', 'Confirm with employer'],
]);
const roles = [...roleTopics.filter(([key]) => !['mobile','leadership','platform','data-engineering'].includes(key)),
  ['data-engineering', 'Data engineering', /\b(?:data engineer\w*|analytics engineer\w*|dataops|etl)\b/i],
  ['infrastructure', 'Cloud and infrastructure', /\b(cloud|infrastructure|platforms?)\b/i],
  ['management', 'Engineering leadership', /\b(manager|head of|director)\b/i],
  ['robotics', 'Robotics and embedded', /\b(robot(?:ic|ics)?|embedded|controls engineer)\b/i],
  ['research', 'Research', /\b(research|postdoc\w*)\b/i],
  ['mobile', 'Mobile engineering', /\b(mobile|android|ios)\b/i],
  ['solutions', 'Solutions engineering', /\b(solutions?|forward deployed)\b/i],
];
const roleLabels = new Map(roles.map(([key, label]) => [key, label]));
roleLabels.set('other', 'Other roles');

function advertisedExperience(text) {
  if (!text) return 'Not specified';
  // Keep qualifiers on the primary duration. A secondary skill can have its own requirement.
  const duration = text.match(/^(?:(?:around|at least|up to|at most|approximately)\s+)?\d+(?:\.\d+)?(?:\s*(?:[-–—]|to)\s*\d+)?\+?\s+years?\b/i);
  if (!duration) return 'See listing';
  return duration[0] + (/\bpreferred\b/i.test(text.split(/,|;/)[0]) ? ' preferred' : '');
}

function jobFilters(job) {
  const families = roles.filter(([, , pattern]) => pattern.test(job.title)).map(([key]) => key);
  return {
    country: [job.country], city: [...new Set(job.city.split(/\s+or\s+/i))], company: [job.company],
    visa: [job.visa_status ?? 'unclassified'], role: families.length ? families : ['other'],
    experience: [advertisedExperience(job.experience)],
  };
}

export function relocationListings(rows, today) {
  if (!Array.isArray(rows)) throw new Error('Relocation listings must be an array.');
  const ids = new Set();
  const links = new Set();
  const jobs = rows.map(row => {
    const fail = message => { throw new Error(`Relocation job ${row?.id || '(unknown)'}: ${message}`); };
    if (!row || typeof row.id !== 'string' || row.id.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) || ids.has(row.id)) fail('invalid or duplicate id');
    for (const key of ['title', 'company', 'city', 'description', 'relocation_support', 'visa_support']) {
      if (typeof row[key] !== 'string' || !row[key].trim()) fail('missing ' + key);
    }
    if (row.experience !== undefined && (typeof row.experience !== 'string' || !row.experience.trim())) fail('experience must be non-empty text');
    if (row.visa_status !== undefined && !visaLabels.has(row.visa_status)) fail('unknown visa_status');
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
export const relocationPlace = job => {
  const country = countryNames.of(job.country);
  return job.city === country ? country : `${job.city}, ${country}`;
};
export const movingSupport = job => `<dl class="moving-support">
  <div><dt><span aria-hidden="true">📦</span> Moving assistance</dt><dd>${e(job.relocation_support)}</dd></div>
  <div><dt><span aria-hidden="true">🛂</span> Visa support</dt><dd>${e(job.visa_support)}</dd></div></dl>`;

export function regionTerms(country) {
  if ('AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH UA GB VA'.split(' ').includes(country)) return 'Europe European';
  if (['CA','US','MX'].includes(country)) return 'North America';
  if (['JP', 'SG'].includes(country)) return country === 'SG' ? 'Southeast Asia' : 'East Asia';
  if (['NZ','AU'].includes(country)) return 'Oceania';
  return '';
}

export function relocationPage(jobs, companyMark, linkedinCompanies = new Map(), destinations = '') {
  const facets = jobs.map(jobFilters);
  const fields = [
    ['country', 'Destination', 'All countries', code => countryNames.of(code)],
    ['city', 'City', 'All cities'], ['company', 'Company', 'All companies'],
    ['visa', 'Visa support', 'Any visa support', key => visaLabels.get(key) ?? 'Not classified'],
    ['role', 'Role family', 'All role families', key => roleLabels.get(key)],
    ['experience', 'Advertised experience', 'Any experience'],
  ];
  const option = ([value, label]) => `<option value="${e(value)}" data-label="${e(label)}">${e(label)}</option>`;
  const select = (key, label, any, options) => {
    const id = key === 'country' ? 'destination' : 'abroad-' + key;
    return `<div class="filter-field"><label for="${id}">${label}</label><select id="${id}" data-abroad-filter="${key}">${[['', any], ...options].map(option).join('')}</select></div>`;
  };
  const filters = fields.map(([key, label, any, display = value => value]) => {
    const values = [...new Set(facets.flatMap(facet => facet[key]))];
    const options = values.map(value => [value, display(value)]).sort((a, b) => a[1].localeCompare(b[1], 'en', {numeric:true}));
    return select(key, label, any, options);
  }).join('') + select('posted', 'Date posted', 'Any date', [['1', 'Today'], ['7', 'Last 7 days'], ['14', 'Last 14 days']]);
  const cards = jobs.map((job, index) => {
    return `<article class="relocation-row" data-id="relocation/${e(job.id)}" data-country="${job.country}" data-region="${regionTerms(job.country)}" data-filters="${e(JSON.stringify(facets[index]))}" data-posted="${job.posted_date}" data-window-end="${windowEnd(job.posted_date)}" data-expiry="${job.expiry_date || ''}">
    <div class="relocation-role">
      <div class="relocation-card-top"><div class="relocation-identity">${companyMark(job, index)}<div><p class="relocation-company">${e(job.company)}</p>
        <p class="relocation-place"><span aria-hidden="true">${flag(job.country)}</span> ${e(relocationPlace(job))}</p></div></div>
        <a class="row-link" href="${e(job.source_url)}" aria-label="Apply for ${e(job.title)} at ${e(job.company)} on the employer’s site">Apply <span aria-hidden="true">↗</span></a></div>
      <h3><a class="relocation-detail-link" href="./${e(job.id)}/">${e(job.title)}</a></h3>
      <dl class="relocation-experience"><dt>Years of experience</dt><dd>${e(job.experience ?? 'Not specified')}</dd></dl>
      <p class="relocation-description">${e(job.description)}</p>
    </div>
    ${movingSupport(job)}
    <div class="relocation-card-footer"><p class="relocation-dates"><span>Posted ${time(job.posted_date)}</span><span>Checked ${time(job.verified_date)}</span></p>
      ${linkedinCompanies.has(job.company) ? `<a class="relocation-network-link" href="./${e(job.id)}/#network-heading" aria-label="Find recruiters and connections at ${e(job.company)}">Recruiters &amp; connections <span aria-hidden="true">→</span></a>` : ''}</div>
  </article>`;
  }).join('');
  return `<main id="main" class="container collection-page relocation-page">
    <header class="relocation-hero"><div class="relocation-intro">
      <h1>Jobs abroad <em>with relocation</em></h1>
      <p>Find engineering jobs overseas and see what each employer offers for your move and visa.</p>
      <form class="relocation-search" id="relocation-search" role="search" hidden>
        <label class="sr-only" for="abroad-query">Search roles, companies or cities</label>
        <svg class="ui-icon" aria-hidden="true" width="19" height="19"><use href="../assets/navigation.svg#search"></use></svg>
        <input id="abroad-query" name="q" type="search" placeholder="Role, company, city" autocomplete="off">
        <button class="button" type="submit">Search</button>
      </form>
    </div><div class="relocation-photo"><img src="../assets/relocation-flight.webp" alt="" width="1152" height="740" fetchpriority="high"></div></header>
    ${destinations}<div class="relocation-directory">
      <aside class="destination-panel" id="destination-field" aria-label="Relocation job filters" hidden>
        <details id="abroad-filters" class="advanced-filters" open>
          <summary>Filters <span id="abroad-filter-count"></span></summary>
          <div class="abroad-fields">${filters}
            <button type="button" id="abroad-show-results" class="button">Show results</button>
          </div>
        </details>
      </aside>
      <section class="relocation-results" aria-labelledby="abroad-results-title"><div class="relocation-toolbar">
        <div class="relocation-heading"><h2 id="abroad-results-title" tabindex="-1">Open roles</h2><p id="relocation-count" role="status">${jobs.length} ${jobs.length === 1 ? 'opening' : 'openings'}</p></div>
        <div class="filter-field abroad-sort" hidden><label for="abroad-sort">Sort by</label><select id="abroad-sort"><option value="">Recently added</option><option value="newest">Newest posted</option><option value="oldest">Oldest posted</option></select></div>
      </div><div class="abroad-chips" id="abroad-active" role="group" aria-label="Active relocation filters" hidden></div><div class="relocation-list">${cards}</div>
      <div id="relocation-no-matches" class="empty-state" hidden><h3>No matching roles</h3><p>Try another role, company or destination.</p><button id="abroad-reset" type="button" class="button secondary">Clear filters</button></div>
      <div id="relocation-empty" class="empty-state"${jobs.length ? ' hidden' : ''}><h3>No current relocation openings</h3><p>Check back for newly verified roles or explore jobs in India.</p><a class="button secondary" href="../#opportunities">Browse jobs in India</a></div>
      </section>
    </div>
  </main>`;
}
