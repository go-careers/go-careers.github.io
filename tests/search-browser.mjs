// Run against the same preview as tests/browser.mjs, with the active jobs feed.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
const base = process.env.PREVIEW_URL || 'http://localhost:4173';
const errors = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport:{width,height:850}, hasTouch:width===390});
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://cloud.umami.is/**', route => route.abort());
    const search = page.locator('#search');
    const ids = selector => page.locator(selector).evaluateAll(rows => rows.map(r=>r.dataset.id));
    async function allResults(params) {
      await page.goto(base+'/?'+params);
      await search.waitFor();
      const rows = await ids('.job-card:visible');
      const pages = await page.locator('#page-select option').count();
      for (let i=2; i<=pages; i++) {
        await page.locator('#page-select').evaluate((el,n)=>{
          el.value = String(n);
          el.dispatchEvent(new Event('change'));
        },i);
        rows.push(...await ids('.job-card:visible'));
      }
      return rows;
    }
    for (const [q, equivalent] of [['internship','type=Internship'],['hybrid','mode=Hybrid'],
      ['hybrid+python','q=python&mode=Hybrid'],['nodejs','q=node.js'],['fullstack','q=full-stack']]) {
      assert.deepEqual(await allResults('q='+q), await allResults(equivalent), q+' results and order');
    }
    await page.goto(base+'/?mode=Hybrid');
    await search.fill('pythno');
    const choice = page.locator('[role="option"]').filter({hasText:/^Python\d/}).first();
    await choice.waitFor({timeout:4000});
    const count = Number(await choice.locator('span').innerText().then(text=>text.split(' ')[0]));
    await search.press('Escape');
    assert.equal(await search.getAttribute('aria-expanded'),'false');
    assert.equal(await search.inputValue(),'pythno');
    await search.press('ArrowDown');
    assert.equal(await search.getAttribute('aria-activedescendant'), await choice.getAttribute('id'));
    if (width === 390) await choice.tap();
    else await search.press('Enter');
    await page.waitForURL(url=>url.searchParams.get('q')==='python',{timeout:4000});
    assert.equal(new URL(page.url()).searchParams.get('mode'),'Hybrid');
    assert.ok((await page.locator('#result-count').innerText()).includes('of '+count+' opportunities'));
    await page.reload();
    assert.equal(await search.inputValue(),'python');
    await search.fill('nothing-found-0000');
    await search.blur();
    await page.locator('.search-alternatives button').first().click();
    assert.equal(new URL(page.url()).searchParams.get('mode'),'Hybrid');
    assert.ok((await ids('.job-card:visible')).length);
    await page.locator('.job-card:visible h3 a').first().click();
    await page.locator('#share:visible').waitFor();
    const first = new URL(page.url()).pathname;
    const similar = page.locator('.job-trail a');
    assert.ok(await similar.count());
    await similar.first().click();
    await page.waitForURL(url=>url.pathname!==first);
    await page.locator('#share:visible').waitFor();
    const second = new URL(page.url()).pathname;
    assert.notEqual(first,second);
    await page.goto(base);
    await page.locator('#recent-jobs summary').click();
    const history = page.locator('#recent-jobs a');
    assert.deepEqual(await history.evaluateAll(as=>as.map(a=>new URL(a.href).pathname)),[second,first]);
    await page.getByRole('button',{name:'Clear viewing history'}).click();
    await page.reload();
    assert.ok(await page.locator('#recent-jobs').isHidden());
    await page.locator('.browse-menu a[href="companies/"]').click();
    await page.locator('.company-directory a').first().click();
    assert.ok((await ids('.job-card:visible')).length>=2);
    await page.locator('.job-card h3 a').first().click();
    assert.ok(await page.locator('[aria-label="More openings"] a[href*="companies/"]').count());
    await page.goto(base+'/relocation/');
    const expected = await page.locator('.relocation-row').evaluateAll(rows=>rows
      .filter(row=>/\bintern(ship)?s?\b/i.test(row.querySelector('h3').textContent)).map(r=>r.dataset.id));
    await page.locator('#abroad-query').fill('intern');
    assert.deepEqual(await ids('.relocation-row:visible'),expected);
    await page.locator('#abroad-query').fill('');
    await page.locator('.country-pages a').first().click();
    assert.ok(await page.locator('.moving-support').count());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Search QA passed for desktop and touch, exact job IDs, autocomplete, filters, history and discovery links.');
} finally { await browser.close(); }
