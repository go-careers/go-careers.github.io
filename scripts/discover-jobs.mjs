// Additional leads for human/agent verification. Never writes board data or calls a paid service.
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { indiaDate, windowStart } from './job-window.mjs';
import { readJobs, validDate } from './jobs.mjs';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const engineering = /\b(engineer\w*|developer\w*|sde\w*|swe|qa|sdet|devops|sre|mlops|platform|data scien\w*|scientist|architect|research\w*|software|full[- ]?stack|back[- ]?end|front[- ]?end|ai|ml|infrastructure|cto|technical lead|member of technical staff)\b/i;
const nonTechnical = /\b(sales|recruiter|marketing|business development|account executive|product manager|talent acquisition|community manager|chief of staff|annotation|language specialist)\b/i;
const clean = text => (text || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim();

function publicURL(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch { /* Some old source records have no API URL. */ }
}

// Only reconstruct known public board routes. Never use arbitrary links as fetch targets.
export function boardSources(records) {
  const boards = new Map();
  function add(kind, url, company) {
    if (!boards.get(url)?.company) boards.set(url, { kind, url, company });
  }
  for (const row of records) {
    for (const link of [row.source_api, row.source_url]) {
      const url = publicURL(link);
      if (!url) continue;
      const { hostname, origin, pathname } = url;
      if (/^[a-z0-9-]+\.keka\.com$/.test(hostname) &&
          /^\/careers\/api\/embedjobs\/default\/active\/[a-f0-9-]+$/i.test(pathname)) {
        add('keka', origin + pathname, row.company);
      } else if (/^[a-z0-9-]+\.hire\.trakstar\.com$/.test(hostname)) {
        add('trakstar', origin + '/', row.company);
      } else if (hostname === 'ats.rippling.com') {
        const tenant = pathname.match(/^\/([\w-]+)\/jobs\b/)?.[1];
        if (tenant) add('rippling', origin + '/' + tenant + '/jobs', row.company);
      } else if (hostname === 'apply.workable.com') {
        const tenant = pathname.match(/^\/api\/(?:v2|v1\/widget)\/accounts\/([\w-]+)(?:\/|$)/)?.[1];
        if (tenant) add('workable', origin + '/api/v1/widget/accounts/' + tenant, row.company);
      }
    }
  }
  for (const role of ['software-engineer', 'backend-engineer', 'frontend-engineer', 'full-stack-engineer',
    'machine-learning-engineer', 'data-engineer', 'devops-engineer']) {
    add('wellfound', 'https://wellfound.com/role/l/' + role + '/india');
  }
  for (const page of ['artificial-intelligence-ai-jobs', 'backend-developer-jobs-in-bangalore-bengaluru',
    'python-jobs-in-pune', 'devops-jobs', 'frontend-developer-jobs-in-hyderabad']) {
    add('cutshort', 'https://cutshort.io/jobs/' + page);
  }
  for (const place of ['india', 'bengaluru', 'singapore', 'london', 'paris', 'berlin', 'sydney', 'auckland']) {
    add('yc', 'https://www.ycombinator.com/jobs/role/all/' + place);
  }
  return [...boards.values()];
}

// Use different pages in consecutive morning and evening searches, even on the same date.
export function expansionSources(now = new Date()) {
  const slot = Math.floor((now.getTime() + 5.5 * 3600000) / (12 * 3600000));
  const cities = ['ahmedabad', 'bangalore-bengaluru', 'chennai', 'delhi-ncr-gurgaon-noida',
    'hyderabad', 'indore', 'jaipur', 'kochi-cochin', 'kolkata', 'mumbai', 'bhubaneswar', 'coimbatore'];
  const local = Array.from({ length: 4 }, (_, i) => 'python-jobs-in-' + cities[(slot * 4 + i) % cities.length]);
  return [
    ...['qa-engineer/india', 'data-scientist/india', 'software-engineer/india?page=2', 'backend-engineer/india?page=2',
      'frontend-engineer/india?page=2', 'software-engineer/india?page=' + (3 + slot % 4)]
      .map(path => ({ kind: 'wellfound', url: 'https://wellfound.com/role/l/' + path })),
    ...['remote-python-jobs', 'android-developer-jobs', 'ios-developer-jobs', 'fullstack-developer-jobs',
      'datascience-jobs', ...local].map(page => ({ kind: 'cutshort', url: 'https://cutshort.io/jobs/' + page })),
    ...['india', 'singapore', 'amsterdam', 'munich', 'stockholm', 'melbourne', 'auckland']
      .map(place => ({ kind: 'yc', url: 'https://www.ycombinator.com/jobs/role/software-engineer/' + place })),
  ];
}

function nextData(body) {
  const match = body.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error('Missing board data');
  return JSON.parse(match[1]).props.pageProps;
}

export function parseBoard({ kind, url, company }, body) {
  if (kind === 'keka') {
    return JSON.parse(body).map(j => ({
      company, title: j.title, url: new URL('/careers/jobdetails/' + j.id, url).href,
      location: j.jobLocations?.map(l => [l.city, l.countryName].filter(Boolean).join(', ')).join(' / '),
      date_hint: j.publishedOn?.slice(0, 10),
    }));
  }
  if (kind === 'workable') {
    const data = JSON.parse(body);
    return data.jobs.map(j => ({
      company: data.name || company, title: j.title, url: j.url,
      location: [j.city, j.country].filter(Boolean).join(', '), date_hint: j.published_on?.slice(0, 10),
    }));
  }
  if (kind === 'rippling') {
    const board = nextData(body).dehydratedState.queries.find(q => q.queryKey.includes('job-posts')).state.data;
    return board.items.map(j => ({
      company, title: j.name, url: j.url, location: j.locations?.map(l => l.name).join(' / '),
    }));
  }
  if (kind === 'wellfound') {
    const data = nextData(body).apolloState.data;
    return Object.values(data).filter(row => row?.__typename === 'StartupResult').flatMap(startup =>
      (startup.highlightedJobListings || []).map(ref => data[ref.__ref]).filter(Boolean).map(j => ({
        company: startup.name, title: j.title, url: 'https://wellfound.com/jobs/' + j.id + '-' + j.slug,
        location: j.locationNames?.join(' / '),
        date_hint: Number.isInteger(j.liveStartAt) && j.liveStartAt > 0 && j.liveStartAt < 1e10
          ? new Date(j.liveStartAt * 1000).toISOString().slice(0, 10) : undefined,
      })));
  }
  if (kind === 'cutshort') {
    const query = nextData(body).dehydratedState.queries.find(q => q.queryKey.includes('jobListData'));
    return query.state.data.data.pageData.jobs.filter(j => !j.hiringForClient).map(j => ({
      company: j.companyDetails?.name, title: j.headline, url: j.publicUrl, location: j.locationsText,
    }));
  }
  if (kind === 'trakstar') {
    return [...body.matchAll(/<a\b[^>]*href="(\/jobs\/[\w-]+\/?)"[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)]
      .map(([, path, title]) => ({ company, title: clean(title), url: new URL(path, url).href }));
  }
  if (kind === 'yc') {
    return [...body.matchAll(/<a\b[^>]*href="(\/companies\/([\w-]+)\/jobs\/[\w-]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
      .map(([, path, tenant, title]) => ({ company: tenant, title: clean(title), url: new URL(path, url).href }));
  }
  throw new Error('Unsupported board');
}

function listingKey(url) {
  if (!url) return;
  const { hostname, pathname } = url;
  let id;
  if (hostname === 'wellfound.com') id = pathname.match(/^\/jobs\/(\d+)/)?.[1];
  else if (hostname === 'apply.workable.com') id = pathname.match(/\/j\/([\w-]+)/)?.[1];
  else if (hostname === 'www.ycombinator.com') id = pathname.match(/^\/companies\/[\w-]+\/jobs\/(\w+)/)?.[1];
  else if (hostname === 'cutshort.io') id = pathname.match(/^\/job\/.+-(\w+)\/?$/)?.[1];
  else id = pathname.replace(/\/apply\/?$/, '').replace(/\/$/, '');
  if (id) return hostname + ':' + id;
}

export function newLeads(boards, history, today = indiaDate()) {
  const known = new Set(history.flatMap(j => [j.apply_url, j.source_url, j.application_url, j.url]).map(publicURL).map(listingKey));
  const cutoff = windowStart(today);
  const leads = [];
  for (const board of boards) {
    const host = new URL(board.url).hostname;
    for (const job of board.jobs) {
      const url = publicURL(job.url);
      const key = listingKey(url);
      if (!key || known.has(key) || url.hostname !== host) continue;
      if (!engineering.test(job.title) || nonTechnical.test(job.title)) continue;
      if (validDate(job.date_hint) && (job.date_hint < cutoff || job.date_hint > today)) continue;
      known.add(key);
      leads.push({ ...job, board: board.url, kind: board.kind });
    }
  }
  return leads.sort((a, b) => (b.date_hint || '').localeCompare(a.date_hint || ''));
}

export async function scanBoards(sources, request = fetch) {
  const queue = [...sources];
  const results = [];
  async function worker() {
    while (queue.length) {
      const source = queue.shift();
      const result = { ...source, checked_at: new Date().toISOString(), jobs: [] };
      try {
        const response = await request(source.url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
        result.status = response.status;
        if (response.ok) {
          result.jobs = parseBoard(source, await response.text());
          if (!result.jobs.length) result.note = 'No listings parsed. Check the source manually.';
        } else {
          await response.body?.cancel();
          result.note = 'Unavailable. Use another public source.';
        }
      } catch (error) {
        result.note = result.status ? 'Could not parse board' : error.cause?.code || error.name;
      }
      results.push(result);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return results.sort((a, b) => a.url.localeCompare(b.url));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const history = json('data/job-sources.json').jobs;
  const expand = process.argv[2] === '--expand';
  if (expand && process.argv[3]) history.push(...json(process.argv[3]).leads);
  const boards = await scanBoards(expand ? expansionSources() : boardSources(history));
  history.push(...json('data/relocation-jobs.json'), ...readJobs(readFileSync('data/jobs.csv', 'utf8')));
  for (const file of readdirSync('data/job-archive').filter(f => f.endsWith('.json'))) {
    history.push(...json('data/job-archive/' + file).records.map(r => r.job));
  }
  for (const file of readdirSync('data/job-runs').filter(f => f.endsWith('.json'))) {
    history.push(...(json('data/job-runs/' + file).relocation_additions || []));
  }
  const leads = newLeads(boards, history);
  const sources = boards.map(({ jobs, ...source }) => ({
    ...source, phase: expand ? 'expansion' : 'initial', records: jobs.length,
  }));
  console.log(JSON.stringify({ sources, leads }, null, 2));
}
