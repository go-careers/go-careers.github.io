import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { practiceCompanies, practicePage, practicePath, topQuestions } from '../scripts/dsa.mjs';

const data = JSON.parse(await readFile(new URL('../data/dsa-questions.json', import.meta.url)));

test('new company routes match their ranked source and time window', () => {
  const cases = [
    ['Samsung', 'samsung', 'Samsung/5.%20All.csv', 'longest-increasing-subsequence'],
    ['Tekion', 'tekion', 'Tekion/5.%20All.csv', 'count-the-number-of-infection-sequences'],
    ['IBM', 'ibm', 'IBM/3.%20Six%20Months.csv', 'pythagorean-distance-nodes-in-a-tree'],
    ['Oracle', 'oracle', 'Oracle/5.%20All.csv', 'lru-cache'],
    ['J.P. Morgan', 'jp-morgan', 'jpmorgan/all.csv', 'group-anagrams'],
    ['Morgan Stanley', 'morgan-stanley', 'Morgan%20Stanley/5.%20All.csv', 'best-time-to-buy-and-sell-stock'],
  ];
  for (const [company, slug, source, first] of cases) {
    assert.ok(practiceCompanies.includes(company));
    assert.equal(practicePath(company), 'dsa/' + slug + '/');
    const html = practicePage(data, company, '../../');
    assert.ok(html.includes(source + '"'));
    assert.ok(html.includes(company === 'IBM' ? 'Six months' : 'All time'));
    if (company === 'IBM') assert.match(html, /IBM\/5\.%20All.csv">Ranks 25–30/);
    if (company === 'Tekion') assert.match(html, /tekion\/all.csv">Ranks 29–30/);
    assert.equal(topQuestions(data.questions, company)[0].slug, first);
  }
});

test('each company has 30 distinct ranked LeetCode questions with prompts', () => {
  assert.equal(new Set(data.questions.map(q => q.slug)).size, data.questions.length);
  for (const q of data.questions) {
    assert.match(q.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(q.title && q.topic && q.prompt);
    assert.ok(['Easy', 'Medium', 'Hard'].includes(q.difficulty));
    assert.ok(Object.keys(q.ranks).every(name => practiceCompanies.includes(name)));
  }
  for (const company of practiceCompanies) {
    const questions = topQuestions(data.questions, company);
    assert.deepEqual(questions.map(q => q.ranks[company]), Array.from({length: 30}, (_, n) => n + 1));
    const html = practicePage(data, company, '../../');
    for (const q of questions) assert.ok(html.includes('href="https://leetcode.com/problems/' + q.slug + '/"'));
    assert.equal((html.match(/href="https:\/\/leetcode\.com\/problems\//g) || []).length, 30);
  }
});

test('the combined top 30 adds rank points and breaks ties by title', () => {
  assert.equal(topQuestions(data.questions).length, 30);
  const questions = [
    {title: 'Second', ranks: {Meta: 1}},
    {title: 'First', ranks: {Amazon: 1}},
    {title: 'Shared', ranks: {Google: 14, Microsoft: 14}},
  ];
  assert.deepEqual(topQuestions(questions).map(q => q.title), ['Shared', 'First', 'Second']);
});
