import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditPath, checkBatch } from '../scripts/job-refresh.mjs';
import { announcement, sendAnnouncement, verifyBot, verifyPages } from '../scripts/announce-refresh.mjs';

const today = '2026-12-13';
const ingested_at = '2026-12-12T19:00:00Z'; // Already 13 December in India
const dates = { posted_date: '2026-12-10', verified_date: today };
const local = { ...dates, id: 'one', employment_type: 'Internship', apply_url: 'https://example.org/one/apply' };
const overseas = {
  ...dates, id: 'two', country: 'SG', city: 'Singapore', title: 'Software engineer',
  company: 'Example', description: 'Ship software.', ingested_at,
  source_url: 'https://example.org/two', relocation_support: 'Moving expenses', visa_support: 'Sponsorship',
};
function fixture(india = [local], abroad = [overseas]) {
  const count = india.length + abroad.length;
  return {
    india, abroad, today, before: [],
    sources: india.map(job => ({ id: job.id, application_url: job.apply_url, source_url: job.apply_url })),
    run: {
      status: 'complete', run_date: today, ingested_at,
      target: 10, cap: 50, target_met: count >= 10,
      ...(count < 10 && {
        search_window: { expanded_start: '2026-11-13' },
        sources: ['a.org', 'b.org'].map(host => ({
          phase: 'expansion', url: 'https://' + host + '/jobs', status: 200, checked_at: ingested_at,
        })),
        reviewed_count: count + 12, excluded_counts: { duplicate: 10, closed: 2 },
        shortfall_reason: 'Ten roles were already listed and two had closed.',
      }),
      added_ids: india.map(j => j.id), added_count: india.length,
      relocation_additions: abroad.map(({ id, source_url }) => ({
        id, source_url, ownership_sources: ['https://example.org/ownership'], moving_evidence: [source_url],
      })),
      relocation_added_count: abroad.length, combined_added_count: india.length + abroad.length,
    },
  };
}

test('a refresh must include one new audit and only regular data files', () => {
  const path = 'data/job-runs/2026-12-13T13-30-00Z.json';
  const added = ':000000 100644 0000000 b1d0eee A\t' + path;
  const modified = ':100644 100644 1234567 3456789 M\t';
  assert.equal(auditPath(added + '\n' + modified + 'data/jobs.csv\n'), path);
  for (const extra of [added, modified + 'scripts/jobs.mjs', modified + path, added.replace('100644', '120000')]) {
    assert.throws(() => auditPath(added + '\n' + extra));
  }
  assert.throws(() => auditPath(modified + 'data/jobs.csv'));
});

test('new totals exclude existing listings and count internships once across both boards', () => {
  const input = fixture([local], [{ ...overseas, title: 'Engineering intern' }]);
  const existing = { ...local, id: 'old', apply_url: 'https://example.org/old' };
  input.india.push(existing);
  input.before.push(existing);
  const batch = checkBatch(input);
  assert.equal(batch.jobs.length, 2);
  assert.equal(batch.internships, 2);
  const text = announcement(batch);
  assert.match(text, /2 new startup openings/);
  assert.match(text, /1 job with relocation/);
  assert.match(text, /Includes .*2 internships/);
  assert.deepEqual([...text.matchAll(/href="([^"]+)"/g)].map(match => match[1]), [
    'https://go-careers.github.io/', 'https://go-careers.github.io/relocation/', 'https://go-careers.github.io/internships/',
  ]);
  assert.equal(announcement(checkBatch(fixture([], []))), '');
});

test('stale or partial audits, missing proof, changed active jobs and masked reposts fail closed', () => {
  for (const edit of [
    f => { f.run.status = 'partial'; },
    f => { f.run.run_date = '2026-12-12'; },
    f => { f.run.combined_added_count++; },
    f => { f.run.added_ids[0] = 'another'; },
    f => { f.run.relocation_additions[0].moving_evidence = []; },
    f => { f.sources = []; },
    f => { f.india[0].posted_date = '2026-10-01'; },
    f => { f.before = [{ ...local, id: 'removed' }]; },
    f => { f.history = [{ source_url: 'https://example.org/one?utm_source=mirror' }]; },
    f => { f.history = [{ id: 'two' }]; },
    f => { f.sources[0].source_url = overseas.source_url; },
  ]) {
    const f = structuredClone(fixture());
    edit(f);
    assert.throws(() => checkBatch(f));
  }
});

