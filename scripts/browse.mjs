import { jobLocations } from './locations.mjs';

// Keep a bounded set of useful destinations. Free-text searches and combinations
// of filters stay on the main board.
export const roleTopics = [
  ['ai-ml', 'AI and machine learning', /\b(ai|artificial intelligence|gen[ -]?ai|ml|mlops|machine[ -]learning|deep learning|applied scientist|data scien(?:ce|tist)|computer vision|nlp|llms?)\b/i],
  ['backend', 'Backend engineering', /\bback[ -]?end\b/i],
  ['frontend', 'Frontend engineering', /\bfront[ -]?end\b/i],
  ['full-stack', 'Full-stack engineering', /\bfull[ -]?stack\b/i],
  ['devops-sre', 'DevOps and SRE', /\b(devops|sre|site reliability)\b/i],
  ['platform', 'Platform and cloud', /\b(platforms?|cloud|infrastructure|kubernetes|systems engineer|dataops)\b/i],
  ['security', 'Security engineering', /\b(cybersecurity|security|infosec|appsec|devsecops)\b/i],
  ['qa', 'QA and test automation', /\b(qa|sdet|quality (?:engineer\w*|assurance)|test(?:ing)?|automation engineer)\b/i],
  ['mobile', 'Mobile engineering', /\b(mobile|android|ios|react native|flutter)\b/i],
  ['data-engineering', 'Data engineering', /\b(data engineer\w*|analytics engineer\w*|data platform|dataops|etl)\b/i],
  ['leadership', 'Engineering leadership', /\b(engineering manager|manager.{0,18}engineering|head of engineering|director|cto)\b/i],
  ['software', 'Software engineering', /\b(software|swe|sde\d*|developer|member of technical staff)\b/i],
];
const metros = new Set(['bengaluru', 'chennai', 'delhi-ncr', 'hyderabad', 'mumbai', 'pune']);

export function isInternship(job) {
  if (job.employment_type) return job.employment_type === 'Internship';
  // Overseas records historically describe the employment type in the title.
  return Boolean(job.country && /\b(?:intern|internship)s?\b/i.test(job.title));
}

export function browseCollections(jobs, places) {
  const byLocation = new Map();
  for (const job of jobs) {
    for (const place of jobLocations(job.location, job.work_mode)) {
      if (!byLocation.has(place.id)) byLocation.set(place.id, []);
      byLocation.get(place.id).push(job);
    }
  }
  const collections = roleTopics.map(([key, label, pattern]) => ({
    slug: key + '-jobs-india', label, heading: (key === 'devops-sre' ? 'DevOps and site reliability' : label) + ' jobs in India',
    group: 'Role', roleFamily: true, jobs: jobs.filter(job => pattern.test(job.title)),
  }));
  collections.push({
    slug: 'engineering-internships-india', label: 'Engineering internships', heading: 'Startup engineering internships in India',
    group: 'Role', jobs: jobs.filter(isInternship),
  }, {
    slug: 'remote-startup-jobs-india', label: 'Remote in India', heading: 'Remote startup tech jobs in India',
    group: 'Location', jobs: byLocation.get('remote') || [],
  });
  for (const place of places.filter(place => metros.has(place.id))) {
    collections.push({
      slug: 'startup-jobs-' + place.id, label: place.label, heading: 'Startup tech jobs in ' + place.label,
      group: 'Location', jobs: byLocation.get(place.id),
    });
  }
  return collections.filter(collection => collection.jobs.length > 0);
}
