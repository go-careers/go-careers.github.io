# Source discovery and verification

Search the live web on every run. Use exact roles and company names to follow up leads; search snippets and aggregator dates may be stale. Source access can change, so retry accessible public routes on a new day rather than permanently marking a platform unavailable.

## Search each run

1. **Initial search.** Start with new postings since the prior run. Check employer feeds and search India, internships and all four relocation regions before ranking. Run the discovery script alongside this search. It looks for public Keka, Rippling, Workable and Trakstar boards in source history, plus Wellfound, Cutshort and YC directories. Inspect `sources` for failed requests, redirects, parse errors and empty results. Inspect `leads` by source and location, giving dated India matches and plausible relocation jobs early attention. Check distinct, relevant vacancies with unknown dates on their detail pages too. Verify employer identity, especially for directory slugs and namesakes. No script output goes directly into the feeds.
2. **Expand by employer and date when below 10.** Run `NODE_USE_ENV_PROXY=1 node scripts/discover-jobs.mjs --expand /tmp/go-careers-leads.json > /tmp/go-careers-more.json` to check additional public directories and rotating city pages while excluding earlier leads. Review new candidates alongside the first set. If the first file is missing or invalid, omit its path and deduplicate manually. Extend to the full inclusive month using `windowStart(run_date)` from `scripts/job-window.mjs`. Compare the last two audits and identify missing employers and channels. Follow pagination on promising boards. Prioritize unlisted requisitions at previously verified employers, then check at least 10 employers absent from those two searches where available. Find them via fresh web queries and directory results, including employers outside the historical tenant list. Reuse a verified company ID only after matching identity. If a new employer's required evidence is inaccessible, record it and keep looking.
3. **Expand by market and role when below 10.** Search different role and city combinations from the last two runs. Cover internships and graduates, mid-level, senior and staff+ across backend, frontend, mobile, data, AI/ML, platform, QA automation and security. Include remote India, Bengaluru, Hyderabad, Pune, Chennai, NCR and smaller hubs. Search Singapore, European hubs, Australia and New Zealand for employer-paid travel, housing, moving expenses and relocation services. Check overseas eligibility. If access is restricted, switch to a different accessible directory or employer feed and record the limitation. Use at least two distinct source hosts during expansion. Record the actual attempts.
4. **Reconcile.** Continue until 10–50 strong jobs are ready or these searches and credible leads are exhausted. When below 10, report how many candidates were reviewed, the exclusion totals by reason, the specific gaps or blocked sources, and how many more jobs were needed. Keep a genuine zero separate from a failed search.

## Firecrawl and employer feeds

Search India and relocation openings alongside each other. Rotate level and discipline. Look for destination and concrete moving terms together, for example “Singapore backend engineer relocation allowance”, “Australia graduate software engineer relocation package” or “Germany staff engineer temporary housing”. Search New Zealand and other European destinations on the same basis. For India, use queries ranging from graduate QA automation to principal data engineer. Search across technology product sectors.

When available within the existing allowance, use Firecrawl Search to discover employer career pages and role URLs. For a new careers site, map its jobs section once. Prefer a known employer’s public ATS feed for bulk discovery. Normalize and deduplicate requisitions against both boards, then scrape promising role pages with the same options in small parallel batches. Fetch a separate relocation-policy or product page once per employer when relevant. If a source is inaccessible, use another public source and record the limitation. Keep URLs and the decisive employer evidence with the run.

## Discovery sources

| Source | Useful approach |
| --- | --- |
| LinkedIn | Public job/company hiring pages and indexed job URLs. Resolve application destinations to the employer. A company hiring post needs a specific current vacancy before import. |
| Wellfound | Employer job pages and their JobPosting structured data. Check the rendered page for a removed-listing message even if JSON-LD remains. Salary units and eligibility may be clearer in structured data; resolve conflicts against the JD. |
| Instahyre / Naukri | Public search and indexed individual listings. If blocked by robots, login, challenge or errors, record the limit and verify the named requisition elsewhere. Do not import a snippet-only lead. |
| Himalayas / Remotive / Remote OK | Inspect geographic restrictions carefully. Remote does not automatically mean India. Follow the employer application link; mirrors of existing jobs are duplicates. |
| Cutshort / YC jobs | Discover startups and employer-authored engineering roles; verify freshness, location and funding independently. |
| Employer careers / ATS | Usually the best current vacancy evidence. Existing `job-sources.json` contains discovered tenant names and exact source APIs. Search new company careers pages too. |

Useful query shapes, varied rather than copied mechanically:

- `site:wellfound.com/jobs "machine learning" "Bengaluru"`
- `site:linkedin.com/jobs/view "AI engineer" "India" startup`
- `site:instahyre.com/job "backend" "Bangalore"`
- `site:naukri.com "generative AI" "India"`
- `site:himalayas.app/companies "India" "engineer"`
- `"<company>" careers "India"`
- `"<company>" funding latest Series acquisition`

Use search recency filters to narrow discovery, but verify publication dates on source pages. Rotate Indian cities and role families so a single keyword does not dominate the feed. Prefer company diversity when equally fresh and relevant roles are available; do not impose an arbitrary company quota that blocks strong candidates.

## Public ATS leads

Derive tenant identifiers from official career links and use public read-only endpoints. Examples of common feed shapes, which must be verified against the actual employer site:

- Greenhouse: `https://boards-api.greenhouse.io/v1/boards/<board>/jobs?content=true`
- Lever: `https://api.lever.co/v0/postings/<tenant>?mode=json`
- Ashby: `https://api.ashbyhq.com/posting-api/job-board/<board>`
- Keka, Teamtailor and Zoho: inspect public career pages and their public feed requests; endpoint shapes and fields vary.

Retrieve complete relevant pages, following pagination when needed. Save temporary raw responses outside tracked data while researching; retain reproducible URLs and decisive evidence in repository audits. Fetch independent public feeds in modest batches and obey rate limits. A feed may expose drafts or unpublished items: require public/published status and a functioning role/application page when the source provides those flags.

## Common traps from this board

- Search results have included removed Wellfound jobs whose HTML still contained structured data. A closed message wins.
- A company can have India engineering staff yet only advertise US vacancies today. Each India role needs India eligibility; each relocation role needs overseas applicant eligibility and employer moving support.
- ATS `updated_at`, Zoho `Date_Opened` and board-relative ages are not always first publication dates. Exclude candidates with an unverified publication date.
- Similar names can identify unrelated employers. Match the official company domain before funding research or logo retrieval.
- Investor round terminology can conflict with an aggregator. Prefer a clear latest primary announcement and investigate later financing; record the current evidence. No funding-round cap applies; private independent ownership is the eligibility criterion.
- A security role can qualify through concrete application/cloud security engineering; a role using “AI” only for call quality review or manual annotation does not.
- Distinct requisitions with the same title in different Indian cities may qualify separately. A repost or job-board mirror of the same employer requisition does not.
