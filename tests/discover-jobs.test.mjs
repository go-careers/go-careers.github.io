import test from 'node:test';
import assert from 'node:assert/strict';
import { boardSources, expansionSources, newLeads, parseBoard, scanBoards } from '../scripts/discover-jobs.mjs';

const today = '2026-12-15';
const keka = { kind: 'keka', url: 'https://acme.keka.com/careers/api/embedjobs/default/active/af-123', company: 'Acme' };
const simple = { title: 'Software Engineer', id: 17, publishedOn: '2026-11-15T10:00:00Z' };
const next = pageProps => '<script id="__NEXT_DATA__">' + JSON.stringify({ props: { pageProps } }) + '</script>';
const query = (key, data) => next({ dehydratedState: { queries: [{ queryKey: [key], state: { data } }] } });

test('source history only seeds recognized public routes and removes duplicates', () => {
  const list = boardSources([
    { source_api: keka.url + '?tracking=1' }, { source_api: keka.url, company: 'Acme' },
    { source_url: 'https://acme.hire.trakstar.com/jobs/123/' },
    { source_url: 'https://ats.rippling.com/acme/jobs/foo?x=2' },
    { source_api: 'https://apply.workable.com/api/v2/accounts/acme/jobs/foo' },
    { source_api: keka.url.replace('.com', '.com.example.org') },
    { source_api: keka.url.replace('acme', 'user@other') },
    { source_api: keka.url.replace('https:', 'http:') },
    { source_api: 'https://localhost/secret' },
  ]);
  assert.equal(list.length, boardSources([]).length + 4);
  assert.deepEqual(list.slice(0, 4).map(b => b.url), [
    keka.url, 'https://acme.hire.trakstar.com/', 'https://ats.rippling.com/acme/jobs',
    'https://apply.workable.com/api/v1/widget/accounts/acme',
  ]);
  assert.equal(list[0].company, 'Acme');
});

test('expansion rotates directories across Indian morning and evening runs and skips first-pass leads', () => {
  const morning = expansionSources(new Date('2026-12-15T09:00:00+05:30'));
  const evening = expansionSources(new Date('2026-12-15T19:00:00+05:30'));
  assert.notDeepEqual(morning, evening);
  const initial = new Set(boardSources([]).map(s => s.url));
  assert.ok(morning.every(s => !initial.has(s.url)));
  const board = { ...keka, jobs: parseBoard(keka, JSON.stringify([simple])) };
  const first = newLeads([board], [], today);
  assert.equal(first.length, 1);
  assert.deepEqual(newLeads([board], first, today), []);
});

test('discovery deduplicates history, respects the calendar cutoff and leaves unknown dates for verification', () => {
  const jobs = parseBoard(keka, JSON.stringify([
    simple, { ...simple, id: 18, publishedOn: '2026-11-14' }, { ...simple, id: 19, publishedOn: '2026-12-16' },
    { ...simple, id: 20, publishedOn: undefined }, { ...simple, id: 21 }, { ...simple, id: 22, title: 'Sales Engineer' },
  ]));
  const board = { ...keka, jobs: [...jobs, { ...jobs[0], url: 'https://unrelated.org/job' }] };
  const history = [{ application_url: 'https://acme.keka.com/careers/jobdetails/21/?ref=source' }];
  const leads = newLeads([board, board], history, today);
  assert.deepEqual(leads.map(j => j.url.split('/').at(-1)), ['17', '20']);
  assert.equal(leads[0].date_hint, '2026-11-15');
  assert.equal(leads[1].date_hint, undefined);
});

test('Workable, Rippling and Trakstar expose public job links', () => {
  const url = 'https://apply.workable.com/j/abcd';
  const board = { kind: 'workable', url: 'https://apply.workable.com/api/v1/widget/accounts/acme' };
  const jobs = parseBoard(board, JSON.stringify({ name: 'Acme', jobs: [{ url, title: 'Engineering Intern' }] }));
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(newLeads([{ ...board, jobs }], [{ apply_url: 'https://apply.workable.com/acme/j/abcd/apply/' }], today).length, 0);
  const html = query('job-posts', { items: [{ name: 'SRE', locations: [{ name: 'India' }] }] });
  assert.equal(parseBoard({ kind: 'rippling' }, html)[0].location, 'India');
  const [job] = parseBoard({ kind: 'trakstar', url: 'https://acme.hire.trakstar.com/' },
    '<a href="/jobs/xyz/"><h3 class="title">DevOps &amp; SRE</h3></a>');
  assert.equal(job.url, 'https://acme.hire.trakstar.com/jobs/xyz/');
  assert.equal(job.title, 'DevOps & SRE');
});

test('directory leads retain job identity, including renamed listings, and omit third-party client hiring', () => {
  const board = { kind: 'wellfound', url: 'https://wellfound.com/role/l/software-engineer/india' };
  const jobs = parseBoard(board, next({ apolloState: { data: {
    startup: { __typename: 'StartupResult', name: 'Acme', highlightedJobListings: [{ __ref: 'job' }] },
    job: { id: '1234', slug: 'new', title: 'SDE I', liveStartAt: Date.parse(today) / 1000 },
  } } }));
  assert.equal(jobs[0].date_hint, today);
  assert.equal(newLeads([{ ...board, jobs }], [{ source_url: 'https://wellfound.com/jobs/1234-old' }], today).length, 0);
  const html = query('jobListData', { data: { pageData: { jobs: [{ hiringForClient: true }, { headline: 'QA Intern' }] } } });
  assert.deepEqual(parseBoard({ kind: 'cutshort' }, html).map(j => j.title), ['QA Intern']);
  const yc = parseBoard({ kind: 'yc', url: 'https://www.ycombinator.com/jobs/role/all/india' },
    '<a class="link" href="/companies/acme/jobs/xyz-software-engineer">Software Engineer</a>');
  assert.equal(yc[0].company, 'acme');
  assert.equal(yc[0].url, 'https://www.ycombinator.com/companies/acme/jobs/xyz-software-engineer');
});

test('a blocked, malformed or unreachable board does not hide other results', async () => {
  const sources = ['a', 'b', 'c', 'd'].map(name => ({ ...keka, url: keka.url.replace('acme', name) }));
  const results = await scanBoards(sources, async (url, options) => {
    assert.equal(options.redirect, 'manual');
    if (url.startsWith('https://a.')) throw new Error('offline');
    if (url.startsWith('https://b.')) return { status: 403, ok: false };
    return { status: 200, ok: true, text: async () => url.startsWith('https://c.') ? '<html/>' : JSON.stringify([simple]) };
  });
  assert.deepEqual(results.map(r => r.jobs.length), [0, 0, 0, 1]);
  assert.ok(results.slice(0, 3).every(r => r.note));
  assert.equal(results[1].status, 403);
});
