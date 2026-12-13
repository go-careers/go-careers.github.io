import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { escapeHTML } from './jobs.mjs';
import { inspectRefresh } from './job-refresh.mjs';

const site = 'https://go-careers.github.io/';
const channel = '@gocareers';
const plural = (count, noun) => count + ' ' + noun + (count === 1 ? '' : 's');

export function announcement({ jobs, india, abroad, internships }) {
  if (!jobs.length) return '';
  const lines = ['💼 <b>' + plural(jobs.length, 'new startup opening') + ' on Go Careers</b>', ''];
  if (india) lines.push('🇮🇳 <a href="' + site + '">' + plural(india, 'job') + ' in India</a>');
  if (abroad) lines.push('🌍 <a href="' + site + 'relocation/">' + plural(abroad, 'job') + ' with relocation support</a>');
  if (internships) lines.push('🎓 Includes <a href="' + site + 'internships/">' + plural(internships, 'internship') + '</a>');
  return lines.join('\n');
}

// A successful Pages deployment can precede propagation to the public URL.
export async function verifyPages(jobs, request = fetch, retry = wait) {
  assert.ok(jobs.length > 0, 'No new listings to announce');
  const pending = new Set(jobs);
  for (let attempt = 0; attempt < 6 && pending.size; attempt++) {
    if (attempt) await retry(15000);
    const queue = [...pending];
    while (queue.length) {
      await Promise.all(queue.splice(0, 5).map(async job => {
        const url = site + (job.country ? 'relocation/' : 'jobs/') + job.id + '/';
        try {
          const response = await request(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
          const link = 'id="apply-link" class="button apply-button" href="' + escapeHTML(job.apply_url || job.source_url) + '"';
          if (response.ok && (await response.text()).includes(link)) pending.delete(job);
        } catch {
          // Retry only public page reads. Never automatically retry Telegram sends.
        }
      }));
    }
  }
  if (pending.size) throw new Error('Unverified public listings: ' + [...pending].map(job => job.id).join(', '));
}

async function telegram(method, body, token, request) {
  assert.ok(token, 'Missing TELEGRAM_BOT_TOKEN');
  let receipt;
  try {
    const response = await request('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify(body),
    });
    if (response.ok) receipt = await response.json();
  } catch {
    // The request URL contains the token. Do not include the original error in logs.
    throw new Error(method === 'sendMessage' ? 'Telegram delivery uncertain. Check the channel before retrying.'
      : 'Telegram bot check failed. Check connectivity.');
  }
  assert.ok(receipt?.ok && receipt.result, 'Telegram did not confirm ' + method + ' for ' + channel);
  return receipt.result;
}

export async function verifyBot(token, request = fetch) {
  const bot = await telegram('getMe', {}, token, request);
  assert.equal(bot.username?.toLowerCase(), 'go_careers_blr_bot', 'Unexpected Telegram bot');
  const member = await telegram('getChatMember', { chat_id: channel, user_id: bot.id }, token, request);
  assert.ok(member.status === 'administrator' && member.can_post_messages, 'Bot needs Post Messages in ' + channel);
}

export async function sendAnnouncement(text, token, request = fetch) {
  assert.ok(text, 'Missing Telegram message');
  const message = await telegram('sendMessage', {
    chat_id: channel, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  }, token, request);
  assert.ok(message.chat?.username?.toLowerCase() === channel.slice(1)
    && Number.isInteger(message.message_id), 'Telegram did not confirm delivery to ' + channel);
  return 'https://t.me/gocareers/' + message.message_id;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, file] = process.argv;
  if (mode === 'check-bot') {
    await verifyBot(process.env.TELEGRAM_BOT_TOKEN);
    console.log('Go Careers Bot can post to ' + channel + '. No message sent.');
  } else if (mode === 'verify') {
    const batch = inspectRefresh({ committed: true });
    await verifyPages(batch.jobs);
    writeFileSync(file, announcement(batch));
  } else if (mode === 'send') {
    console.log(await sendAnnouncement(readFileSync(file, 'utf8'), process.env.TELEGRAM_BOT_TOKEN));
  } else throw new Error('Use verify or send with a message path');
}
