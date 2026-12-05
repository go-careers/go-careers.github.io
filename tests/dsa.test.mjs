import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { practiceCompanies, practicePage, topQuestions } from '../scripts/dsa.mjs';

const data = JSON.parse(await readFile(new URL('../data/dsa-questions.json', import.meta.url)));

test('each company has 20 distinct ranked LeetCode questions with prompts', () => {
  assert.equal(new Set(data.questions.map(q => q.slug)).size, data.questions.length);
  for (const q of data.questions) {
    assert.match(q.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(q.title && q.topic && q.prompt);
    assert.ok(['Easy', 'Medium', 'Hard'].includes(q.difficulty));
    assert.ok(Object.keys(q.ranks).every(name => practiceCompanies.includes(name)));
  }
  for (const company of practiceCompanies) {
    const questions = topQuestions(data.questions, company);
    assert.deepEqual(questions.map(q => q.ranks[company]), Array.from({length: 20}, (_, n) => n + 1));
    const html = practicePage(data, company, '../../');
    for (const q of questions) assert.ok(html.includes('href="https://leetcode.com/problems/' + q.slug + '/"'));
    assert.equal((html.match(/href="https:\/\/leetcode\.com\/problems\//g) || []).length, 20);
  }
});

test('the combined top 20 adds rank points and breaks ties by title', () => {
  assert.equal(topQuestions(data.questions).length, 20);
  const questions = [
    {title: 'Second', ranks: {Meta: 1}},
    {title: 'First', ranks: {Amazon: 1}},
    {title: 'Shared', ranks: {Google: 4, Microsoft: 4}},
  ];
  assert.deepEqual(topQuestions(questions).map(q => q.title), ['Shared', 'First', 'Second']);
});
