import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { activeJobs, readJobs } from './jobs.mjs';
import { relocationListings } from './relocation.mjs';
import { indiaDate, windowStart } from './job-window.mjs';
import { ingestionTime } from './ingestion.mjs';
import { isInternship } from './browse.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const auditPattern = /^data\/job-runs\/\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ\.json$/;
const editable = /^(README\.md|data\/(jobs\.csv|(company-funding|company-linkedin|company-logos|job-sources|relocation-jobs|salary-research|source-search)\.json))$/;
const addition = /^(site\/companies\/[a-z0-9-]+\.png|data\/job-archive\/[0-9a-fTZ.-]+\.json)$/;

// Use the same checks before a cloud push and on its clean Pages checkout.
export function auditPath(diff) {
  const audits = [];
  for (const line of diff.trimEnd().split('\n')) {
    const [meta, path] = line.split('\t');
    const [, mode, , , action] = meta.split(' ');
    assert.equal(mode, '100644', 'Only regular, non-executable files can be published');
    if (action === 'A' && auditPattern.test(path)) audits.push(path);
    else assert.ok((action === 'M' && editable.test(path)) || (action === 'A' && addition.test(path)),
      'Unexpected refresh change to ' + path);
  }
  assert.equal(audits.length, 1, 'Expected one new timestamped run audit');
  return audits[0];
}

function canonical(link) {
  const url = new URL(link);
  for (const name of [...url.searchParams.keys()]) {
    if (/^(utm_.*|source|ref|gh_src|tab|trackingId)$/i.test(name)) url.searchParams.delete(name);
  }
  url.searchParams.sort();
  return url.origin + url.pathname.replace(/\/(application|apply)\/?$/i, '').replace(/\/$/, '') + url.search;
}

const destination = job => job.apply_url || job.source_url;
const https = url => typeof url === 'string' && url.startsWith('https://');
const hasEvidence = urls => Array.isArray(urls) && urls.some(https);

function checkSearch(run, count, today) {
  assert.equal(run.target, 10, 'The combined search target starts at 10');
  assert.equal(run.cap, 50, 'The combined refresh limit is 50');
  assert.equal(run.target_met, count >= run.target, 'Target status must reflect verified additions');
  if (run.target_met) return;

  assert.equal(run.search_window?.expanded_start, windowStart(today), 'Expand to the full posting window below 10');
  const hosts = new Set((run.sources || [])
    .filter(s => s.phase === 'expansion' && https(s.url) && s.checked_at && (s.status || s.note))
    .map(s => new URL(s.url).hostname.replace(/^www\./, '')));
  assert.ok(hosts.size >= 2, 'Record expansion attempts on at least two different hosts below 10');
  assert.ok(typeof run.shortfall_reason === 'string' && run.shortfall_reason.trim(), 'Explain the shortfall below 10');
  const counts = run.excluded_counts;
  assert.ok(counts && typeof counts === 'object' && !Array.isArray(counts)
    && Object.entries(counts).every(([key, value]) => key.trim() && Number.isSafeInteger(value) && value >= 0),
    'Report exclusions by reason below 10');
  assert.equal(run.reviewed_count, count + Object.values(counts).reduce((sum, n) => sum + n, 0),
    'Reviewed candidates must equal verified additions plus exclusions');
}

