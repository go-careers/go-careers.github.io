import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { relocationListings, relocationPage } from '../scripts/relocation.mjs';
import { columns } from '../scripts/jobs.mjs';
import { build } from '../scripts/build.mjs';

const day = '2026-11-28';
const sample = {
  id: 'example-role', company: 'Example', title: 'Engineer <Data>', description: 'Build data tools.',
  city: 'Tokyo', country: 'JP', relocation_support: 'International moving allowance.', visa_support: 'Visa sponsorship available.',
  posted_date: '2026-10-28', verified_date: day, ingested_at: '2026-11-28T02:00:00Z',
  source_url: 'https://example.com/careers/engineer',
};

test('relocation requires an overseas destination, source and explicit support', () => {
  for (const change of [{country:'IN'}, {country:'ZZ'}, {country:'Tokyo'}, {relocation_support:' '},
    {visa_support:''}, {visa_status:'guaranteed'}, {experience:' '}, {experience:5}, {source_url:'javascript:void(0)'}, {source_url:'https://a:b@example.com'},
    {posted_date:'2026-02-30'}, {ingested_at:''}, {verified_date:'2025-01-01'}]) {
    assert.throws(() => relocationListings([{...sample, ...change}], day));
  }
  assert.throws(() => relocationListings([sample, sample], day), /duplicate/);
  assert.throws(() => relocationListings([sample, {...sample, id:'other'}], day), /duplicate/);
});

test('years of experience preserve employer qualifications and support older listings', () => {
  const render = job => relocationPage(relocationListings([job], day), () => '');
  assert.match(render(sample), /<dt>Years of experience<\/dt><dd>Not specified<\/dd>/);
  const qualified = {...sample, experience:'Around 5 years in R&D preferred'};
  assert.match(render(qualified), /<dt>Years of experience<\/dt><dd>Around 5 years in R&amp;D preferred<\/dd>/);
});

test('relocation filters retain each city, overlapping role families and qualified experience', () => {
  const facets = change => {
    const html = relocationPage([{...sample, ...change}], () => '');
    return JSON.parse(html.match(/data-filters="([^"]+)"/)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
  };
  assert.deepEqual(facets({city:'Munich or Berlin'}).city, ['Munich','Berlin']);
  assert.deepEqual(facets({title:'Engineering Manager - Data Platform'}).role, ['infrastructure','management']);
  assert.deepEqual(facets({experience:'8+ years in engineering, including 2+ years managing teams'}).experience, ['8+ years']);
  assert.deepEqual(facets({experience:'5+ years of relevant experience preferred'}).experience, ['5+ years preferred']);
  assert.deepEqual(facets({experience:'Around 5 years of JVM development'}).experience, ['Around 5 years']);
  assert.deepEqual(facets({}).experience, ['Not specified']);
  assert.deepEqual(facets({}).visa, ['unclassified']);
  assert.deepEqual(facets({visa_status:'assistance'}).visa, ['assistance']);
});

test('relocation uses the inclusive publication window, employer closing dates and first import order', () => {
  const later = {...sample, id:'later', source_url:'https://example.com/later', ingested_at:'2026-11-28T04:00:00Z'};
  assert.deepEqual(relocationListings([sample, later], day).map(job => job.id), ['later', 'example-role']);
  assert.equal(relocationListings([sample], '2026-11-29').length, 0);
  assert.equal(relocationListings([{...sample, expiry_date:'2026-11-27'}], day).length, 0);
  assert.equal(relocationListings([{...sample, expiry_date:day}], day).length, 1);
  assert.equal(relocationListings([sample], '2026-11-27').length, 0);
});

test('relocation is linked, readable without JavaScript and excluded from India totals', async t => {
  const output = await mkdtemp(join(tmpdir(), 'go-careers-relocation-'));
  t.after(() => rm(output, {recursive:true, force:true}));
  const options = {output, csv:columns.join(','), relocationJobs:[sample], today:day, siteURL:'https://example.com/board/'};
  assert.equal((await build(options)).active, 0);
  const read = path => readFile(join(output, path), 'utf8');
  assert.match(await read('index.html'), /href=".\/relocation\/"/);
  const index = await read('index.html');
  assert.match(index, /<div id="job-list"><\/div>/);
  assert.match(index, /<template id="relocation-bookmarks"><article class="job-card" data-abroad[^>]* data-id="relocation\/example-role"/);
  const page = await read('relocation/index.html');
  assert.match(page, /Engineer &lt;Data&gt;/);
  assert.match(page, /company-mark tone-\d+" aria-hidden="true">E<\/span>/);
  assert.match(page, /Moving assistance<\/dt><dd>International moving allowance/);
  assert.match(page, /Visa support<\/dt><dd>Visa sponsorship available/);
  assert.match(page, /aria-hidden="true">🇯🇵<\/span>/);
  assert.match(page, /Tokyo, Japan/);
  assert.match(page, /href="https:\/\/example.com\/careers\/engineer"/);
  assert.match(page, /href="\.\/example-role\/"/);
  const detail = await read('relocation/example-role/index.html');
  assert.match(detail, /<h1>Engineer &lt;Data&gt;<\/h1>/);
  assert.match(detail, /Moving assistance<\/dt><dd>International moving allowance/);
  assert.match(detail, /<dt>Experience<\/dt><dd>Not specified<\/dd>/);
  assert.match(detail, /id="apply-link"[^>]+href="https:\/\/example.com\/careers\/engineer"/);
  assert.match(detail, /rel="canonical" href="https:\/\/example.com\/board\/relocation\/example-role\/"/);
  assert.match(await read('sitemap.xml'), /board\/relocation\/example-role\//);
  assert.match(await read('sitemap.xml'), /board\/relocation\//);
  await build({...options, today:'2026-11-29'});
  assert.match(await read('relocation/index.html'), /id="relocation-empty" class="empty-state">/);
  assert.doesNotMatch(await read('relocation/index.html'), /example.com\/careers\/engineer/);
  assert.doesNotMatch(await read('sitemap.xml'), /board\/relocation\//);
  await assert.rejects(read('relocation/example-role/index.html'), {code:'ENOENT'});
});
