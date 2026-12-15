// Run against the local preview with the same Playwright environment as tests/browser.mjs.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { practiceCompanies } from '../scripts/dsa.mjs';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE});
const base = new URL('dsa/', (process.env.PREVIEW_URL || 'http://localhost:4173').replace(/\/?$/, '/')).href;
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(base);
  const nav = page.getByRole('navigation', {name:'Question lists'});
  const lookup = page.getByRole('searchbox', {name:'Search problems'});
  const problems = page.locator('.practice-table tbody tr:visible');
  for (const name of [...practiceCompanies, 'Across companies']) {
    await nav.getByRole('link', {name,exact:true}).click();
    assert.equal(await nav.locator('[aria-current=page]').innerText(), name);
    assert.equal(await problems.count(), 30);
    assert.equal(await nav.locator('img').count(), practiceCompanies.length);
    assert.ok(await page.locator('.practice-logo').evaluateAll(logos => logos.every(logo => logo.complete && logo.naturalWidth > 0)));
  }
  await lookup.fill('two sum');
  await page.getByLabel('Filter by difficulty').selectOption('Easy');
  await page.getByLabel('Filter by topic').selectOption('Hash tables');
  assert.equal(await problems.count(), 1);
  assert.match(await problems.innerText(), /Two Sum/);
  await page.getByLabel('Filter by difficulty').selectOption('Hard');
  assert.equal(await problems.count(), 0);
  await page.getByRole('button', {name:'Clear filters'}).click();
  await lookup.waitFor();
  await page.waitForFunction(() => document.activeElement.id === 'practice-query');
  assert.equal(await problems.count(), 30);
  const solved = page.getByRole('checkbox', {name:'Mark Two Sum as solved',exact:true});
  await page.locator('#practice-next').click();
  assert.equal(await page.locator('a.practice-question-link:focus').innerText(), 'Two Sum');
  assert.ok(await page.locator('[data-problem="two-sum"] .practice-brief').evaluate(el => el.open));
  await page.getByLabel('Unsolved only').check();
  await solved.check();
  assert.equal(await problems.count(), 29);
  assert.ok(await solved.isHidden());
  assert.match(await page.locator('#practice-next').innerText(), /Continue practice/);
  assert.equal(await page.locator('#practice-meter').getAttribute('value'), '1');
  const other = await context.newPage();
  await other.goto(base + 'amazon/');
  assert.ok(await other.getByRole('checkbox', {name:'Mark Two Sum as solved'}).isChecked());
  assert.equal(await other.locator('[data-solved-total]').innerText(), '1 / 30');
  await other.getByRole('checkbox', {name:'Mark Two Sum as solved'}).uncheck();
  await page.waitForFunction(() => document.querySelector('[data-solved-total]').textContent === '0 / 30');
  await page.reload();
  assert.equal(await solved.isChecked(), false);
  for (const width of [1440,1024,768,390,320]) {
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Page overflow at ${width}px`);
    if (width === 390) {
      const picker = nav.locator('summary');
      // The media-query change handler closes the switcher after the viewport changes.
      await nav.getByRole('link', {name:'IBM'}).waitFor({state:'detached',timeout:3000});
      await picker.click();
      await nav.getByRole('link', {name:'IBM'}).click();
      assert.match(await page.locator('h1').innerText(), /IBM/);
      assert.ok(await picker.isVisible());
      assert.equal(await problems.count(), 30);
    }
    if (process.env.AXE_MODULE && [1440,390].includes(width)) {
      const {default: AxeBuilder} = await import(pathToFileURL(process.env.AXE_MODULE).href);
      const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      assert.deepEqual(results.violations.map(v => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]), []);
    }
  }
  const plain = await browser.newContext({javaScriptEnabled:false});
  const noJS = await plain.newPage();
  await noJS.goto(base);
  await noJS.getByRole('navigation', {name:'Question lists'}).getByRole('link', {name:'Google'}).click();
  assert.equal(await noJS.locator('.practice-question-link:visible').count(), 30);
  assert.ok(await noJS.locator('.practice-filters').isHidden());
  const brief = noJS.locator('[data-problem="two-sum"] .practice-brief');
  await brief.locator(':scope > summary').click();
  assert.match(await brief.innerText(), /Find the indices/);
  const unavailable = await browser.newContext();
  await unavailable.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } }));
  const privatePage = await unavailable.newPage();
  await privatePage.goto(base);
  await privatePage.getByRole('checkbox', {name:'Mark Two Sum as solved'}).check();
  assert.equal(await privatePage.locator('[data-solved-total]').innerText(), '1 / 30');
  assert.match(await privatePage.locator('#practice-storage').innerText(), /this visit/);
  for (const box of await privatePage.locator('.practice-status input').all()) await box.check();
  assert.match(await privatePage.locator('#practice-next').innerText(), /Review problems/);
  assert.equal(await privatePage.locator('#practice-next').getAttribute('href'), '#problem-heading');
  await privatePage.getByLabel('Unsolved only').check();
  assert.equal(await privatePage.locator('#practice-count').innerText(), '0 of 30 problems');
  await privatePage.getByRole('button', {name:'Clear filters'}).click();
  await privatePage.waitForFunction(() => document.querySelector('#practice-count').textContent === '30 problems');
  assert.deepEqual(errors, []);
  console.log('Practice lists passed company logo, filter, progress, no-JavaScript, mobile and keyboard checks.');
} finally { await browser.close(); }
