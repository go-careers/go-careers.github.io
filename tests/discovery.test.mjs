import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { queryTerms, searchIndex, matchesTerms, suggestions } from '../site/search.js';
import { companyPages, countryPages, distinctTitles, relatedJobs } from '../scripts/discovery.mjs';
import { locationSearchTerms } from '../scripts/locations.mjs';
import { reviewedPosting } from '../scripts/seo.mjs';
import { build } from '../scripts/build.mjs';

const match = (text, query) => matchesTerms(searchIndex(text), queryTerms(query));
test('whole skills, cities and job types are precise across boards', () => {
  for (const [text,word] of [
    ['JavaScript','Java'], ['Chennai','ai'], ['Governance MongoDB','Go'],
    ['International movers','intern'], ['HTML','ML'], ['C++ C#','C'],
    ['Full-time','full stack'], [locationSearchTerms('Gurugram','Hybrid'),'Noida'],
  ]) assert.ok(!match(text,word),text + ' matched ' + word);
  for (const [text,word] of [
    ['JavaScript','JS'],['Node.js','nodejs'],['NodeJS','Node JS'],['Back end','back-end'],
    ['Full-stack','fullstack'],['ML','machine learning'],['Golang','go'],['C++','C++'],
    ['Gurgaon','Gurugram'],['Bengaluru Hybrid','hybrid jobs in BLR'],['Intern','internships'],
    ['C# .NET','csharp dotnet'], ['React','React.js'],['site reliability engineer','SRE'],
  ]) assert.ok(match(text,word),text + ' missed ' + word);
});

test('autocomplete, typos and alternatives use only the filter-eligible pool', () => {
  const pool = ['Python Bengaluru','Backend Python','Backend Go'].map(searchIndex);
  assert.deepEqual(suggestions('pyth',pool,true)[0], {label:'python',count:2,score:1});
  assert.equal(suggestions('bengalru',pool,true)[0].label,'bengaluru');
  assert.equal(suggestions('pythno backend',pool,true)[0].label,'python backend');
  assert.equal(suggestions('pythno backend',pool,true)[0].count,1);
  assert.deepEqual(suggestions('pyth',[],true),[]);
  assert.equal(suggestions('bangal',pool,true)[0].label,'bengaluru');
  assert.equal(suggestions('full st',[searchIndex('Full-stack developer')],true)[0].label,'fullstack');
  assert.equal(suggestions('jva',[searchIndex('Java')],true)[0].label,'java');
  assert.equal(suggestions('go go',[searchIndex('governance')],true).length,0);
});

test('company, country and recommendation lists use supplied active roles and omit self links', () => {
  const jobs = [
    {company:'Acme',title:'Senior Android Engineer',skills:['Kotlin'],location:'Bengaluru'},
    {company:'Acme',title:'Backend engineer',skills:['Java'],location:'Delhi'},
    {company:'Example',title:'Android engineer',skills:['Kotlin'],location:'Mumbai'},
  ];
  assert.deepEqual(companyPages(jobs).map(p=>p.path),['companies/acme/']);
  const similar = relatedJobs(jobs);
  assert.equal(similar.get(jobs[0])[0], jobs[2]);
  for (const row of jobs) assert.ok(!similar.get(row).includes(row));
  assert.equal(countryPages([{country:'GB',id:'uk-1'}])[0].path,'relocation/united-kingdom/');
  assert.deepEqual(countryPages([]),[]);
  const previews = new Map(jobs.slice(0,2).map(row=>[row,{title:'Engineer | Acme | Go Careers'}]));
  distinctTitles(previews);
  assert.equal(new Set([...previews.values()].map(p=>p.title)).size,2);
});

test('reviewed postings require source and date agreement and never expose salary estimates', () => {
  const row = {title:'Engineer', posted_date:'2026-12-05', company:'Example', apply_url:'https://example.org/job',
    employment_type:'Full-time', expiry_date:'2026-12-30', work_mode:'Hybrid',location:'Pune',salary_benchmark:'25 LPA'};
  const details = {source_url:row.apply_url, posted_date:row.posted_date, employer_title:'Engineer',
    responsibilities:'Build data pipelines.', qualifications:'Python & SQL <script>'};
  const {posting,extra} = reviewedPosting(row,details,'<p>Summary</p>');
  assert.equal(posting.jobLocation.address.addressLocality,'Pune');
  assert.equal(posting.validThrough,row.expiry_date);
  assert.ok(!posting.jobLocationType && !posting.baseSalary);
  assert.ok(extra.includes('&lt;script&gt;') && posting.description.includes('Python &amp; SQL'));
  assert.equal(reviewedPosting({...row,apply_url:'https://example.org/job2'},details,''),undefined);
  assert.equal(reviewedPosting({...row,posted_date:'2026-12-01'},details,''),undefined);
  assert.equal(reviewedPosting({...row,title:'Other team'},details,''),undefined);
  assert.equal(reviewedPosting(row,undefined,''),undefined);
  const remote = reviewedPosting({...row,work_mode:'Remote',location:'India'},details,'').posting;
  assert.ok(!remote.jobLocation && remote.jobLocationType==='TELECOMMUTE');
  assert.equal(remote.applicantLocationRequirements.name,'India');
});

test('the reviewed pilot only emits structured listings on active detail pages, including remote roles', async t => {
  const output = await mkdtemp(join(tmpdir(),'gc-posting-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  const base = 'https://example.org/go/';
  const details = JSON.parse(await readFile('data/job-posting-details.json','utf8'));
  const read = path => readFile(join(output,path,'index.html'),'utf8');
  await build({output,today:'2026-12-15',siteURL:base});
  assert.doesNotMatch(await read(''),/JobPosting/);
  const sitemap = await readFile(join(output,'sitemap.xml'),'utf8');
  for (const [id,review] of Object.entries(details)) {
    const path = 'jobs/'+id+'/';
    if (!sitemap.includes(base+path)) continue; // Data refreshes prune past openings.
    const html = await read(path);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
    const entries = graph.filter(item=>item['@type']==='JobPosting');
    assert.equal(entries.length,1);
    const [posting] = entries;
    assert.equal(posting.url,base+path);
    assert.equal(posting.title,review.employer_title);
    assert.ok(html.includes(review.qualifications.slice(0,20)));
    assert.ok(posting.description.includes(review.responsibilities.slice(0,20)));
    assert.ok(!posting.baseSalary);
  }
  await build({output,today:'2027-02-15',siteURL:base});
  for (const id of Object.keys(details)) await assert.rejects(read('jobs/'+id+'/'),{code:'ENOENT'});
});
