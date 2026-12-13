# Source discovery and verification

Search the live web on every run. Use exact roles and company names to follow up leads; search snippets and aggregator dates may be stale. Source access can change, so retry accessible public routes on a new day rather than permanently marking a platform unavailable.

## Firecrawl and employer feeds

Search India and relocation openings alongside each other. Rotate level and discipline. Look for destination and concrete moving terms together, for example “Singapore backend engineer relocation allowance”, “Australia graduate software engineer relocation package” or “Germany staff engineer temporary housing”. Search New Zealand and other European destinations on the same basis. For India, use queries ranging from graduate QA automation to principal data engineer. Search across technology product sectors.

Use Firecrawl Search to discover employer career pages and role URLs. For a new careers site, map its jobs section once. Prefer a known employer’s public ATS feed for bulk discovery. Normalize and deduplicate requisitions against both boards, then scrape promising role pages with the same options in small parallel batches. Fetch a separate relocation-policy or product page once per employer when relevant. If a source is inaccessible, use another public source and record the limitation. Keep URLs and the decisive employer evidence with the run.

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