test('short batches can publish after expanding and reconciling rejected candidates', () => {
  for (const edit of [
    f => { f.run.target_met = true; },
    f => { f.run.shortfall_reason = ' '; },
    f => { f.run.search_window.expanded_start = '2026-12-06'; },
    f => { f.run.sources[0].url = 'https://www.b.org/other'; },
    f => { f.run.sources[1].phase = 'initial'; },
    f => { f.run.excluded_counts.duplicate = -1; },
    f => { f.run.reviewed_count++; },
  ]) {
    const input = fixture([local], []);
    edit(input);
    assert.throws(() => checkBatch(input));
  }
  const blocked = fixture([local], []);
  blocked.run.sources[0].status = 403;
  assert.equal(checkBatch(blocked).jobs.length, 1);
});

test('the search target and cap apply across both feeds, including internships', () => {
  const many = Array.from({ length: 50 }, (_, i) => ({ ...local, id: 'i-' + i, apply_url: 'https://example.org/job/' + i }));
  assert.equal(checkBatch(fixture(many.slice(0, 8))).jobs.length, 9);
  assert.equal(checkBatch(fixture(many.slice(0, 9))).jobs.length, 10);
  const wrong = fixture(many.slice(0, 9));
  wrong.run.target_met = false;
  assert.throws(() => checkBatch(wrong), /Target status/);
  assert.equal(checkBatch(fixture(many.slice(1))).jobs.length, 50);
  assert.throws(() => checkBatch(fixture(many)), /combined refresh limit/);
});

test('public pages must expose the exact application link before an announcement', async () => {
  const requests = [];
  const link = url => '<a id="apply-link" class="button apply-button" href="' + url + '">';
  const response = text => ({ ok: true, text: async () => text });
  await verifyPages([local, overseas], async url => {
    requests.push(url);
    if (url.includes('/jobs/')) return response(link(local.apply_url));
    return response(requests.length === 2 ? '' : link(overseas.source_url));
  }, async () => {});
  assert.equal(requests.length, 3);
  assert.ok(requests.at(-1).endsWith('/relocation/two/'));
  await assert.rejects(verifyPages([local], async () => response(link(overseas.source_url)), async () => {}), /Unverified/);
});

test('bot checks never post and require channel posting permission', async () => {
  const methods = [];
  const botAPI = canPost => async url => {
    const method = url.split('/').at(-1);
    methods.push(method);
    const result = method === 'getMe' ? { id: 1, username: 'go_careers_blr_bot' }
      : { status: 'administrator', can_post_messages: canPost };
    return { ok: true, json: async () => ({ ok: true, result }) };
  };
  await verifyBot('test-token', botAPI(true));
  await assert.rejects(verifyBot('test-token', botAPI(false)), /Post Messages/);
  assert.deepEqual(methods, ['getMe', 'getChatMember', 'getMe', 'getChatMember']);
});

test('Telegram sends once, confirms the channel and suppresses sensitive errors', async () => {
  let calls = 0;
  const url = await sendAnnouncement('hello', 'test-token', async (url, options) => {
    calls++;
    assert.equal(new URL(url).hostname, 'api.telegram.org');
    assert.equal(JSON.parse(options.body).chat_id, '@gocareers');
    return { ok: true, json: async () => ({ ok: true, result: { message_id: 123, chat: { username: 'gocareers' } } }) };
  });
  assert.equal(url, 'https://t.me/gocareers/123');
  assert.equal(calls, 1);
  await assert.rejects(sendAnnouncement('hello', 'test-token', async () => ({ ok: false })), /did not confirm/);
  await assert.rejects(sendAnnouncement('hello', 'test-token', async url => { throw new Error(url); }),
    error => !String(error).includes('test-token') && /uncertain/.test(error.message));
});
