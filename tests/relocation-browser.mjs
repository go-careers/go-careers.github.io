import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { indiaDate, windowEnd } from '../scripts/job-window.mjs';
import { relocationListings } from '../scripts/relocation.mjs';

const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const engine = process.env.BROWSER || 'chromium';
const browser = await pw[engine].launch(engine === 'chromium' && process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
const base = process.env.PREVIEW_URL || 'http://localhost:4173';
const jobs = relocationListings(JSON.parse(await readFile(new URL('../data/relocation-jobs.json', import.meta.url))), indiaDate());
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route('https://cloud.umami.is/**', route => route.abort());
  await page.goto(base);
  const nav = page.getByRole('navigation', {name:'Main navigation'});
  for (const width of [1440, 390]) {
    await page.setViewportSize({width, height:812});
    for (const name of ['Applications', 'Saved jobs', 'Internships', 'Browse jobs', 'Jobs abroad with relocation', 'Browse jobs']) {
      const link = nav.getByRole('link', {name, exact:true});
      if (width === 390) {
        await link.focus();
        await link.press('Enter');
      } else await link.click();
      await nav.locator('[aria-current="page"]').and(link).waitFor();
      assert.equal(new URL(page.url()).hash, '', name + ' should open at the top');
      assert.equal(await page.evaluate(() => scrollY), 0);
    }
  }
  const views = page.getByRole('group', {name:'Job views'});
  const abroad = views.getByRole('link', {name:'Jobs abroad', exact:true});
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({width, height:812});
    const left = await views.getByRole('button', {name:'All jobs'}).boundingBox();
    const tab = await abroad.boundingBox();
    const right = await views.getByRole('button', {name:/Saved jobs/}).boundingBox();
    assert.ok(tab && left && right && left.x + left.width <= tab.x && tab.x + tab.width <= right.x);
    assert.ok(tab.y === left.y && tab.y === right.y && tab.y >= 0 && tab.y + tab.height <= 812, 'All three views are visible together at ' + width);
  }
  await abroad.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/relocation/');
  assert.ok(await page.getByRole('heading', {level:1, name:'Jobs abroad with relocation'}).isVisible());
  assert.equal(await page.locator('.relocation-toolbar button').count(), 0);
  assert.equal(await nav.locator('[aria-current]').count(), 1);
  assert.equal(await nav.getByRole('link', {name:'Jobs abroad with relocation'}).getAttribute('aria-current'), 'page');
  const links = page.locator('.relocation-row:visible .row-link');
  const sources = () => links.evaluateAll(nodes => nodes.map(node => node.href));
  assert.deepEqual(await sources(), jobs.map(job => job.source_url));
  assert.deepEqual(await page.locator('.relocation-row:visible .relocation-experience dd').allInnerTexts(),
    jobs.map(job => job.experience ?? 'Not specified'));
  const logos = new Map(JSON.parse(await readFile(new URL('../data/company-logos.json', import.meta.url))).logos.map(({company, file}) => [company, file]));
  const images = page.locator('.relocation-row img');
  assert.deepEqual(await images.evaluateAll(nodes => nodes.map(img => img.src.split('/').pop())),
    jobs.map(job => logos.get(job.company)).filter(Boolean));
  const visuals = page.locator('.relocation-hero img, .relocation-row img');
  await visuals.evaluateAll(async nodes => {
    for (const img of nodes) img.loading = 'eager';
    await Promise.all(nodes.map(img => img.decode()));
  });
  const destination = page.getByLabel('Destination', {exact:true});
  const panel = page.locator('#abroad-filters');
  const multipleCountries = new Set(jobs.map(job => job.country)).size > 1;
  if (multipleCountries) {
    const country = jobs.at(-1).country;
    assert.equal(await panel.evaluate(el => el.open), false);
    await panel.locator('summary').click();
    await destination.selectOption(country);
    const expected = jobs.filter(job => job.country === country).map(job => job.source_url);
    assert.deepEqual(await sources(), expected);
    assert.equal(new URL(page.url()).searchParams.get('country'), country);
    await page.reload();
    assert.equal(await destination.inputValue(), country);
    assert.deepEqual(await sources(), expected);
    await page.goto(new URL('?country=INVALID', page.url()).href);
    assert.deepEqual(await sources(), jobs.map(job => job.source_url));
  }
  if (jobs.length) {
    await page.setViewportSize({width:1280, height:900});
    const job = jobs[0];
    const listURL = page.url();
    await page.getByLabel('Company', {exact:true}).selectOption(job.company);
    await page.getByLabel('Visa support', {exact:true}).selectOption(job.visa_status ?? 'unclassified');
    const city = job.city.split(/\s+or\s+/i)[0];
    await page.getByLabel('City', {exact:true}).selectOption(city);
    const byCompanyVisa = jobs.filter(j => j.company === job.company && j.visa_status === job.visa_status);
    const narrowed = byCompanyVisa.filter(j => j.city.split(/\s+or\s+/i).includes(city));
    assert.deepEqual(await sources(), narrowed.map(j => j.source_url));
    const allCities = page.locator('#abroad-city option[value=""]');
    assert.equal(await allCities.textContent(), 'All cities (' + byCompanyVisa.length + ')');
    await page.getByLabel('Sort by', {exact:true}).selectOption('oldest');
    const ordered = [...narrowed].sort((a,b) => a.posted_date.localeCompare(b.posted_date));
    assert.deepEqual(await sources(), ordered.map(j => j.source_url));
    await page.reload();
    assert.deepEqual(await sources(), ordered.map(j => j.source_url));
    assert.equal(await page.getByLabel('Company', {exact:true}).inputValue(), job.company);
    await page.getByRole('button', {name:'Remove City filter: ' + city, exact:true}).click();
    assert.equal(new URL(page.url()).searchParams.has('city'), false);
    await page.getByRole('button', {name:'Clear all', exact:true}).click();
    assert.equal(new URL(page.url()).search, '?sort=oldest');
    await page.getByLabel('Sort by', {exact:true}).selectOption('');
    assert.deepEqual(await sources(), jobs.map(j => j.source_url));
    const week = new Date(Date.parse(indiaDate()) - 6 * 86400000).toISOString().slice(0,10);
    await page.goto(new URL('?posted=7&visa=invalid&sort=invalid', listURL).href);
    assert.equal(new URL(page.url()).search, '?posted=7');
    assert.deepEqual(await sources(), jobs.filter(j => j.posted_date >= week).map(j => j.source_url));
    await page.goto(listURL);
    const query = page.getByRole('searchbox', {name:'Search roles, companies or cities'});
    const text = job.company.toUpperCase();
    const heading = page.locator('#abroad-results-title');
    await query.fill(text);
    await query.press('Enter');
    assert.ok(await heading.evaluate(el => el === document.activeElement));
    assert.ok((await sources()).includes(job.source_url));
    assert.equal(new URL(page.url()).searchParams.get('q'), text);
    if (multipleCountries) {
      await destination.selectOption(job.country);
      assert.deepEqual(await page.locator('.relocation-row:visible').evaluateAll(rows => [...new Set(rows.map(row => row.dataset.country))]), [job.country]);
    }
    const filtered = await sources();
    assert.ok(filtered.includes(job.source_url));
    await page.setViewportSize({width:390, height:844});
    await page.reload();
    assert.deepEqual(await sources(), filtered);
    assert.equal(await query.inputValue(), text);
    if (multipleCountries) assert.equal(await destination.inputValue(), job.country);
    await panel.locator('summary').click();
    await page.getByRole('button', {name:/^Show \d+ openings?$/}).click();
    assert.equal(await panel.evaluate(el => el.open), false);
    assert.ok(await heading.evaluate(el => el === document.activeElement));
    const filteredURL = new URL(page.url());
    await page.locator('.relocation-row:visible .relocation-network-link').first().click();
    const network = page.getByRole('region', {name:'Find people at ' + job.company});
    await network.waitFor();
    assert.equal(await network.getByRole('link').count(), 3);
    assert.equal(new URL(page.url()).hash, '#network-heading');
    assert.equal(await page.getByRole('heading', {level:1}).textContent(), job.title);
    assert.equal(await page.locator('#apply-link').getAttribute('href'), job.source_url);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({width, height:844});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Detail fits at ' + width);
    }
    await page.locator('[data-save-id]').click();
    await page.locator('#mark-applied').click();
    await page.getByRole('link', {name:'Applications', exact:true}).click();
    await page.getByRole('link', {name:job.title, exact:true}).click();
    assert.ok(new URL(page.url()).pathname.endsWith('/relocation/' + job.id + '/'));
    await page.getByRole('link', {name:'Saved jobs', exact:true}).click();
    const savedTab = nav.locator('[data-nav-view="saved"][aria-current="page"]');
    await savedTab.waitFor();
    const visibleRows = page.locator('#job-list .job-card:visible');
    const abroadId = 'relocation/' + job.id;
    assert.equal(await visibleRows.count(), 1);
    assert.equal(await visibleRows.getAttribute('data-id'), abroadId);
    await page.locator('#all-view').click();
    assert.equal(await page.locator('#job-list [data-abroad]').count(), 0);
    const domesticSave = visibleRows.first().locator('.save-job');
    const domesticId = await domesticSave.getAttribute('data-save-id');
    await domesticSave.click();
    await page.locator('#saved-view').click();
    await page.reload();
    assert.equal(await page.locator('#saved-count').textContent(), '2');
    assert.deepEqual((await visibleRows.evaluateAll(rows => rows.map(r => r.dataset.id))).sort(), [domesticId, abroadId].sort());
    await page.locator('#filter-toggle').click();
    await page.locator('#company').selectOption(job.company);
    assert.equal(await visibleRows.count(), 1);
    await visibleRows.getByRole('link', {name:job.title, exact:true}).click();
    await page.getByRole('link', {name:'Back to your results', exact:false}).click();
    await savedTab.waitFor();
    assert.equal(new URL(page.url()).searchParams.get('saved'), '1');
    assert.equal(new URL(page.url()).hash, '#opportunities');
    assert.equal(await page.locator('#company').inputValue(), job.company);
    assert.equal(await visibleRows.getAttribute('data-id'), abroadId);
    await page.goto(new URL('../?saved=1', filteredURL.href).href);
    await visibleRows.locator('[data-save-id="' + abroadId + '"]').click();
    assert.equal(await visibleRows.count(), 1);
    assert.equal(await visibleRows.getAttribute('data-id'), domesticId);
    await page.goto(new URL('?saved=1', filteredURL.href).href);
    await page.waitForURL(url => url.searchParams.get('saved') === '1' && !url.pathname.endsWith('/relocation/'));
    assert.equal(await visibleRows.getAttribute('data-id'), domesticId);
    await page.goto(filteredURL.href);
    await page.locator('.relocation-row:visible h3 a').first().click();
    await page.getByRole('link', {name:'Back to your results', exact:false}).click();
    assert.equal(new URL(page.url()).search, filteredURL.search);
    await page.getByRole('button', {name:'Clear keyword search: ' + text}).click();
    assert.equal(await query.inputValue(), '');
    assert.deepEqual(await sources(), jobs.filter(row => !multipleCountries || row.country === job.country).map(row => row.source_url));
    await query.fill('no-matching-job-7f5066');
    assert.equal(await links.count(), 0);
    assert.ok(await page.getByRole('heading', {name:'No matching roles'}).isVisible());
    assert.ok(await page.locator('#relocation-empty').isHidden());
    await page.getByRole('button', {name:'Clear filters'}).click();
    assert.ok(await query.evaluate(el => el === document.activeElement));
    assert.deepEqual(await sources(), jobs.map(row => row.source_url));
    assert.equal(new URL(page.url()).search, '');
  }
  for (const width of [1440,1024,768,721,720,650,621,481,390,361,320]) {
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(() => {
      const header = document.querySelector('.brand').getBoundingClientRect();
      const nav = document.querySelector('.nav nav').getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth && (header.right <= nav.left || header.bottom <= nav.top) && nav.right <= innerWidth;
    }), 'Navigation or cards overflow at ' + width);
    if (jobs.length) assert.ok(await page.locator('#abroad-query').evaluate(input => {
      const ctx = document.createElement('canvas').getContext('2d');
      const style = getComputedStyle(input);
      ctx.font = style.fontSize + ' ' + style.fontFamily;
      return ctx.measureText(input.placeholder).width <= input.clientWidth;
    }), 'Relocation search prompt fits at ' + width);
  }
  if (process.env.AXE_MODULE && engine === 'chromium') {
    const axe = await import(pathToFileURL(process.env.AXE_MODULE).href);
    const Axe = axe.default.default || axe.default;
    const result = await new Axe({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    assert.deepEqual(result.violations.map(v => v.id), []);
  }
  const noJs = await browser.newPage({javaScriptEnabled:false});
  await noJs.goto(base);
  await noJs.getByRole('group', {name:'Job views'}).getByRole('link', {name:'Jobs abroad'}).click();
  assert.equal(await noJs.locator('.relocation-row:visible .relocation-detail-link').count(), jobs.length);
  assert.equal(await noJs.locator('#destination-field').isVisible(), false);
  if (jobs.length) {
    await noJs.locator('.relocation-detail-link').first().click();
    assert.ok(await noJs.locator('[data-network="recruiters"]').isVisible());
    assert.ok(await noJs.locator('#apply-link').isVisible());
    const last = jobs.map(job => [windowEnd(job.posted_date), job.expiry_date || '9999-12-31'].sort()[0]).sort().at(-1);
    await page.clock.install({time:new Date(last + 'T18:29:00Z')});
    await page.reload();
    await page.clock.fastForward(60001);
    assert.equal(await links.count(), 0);
    assert.ok(await page.locator('#relocation-empty').isVisible());
  }
  console.log(engine + ': verified ' + jobs.length + ' relocation postings, combined filters, contextual counts, sorting, navigation, mobile layout and expiry.');
} finally { await browser.close(); }