export function checkBatch({ run, before, india, abroad, sources, history = [], today = indiaDate() }) {
  assert.ok(run.status === 'complete' && run.run_date === today, 'Expected a completed run for today in India');
  assert.ok(ingestionTime(run.ingested_at) && indiaDate(new Date(run.ingested_at)) === today,
    'Expected the actual ingestion time for this run');
  const previous = new Map(before.map(job => [job.id, job]));
  const current = new Map([...india, ...abroad].map(job => [job.id, job]));
  assert.equal(current.size, india.length + abroad.length, 'Job IDs must be unique across both boards');
  for (const job of activeJobs(before, today)) {
    const kept = current.get(job.id);
    assert.ok(kept && kept.posted_date === job.posted_date && destination(kept) === destination(job)
      && kept.ingested_at === job.ingested_at, 'Unexpected removal, redating or redirection of ' + job.id);
  }

  const added = india.filter(job => !previous.has(job.id));
  const moved = abroad.filter(job => !previous.has(job.id));
  const jobs = [...added, ...moved];
  assert.ok(jobs.length <= 50, 'The combined refresh limit is 50');
  assert.deepEqual(added.map(j => j.id).sort(), [...run.added_ids].sort(), 'India audit mismatch');
  assert.deepEqual(moved.map(j => j.id).sort(), run.relocation_additions.map(j => j.id).sort(), 'Relocation audit mismatch');
  assert.deepEqual([run.added_count, run.relocation_added_count, run.combined_added_count],
    [added.length, moved.length, jobs.length], 'Audit totals do not match the feeds');
  checkSearch(run, jobs.length, today);
  assert.equal(activeJobs(added, today).length + relocationListings(moved, today).length,
    jobs.length, 'Inactive or future job in new batch');

  const ids = new Set();
  const links = new Set();
  function remember(record) {
    ids.add(record.id);
    for (const url of [record.apply_url, record.source_url, record.application_url].filter(https)) {
      links.add(canonical(url));
    }
  }
  for (const old of [...before, ...history]) remember(old);
  for (const job of jobs) {
    assert.ok(!job.is_demo && job.verified_date === today, 'Missing current verification for ' + job.id);
    const evidence = (job.country ? run.relocation_additions : sources).find(row => row.id === job.id);
    assert.ok(https(evidence?.source_url), 'Missing source for ' + job.id);
    if (job.country) {
      assert.ok(evidence.source_url === job.source_url && hasEvidence(evidence.ownership_sources)
        && hasEvidence(evidence.moving_evidence), 'Missing ownership or moving evidence for ' + job.id);
      assert.equal(indiaDate(new Date(job.ingested_at)), today, 'Unexpected relocation ingestion date');
    } else {
      assert.equal(evidence.application_url, job.apply_url, 'Application evidence mismatch for ' + job.id);
    }
    assert.ok(!ids.has(job.id) && ![destination(job), evidence.source_url, evidence.application_url]
      .filter(https).some(url => links.has(canonical(url))), 'Duplicate listing ' + job.id);
    remember(evidence);
  }
  return { jobs, india: added.length, abroad: moved.length, internships: jobs.filter(isInternship).length };
}

export function inspectRefresh({ committed = false, today = indiaDate() } = {}) {
  const base = committed ? 'HEAD^' : 'HEAD';
  const range = committed ? [base, 'HEAD'] : ['--cached', base];
  const audit = auditPath(git('diff', '--raw', '--no-renames', ...range));
  git('diff', '--check', ...range);
  if (!committed) git('diff', '--exit-code');
  const old = path => git('show', base + ':data/' + path);
  const history = JSON.parse(old('job-sources.json')).jobs;
  for (const name of readdirSync('data/job-runs')) {
    const file = 'data/job-runs/' + name;
    if (file === audit || !name.endsWith('.json')) continue;
    const prior = json(file);
    history.push(...(prior.relocation_additions || []), ...(prior.added_ids || []).map(id => ({ id })));
  }
  for (const name of readdirSync('data/job-archive').filter(name => name.endsWith('.json'))) {
    history.push(...json('data/job-archive/' + name).records.map(record => record.job));
  }
  return checkBatch({
    today, run: json(audit), history,
    before: [...readJobs(old('jobs.csv')), ...JSON.parse(old('relocation-jobs.json'))],
    india: readJobs(readFileSync('data/jobs.csv', 'utf8')),
    abroad: json('data/relocation-jobs.json'), sources: json('data/job-sources.json').jobs,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  assert.ok(['check', 'publish', 'committed'].includes(mode), 'Use check, publish or committed');
  const batch = inspectRefresh({ committed: mode === 'committed' });
  console.log('Verified %d additions (%d in India, %d abroad), including %d internships.',
    batch.jobs.length, batch.india, batch.abroad, batch.internships);
  if (mode === 'committed' && process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, 'count=' + batch.jobs.length + '\n');
  }
  if (mode === 'publish') {
    const branch = 'refs/heads/development-2';
    const base = git('rev-parse', 'HEAD').trim();
    const remote = () => git('ls-remote', '--exit-code', 'origin', branch).split('\t')[0];
    assert.equal(remote(), base, 'The board has changed. Start again from the latest default branch.');
    execFileSync('npm', ['run', 'check'], { stdio: 'inherit' });
    inspectRefresh();
    git('commit', '-m', 'Go Careers refresh: ' + batch.jobs.length + ' new listings on ' + indiaDate());
    git('push', 'origin', 'HEAD:' + branch);
    assert.equal(remote(), git('rev-parse', 'HEAD').trim(), 'Could not confirm the published revision');
    console.log('Pushed ' + remote() + '. Check the CSV job board workflow for deployment and Telegram status.');
  }
}
