import { isInternship, roleTopics } from './browse.mjs';
import { jobLocations } from './locations.mjs';
import { relocationPlace } from './relocation.mjs';
import { terms } from '../site/search.js';

const slug = text => text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const names = new Intl.DisplayNames('en', {type:'region'});
export const jobPath = job => (job.country ? 'relocation/' : 'jobs/') + job.id + '/';
export const jobPlace = job => job.country ? relocationPlace(job) : job.location;

function groupBy(jobs, field) {
  const groups = new Map();
  for (const job of jobs) {
    if (!groups.has(job[field])) groups.set(job[field], []);
    groups.get(job[field]).push(job);
  }
  return [...groups].sort(([a,x],[b,y]) => y.length - x.length || a.localeCompare(b));
}

export function companyPages(jobs) {
  const taken = new Set();
  return groupBy(jobs, 'company').filter(([,rows]) => rows.length >= 2).map(([label,rows]) => {
    let key = slug(label) || 'company';
    while (taken.has(key)) key += '-jobs';
    taken.add(key);
    return {label, path:'companies/' + key + '/', jobs:rows, heading:'Engineering jobs at ' + label};
  });
}

export function countryPages(jobs) {
  return groupBy(jobs, 'country').map(([code,rows]) => {
    const label = names.of(code);
    const key = slug(label) || code.toLowerCase();
    const path = 'relocation/' + key + '/';
    if (jobs.some(j => jobPath(j) === path)) throw new Error('Relocation path collision for ' + label);
    return {label, path, jobs:rows, heading:'Jobs with relocation to ' + (['GB','US','NL'].includes(code) ? 'the ' : '') + label};
  });
}

const generic = new Set(['engineer','developer','software','and','of','the','in','a','for','or','to','ii','iii','senior','sr','staff','lead','principal','i']);
function profile(job) {
  return {
    job, internship:isInternship(job),
    titles:new Set(terms(job.title).filter(t => !generic.has(t))),
    skills:new Set((job.skills || []).map(s => s.toLowerCase())),
    topics:new Set(roleTopics.filter(([, , pattern]) => pattern.test(job.title)).map(([key]) => key)),
    places:new Set(job.country ? [job.country] : jobLocations(job.location, job.work_mode).map(p => p.id)),
  };
}

const overlap = (a,b) => [...a].filter(t => b.has(t)).length;
export function relatedJobs(jobs) {
  const profiles = jobs.map(profile);
  const similar = new Map();
  for (const a of profiles) {
    const ranked = profiles.filter(b => b !== a).map(b => {
      const score = 6 * overlap(a.titles,b.titles) + 4 * overlap(a.topics,b.topics) +
        2 * Math.min(4,overlap(a.skills,b.skills)) + 2 * overlap(a.places,b.places) +
        Number(a.job.company === b.job.company) + (a.internship === b.internship ? 3 : -8);
      return { job:b.job, score };
    }).sort((x,y) => y.score - x.score);
    similar.set(a.job, ranked.slice(0,3).map(r => r.job));
  }
  return similar;
}

// Leave the employer title intact on the page and distinguish repeated titles in search results.
const specialties = new Map([
  ['onetrust-8405054', 'Framework team'],
  ['onetrust-8380548', 'Web features and backend services'],
]);
export function distinctTitles(previews) {
  const counts = new Map();
  for (const {title} of previews.values()) counts.set(title,(counts.get(title) || 0) + 1);
  const used = new Set();
  for (const [job,preview] of previews) {
    if (counts.get(preview.title) > 1) {
      const detail = specialties.get(job.id) || job.skills?.slice(0,2).join(' and ') || job.id;
      const title = preview.title.replace(' | ', () => ' · ' + detail + ' | ');
      preview.title = used.has(title) ? title + ' · ' + job.id : title;
    }
    used.add(preview.title);
  }
}
