// Optional integration QA: uses the public tracker, intercepts every network request.
// UMAMI_SCRIPT_PATH must point to a downloaded https://cloud.umami.is/script.js.
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from '../scripts/build.mjs';
import { readJobs, activeJobs } from '../scripts/jobs.mjs';
import { locationOptions } from '../scripts/locations.mjs';
const sampleLocation = locationOptions(activeJobs(readJobs(await readFile(new URL('../data/jobs.csv', import.meta.url), 'utf8'))))[0];
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const tracker = await readFile(process.env.UMAMI_SCRIPT_PATH, 'utf8');
const output = await mkdtemp(join(tmpdir(), 'gocareers-tracking-'));
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {})});
const base = 'https://go-careers.github.io';
const events = [], errors = [];
let releaseTracker;
const trackerGate = new Promise(resolve => { releaseTracker = resolve; });
async function contextFor(mode = 'normal') {
  const context = await browser.newContext();
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'cloud.umami.is') {
      if (mode === 'blocked') return route.abort();
      if (mode === 'delayed') await trackerGate;
      return route.fulfill({contentType:'application/javascript',body:tracker});
    }
    if (url.hostname === 'gateway.umami.is') {
      events.push(JSON.parse(route.request().postData()));
      return route.fulfill({contentType:'application/json',body:'{}'});
    }
    if (url.origin === base || url.hostname === 'localhost') {
      const file = resolve(output, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
      assert.ok(file.startsWith(output + sep));
      const type = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'}[extname(file)];
      return route.fulfill({contentType:type,body:await readFile(file)});
    }
    // Employer and LinkedIn destinations are also intercepted; no applications or traffic sent.
    return route.fulfill({contentType:'text/html',body:'<p>Test destination</p>'});
  });
  return context;
}
const settle = page => page.waitForTimeout(450);
const pageviews = () => events.filter(event => !event.payload.name);
try {
  await build({output,production:true,siteURL:base});
  const context = await contextFor();
  const page = await context.newPage();
  await page.goto(base + '/?q=private%40example.com&utm_source=linkedin&utm_campaign=launch#opportunities', {referer:'https://example.com/?secret=test'});
  await settle(page);
  assert.equal(pageviews().length,1);
  assert.equal(pageviews()[0].payload.website,'e6cb80e5-9b47-4a06-823e-7d76c5c0e762');
  assert.equal(pageviews()[0].payload.url,'/?utm_source=linkedin&utm_campaign=launch');
  assert.equal(pageviews()[0].payload.referrer,'https://example.com/');
  await page.locator('#reset').click();
  const save = page.locator('.job-card:visible [data-save-id]').first();
  const savedId = await save.getAttribute('data-save-id');
  await save.click(); await settle(page);
  assert.deepEqual(events.filter(event=>event.payload.name==='job_saved').map(event=>event.payload.data),[{job_id:savedId}]);
  await save.click();
  await page.locator('#search').fill('python');
  await page.locator('#search').fill('no-results-check');
  await page.locator('#search-form').evaluate(form=>form.requestSubmit());
  await page.locator('#reset').click();
  await page.locator('#location').selectOption(sampleLocation.id);
  await page.locator('#reset').click();
  await page.locator('#next').click();
  await settle(page);
  assert.equal(events.length,4,'Only the submitted search and its empty outcome add events');
  assert.deepEqual(events.slice(2).map(({payload})=>payload.name).sort(), ['search_no_results','search_submitted']);
  for (const {payload} of events.slice(2)) {
    assert.deepEqual(payload.data,{board:'india',results:'0'});
    assert.equal(payload.url,'/?utm_source=linkedin&utm_campaign=launch');
  }
  assert.ok(!JSON.stringify(events).includes('no-results-check'));
  await page.locator('#search').fill('india');
  await page.locator('#search-form').evaluate(form=>form.requestSubmit());
  await settle(page);
  await page.locator('.job-card:visible h3 a').first().click();
  await settle(page);
  assert.equal(pageviews().length,2,'Job details use the pageview, not a separate job_view event');
  assert.ok(!pageviews()[1].payload.url.includes('return'));
  const popup = page.waitForEvent('popup');
  await page.locator('#apply-link').click();
  await (await popup).close();
  await settle(page);
  const apply = events.filter(event=>event.payload.name==='apply_click');
  assert.equal(apply.length,1);
  assert.equal(apply[0].payload.data,undefined,'Apply event reuses page URL; no chargeable custom properties');
  assert.ok(apply[0].payload.url.startsWith('/jobs/'));
  const networkPopup = page.waitForEvent('popup');
  await page.locator('[data-network="people"]').click();
  await (await networkPopup).close();
  await settle(page);
  assert.equal(events.length,8);
  const searches = events.slice(4).filter(({payload})=>payload.name?.startsWith('search_'));
  assert.deepEqual(searches.map(({payload})=>payload.name), ['search_submitted','search_result_open']);
  for (const {payload} of searches) {
    assert.deepEqual(payload.data,{board:'india',results:'21+'});
    assert.equal(payload.url,'/?utm_source=linkedin&utm_campaign=launch');
  }
  assert.ok(!JSON.stringify(events).includes('private@example.com'));

  const practiceStart = events.length;
  await page.getByRole('link', {name:'DSA interview practice'}).click();
  await settle(page);
  await page.getByRole('navigation', {name:'Question lists'}).getByRole('link', {name:'J.P. Morgan', exact:true}).click();
  await settle(page);
  assert.deepEqual(events.slice(practiceStart).map(({payload}) => [payload.url, payload.name]), [
    ['/dsa/', undefined], ['/dsa/jp-morgan/', undefined],
  ]);
  const actionStart = events.length;
  const query = page.getByRole('searchbox', {name:'Search problems'});
  await query.fill('private@example.com');
  await query.fill('two sum');
  await page.getByLabel('Filter by difficulty').selectOption('Easy');
  const problem = page.locator('[data-problem="two-sum"]');
  const brief = problem.locator('.practice-brief > summary');
  await brief.focus();
  await page.keyboard.press('Enter');
  await settle(page);
  await brief.click(); await brief.click();
  await problem.getByText('Reveal the indices').click();
  await problem.getByRole('checkbox').check();
  await page.reload();
  assert.ok(await problem.getByRole('checkbox').isChecked());
  await problem.getByRole('checkbox').uncheck();
  const problemLink = problem.getByRole('link', {name:'Two Sum on LeetCode'});
  await problemLink.focus(); await page.keyboard.press('Enter');
  await page.waitForURL('https://leetcode.com/problems/two-sum/');
  await settle(page);
  const actions = events.slice(actionStart).filter(({payload}) => payload.name);
  assert.deepEqual(actions.map(({payload}) => [payload.name, payload.data, payload.url]), [
    ['dsa_brief_open', {problem_id:'two-sum'}, '/dsa/jp-morgan/'],
    ['dsa_marked_solved', {problem_id:'two-sum'}, '/dsa/jp-morgan/'],
    ['dsa_leetcode_click', {problem_id:'two-sum'}, '/dsa/jp-morgan/'],
  ]);
  assert.equal(events.slice(actionStart).filter(({payload}) => !payload.name).length, 1, 'Only the reload adds a pageview');
  assert.ok(!JSON.stringify(events).includes('private@example.com'));

  await page.goto(base + '/dsa/');
  await settle(page);
  const middleStart = events.length;
  const newTab = context.waitForEvent('page');
  await problemLink.click({button:'middle'});
  await (await newTab).close();
  await settle(page);
  assert.deepEqual(events.slice(middleStart).map(({payload}) => [payload.name, payload.data, payload.url]), [
    ['dsa_leetcode_click', {problem_id:'two-sum'}, '/dsa/'],
  ]);
  await context.close();

  const initialCount = events.length;
  const preview = await contextFor();
  const local = await preview.newPage(); await local.goto('http://localhost/');
  await local.locator('.job-card:visible [data-save-id]').first().click();
  await settle(local); assert.equal(events.length,initialCount,'Localhost never sends analytics, even with production HTML');
  await preview.close();

  const blocked = await contextFor('blocked');
  const blockedPage = await blocked.newPage(); await blockedPage.goto(base);
  await blockedPage.locator('#location').selectOption(sampleLocation.id);
  assert.equal(await blockedPage.locator('.job-card:visible').count(),Math.min(20,sampleLocation.count));
  await blockedPage.locator('.job-card:visible [data-save-id]').first().click();
  await blockedPage.goto(base + '/dsa/meta/');
  await blockedPage.getByRole('checkbox', {name:'Mark Two Sum as solved'}).check();
  await blockedPage.getByRole('link', {name:'Two Sum on LeetCode'}).click();
  await blockedPage.waitForURL('https://leetcode.com/problems/two-sum/');
  await settle(blockedPage); assert.equal(events.length,initialCount);
  await blocked.close();

  const delayed = await contextFor('delayed');
  const delayedPage = await delayed.newPage(); await delayedPage.goto(base,{waitUntil:'commit'});
  await delayedPage.locator('#search-form:visible').waitFor();
  await delayedPage.locator('.job-card:visible [data-save-id]').first().click();
  const earlyPractice = await delayed.newPage();
  await earlyPractice.goto(base + '/dsa/amazon/', {waitUntil:'commit'});
  await earlyPractice.getByRole('checkbox', {name:'Mark Two Sum as solved'}).check();
  assert.equal(events.length,initialCount,'The app works while the tracker is still loading');
  releaseTracker(); await Promise.all([delayedPage.waitForLoadState('load'), earlyPractice.waitForLoadState('load')]);
  await settle(delayedPage);
  assert.equal(events.length,initialCount+4,'Each delayed tracker sends its pageview and queued action');
  assert.equal(events.filter(({payload}) => payload.name === 'dsa_marked_solved' && payload.url === '/dsa/amazon/').length, 1);
  assert.deepEqual(errors,[]);
  console.log('Analytics QA passed for job and DSA events, safe URLs, silent filters, previews, and blocked and delayed trackers. No requests reached Umami.');
} finally {
  releaseTracker();
  await browser.close();
  await rm(output,{recursive:true,force:true});
}
