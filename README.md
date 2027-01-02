# Go Careers — CSV job board

A static job board built from `data/jobs.csv`. Plain HTML, CSS, and browser JavaScript; no API, database, framework, or runtime packages. Each job has a generated detail page that works without JavaScript. Search, filters, and pagination run in the browser.

## Run locally

Use Node.js 22 (Node 18.19+ also works). No package installation is necessary.

```sh
npm run dev
```

Open http://localhost:4173. CSV and `site/` changes rebuild automatically; refresh the browser to see them. Restart the server after editing build scripts. Set `PORT=4174` if the default port is busy.

```sh
npm run validate  # Check CSV without generating files
npm run test      # Parser, validation, expiry, and generated-page tests
npm run check     # Tests + validation + static build
npm run build     # Generate dist/ for any static host
```

## Add real jobs

This board includes independent private startups at any funding stage. There is no Series C cap. Exclude public, acquired and unverified-ownership companies. Funding rounds are background research, not a maximum eligibility threshold; keep the latest supported named round or `Undisclosed` when a current named round is not established in the reviewed evidence. Every real listing still requires company evidence and a research date. Eligibility is manually researched, not checked live against the web.

Ownership is a separate build requirement. Every real employer must have an eligible record in `data/company-funding.json` with a matching funding stage and an `ownership` object: `status: "private"`, `independent: true`, a real `checked_at` date and nonempty HTTPS `sources`. Public, acquired, unknown and unaudited employers stop validation before generated pages are replaced. These fields represent a researched decision, not automatic live verification. Minority investment from a public company does not by itself disqualify a startup; a controlling acquisition does. The earlier ownership review covered 39 historical employers on 16 November 2026. Employers added in later sourcing runs have individual ownership evidence and check dates; untouched records retain their earlier dates. Conflicting aggregator claims for Enterpret and Neuron7 are documented alongside the stronger sources used to retain them.

This board is focused on software development, machine learning, AI, and related engineering roles (platform/SRE, data engineering, and security automation). Keep sales, marketing, design, product management, customer support, and general IT operations out of the feed.

The **2 January 2027 morning refresh** added five relocation roles at BlockTech, Mistral AI and Rapyuta Robotics in Amsterdam, Singapore and Tokyo. After 21 India listings aged out, 170 India and 45 relocation openings remain active. [Refresh audit](data/job-runs/2027-01-02T03-30-14Z.json)

The **31 December 2026 morning refresh** added a cybersecurity role at Mistral AI in Paris with conditional visa and moving support. The boards have 191 active India jobs and 50 active relocation jobs. No listings were archived. [Refresh audit](data/job-runs/2026-12-31T03-28-13Z.json)

The **30 December 2026 evening refresh** added roles at Sarvam AI in Bengaluru, Navtech in Hyderabad and Picnic in Amsterdam. The boards have 191 active India jobs and 49 active relocation jobs. No listings were archived. [Refresh audit](data/job-runs/2026-12-30T13-28-50Z.json)

The **30 December 2026 morning refresh** added four India jobs and six Paris research roles with conditional relocation support. The boards have 189 active India jobs and 48 active relocation jobs. The refresh archived one India listing older than one month. [Refresh audit](data/job-runs/2026-12-30T03-37-05Z.json)

The **29 December 2026 morning refresh** added eight India roles and one Paris role with conditional relocation support. The boards have 186 active India jobs and 42 active relocation jobs. The refresh archived five India jobs older than one month. [Refresh audit](data/job-runs/2026-12-29T03-37-13Z.json)

The **28 December 2026 morning refresh** found no new verified openings. The boards have 183 active India jobs and 42 active relocation jobs. The refresh archived nine India jobs older than one month. [Refresh audit](data/job-runs/2026-12-28T03-36-15Z.json)

The **27 December 2026 morning refresh** added five LearnTube.ai engineering jobs and a Flutter internship at RentOk. The boards have 192 active India jobs and 45 active relocation jobs. The refresh archived 24 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-27T03-30-10Z.json)

The **26 December 2026 morning refresh** found no new verified openings. The boards have 210 active India jobs and 46 active relocation jobs. The refresh archived 22 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-26T03-31-34Z.json)

The **25 December 2026 evening refresh** added two Python roles at Tech Prescient in Mumbai and Pune. The boards have 232 active India jobs and 52 active relocation jobs. No listings were archived. [Refresh audit](data/job-runs/2026-12-25T13-33-04Z.json)

The **25 December 2026 morning refresh** added five India roles at Databricks, Harness and Netradyne. The boards have 230 active India jobs and 52 active relocation jobs. The refresh archived 26 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-25T03-34-08Z.json)

The **24 December 2026 evening refresh** added one India job and four relocation jobs in London, Paris and Singapore. The boards have 251 active India jobs and 57 active relocation jobs. The refresh archived 22 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-24T13-33-14Z.json)

The **23 December 2026 evening refresh** added ten India roles, including one internship, and one relocation role in London. The boards have 272 active India jobs and 56 active relocation jobs. Two India jobs aged out of the one-month window. [Refresh audit](data/job-runs/2026-12-23T13-28-07Z.json)

The **22 December 2026 evening refresh** added six India roles at TrueFoundry, Turing and Trackmind. The boards have 264 active India jobs and 55 active relocation jobs. Six India jobs aged out of the one-month window. [Refresh audit](data/job-runs/2026-12-22T13-27-26Z.json)

The **21 December 2026 evening refresh** added five India jobs across four employers, including one internship. The boards have 264 active India jobs and 56 active relocation jobs. The refresh archived 17 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-21T13-26-00Z.json)

The **20 December 2026 evening refresh** added three India roles at Sprinto, Azodha and Isomorph AI. The boards have 276 active India jobs and 61 active relocation jobs. No listings were archived. [Refresh audit](data/job-runs/2026-12-20T13-33-35Z.json)

The **20 December 2026 morning refresh** added a remote Workday Integration Developer role at AlphaSense. The boards have 273 active India jobs and 61 active relocation jobs. The refresh archived 27 India listings older than one month. [Refresh audit](data/job-runs/2026-12-20T03-31-52Z.json)

The **19 December 2026 evening refresh** added a backend internship at Swift in Bengaluru and an Azure DevOps role at ShyftLabs in Coimbatore. The boards have 299 active India jobs and 66 active relocation jobs. No listings were archived. [Refresh audit](data/job-runs/2026-12-19T13-34-43Z.json)

The **19 December 2026 morning refresh** added a staff forward deployed engineer role at Turing in Gurugram. The boards have 297 active India jobs and 66 active relocation jobs. The refresh archived 20 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-19T03-33-01Z.json)

The **18 December 2026 evening refresh** added 10 India jobs across eight employers. The boards have 316 active India jobs and 68 active relocation jobs. No further India listings aged out. [Refresh audit](data/job-runs/2026-12-18T13-33-50Z.json)

The **18 December 2026 morning refresh** added 10 India jobs across seven employers. The boards have 306 active India jobs and 68 active relocation jobs. The refresh archived 23 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-18T03-32-06Z.json)

The **17 December 2026 evening refresh** added 10 India jobs and three roles in Paris with conditional relocation support. The boards have 319 active India jobs and 70 active relocation jobs. The refresh archived 28 India jobs older than one month. [Refresh audit](data/job-runs/2026-12-17T13-29-22Z.json)

The **15 December 2026 evening refresh** added 12 India jobs and one research role with relocation support at Mistral AI in Paris. The boards have 337 active India jobs and 68 active relocation jobs. No further India listings aged out. [Refresh audit](data/job-runs/2026-12-15T13-26-03Z.json)

The **15 December 2026 morning refresh** added 12 India jobs, including internships at AI Accountant and Apna’s Blue Machines, and one robotics research job with relocation support at Mistral AI in Paris. Six India listings aged out. The boards have 325 active India jobs and 67 active relocation jobs. [Refresh audit](data/job-runs/2026-12-15T03-28-00Z.json)

The **14 December 2026 evening refresh** added a senior frontend role at Plane in Hyderabad and a backend role with relocation support at Mistral AI in Paris. There are 319 active India jobs and 66 active relocation jobs. No additional India listings aged out. [Refresh audit](data/job-runs/2026-12-14T13-34-07Z.json)

The **14 December 2026 morning refresh** added a senior machine learning role at Mistral AI in Paris with relocation support. No new India roles qualified. After 24 India listings aged out, 318 India jobs and 65 relocation jobs are active. [Refresh audit](data/job-runs/2026-12-14T03-26-41Z.json)

The **13 December 2026 evening refresh** added two India roles at Sigmoid and OpenAI and eight Mistral AI roles with relocation support in Paris and London. Two Paris listings are research internships. The boards now have 342 active India jobs and 68 active relocation jobs. No India listings aged out. [Refresh audit](data/job-runs/2026-12-13T13-47-26Z.json)

The **13 December 2026 AI startup refresh** added 12 full-time engineering roles across eight companies. Six are in India, including roles at OpenAI and Parspec. Six offer international relocation: Mistral AI in Paris and Singapore, and Lovable in London and Stockholm. The boards have 340 active India jobs and 60 active relocation jobs. 18 India listings aged out. [Refresh audit](data/job-runs/2026-12-13T06-10-33Z.json)

The **12 December 2026 internship refresh** added six India internships across five companies. The [internships board](https://go-careers.github.io/internships/) now lists 25 India openings and one overseas opening with relocation support. [Refresh audit](data/job-runs/2026-12-12T16-58-10Z.json)

The **12 December 2026 refresh** added **33 engineering openings across 16 companies**. The 24 India additions include an Apna Mart backend internship and a separate role for developers with 1–2 years of experience. The nine international relocation roles are in Lithuania (six), France (two) and the UK (one). The boards now have 346 active India jobs and 56 active relocation jobs. Twenty India listings aged out. [Refresh audit](data/job-runs/2026-12-12T08-50-08Z.json)

The **11 December 2026 refresh** added **ten engineering openings across six companies**. Five are in India, from a paid Bengaluru internship to senior and staff roles. The relocation board added five Vinted openings in Lithuania with documented relocation support for hires moving from outside Europe. The boards now hold 342 active India jobs and 51 active relocation jobs. No listings aged out during this run. [Refresh audit](data/job-runs/2026-12-11T12-13-33Z.json)

The **10 December 2026 refresh** added **seven jobs across seven companies**. Six are in India, including a Bengaluru research role open to new graduates. Wayve’s engineering manager role in London offers conditional relocation and visa support. After the December 11 cutoff, the boards held 337 active India jobs and 46 active relocation jobs. This run archived 22 older India listings. [Refresh audit](data/job-runs/2026-12-10T18-17-13Z.json)

The **9 December 2026 refresh** added **20 openings across 15 companies**. The 16 India roles include engineering internships at Wayground and VisChess. Four roles offer relocation, with two in London, one in Barcelona and one in Auckland. After two India listings aged out, the boards have 353 active India jobs and 51 active relocation jobs. [Refresh audit](data/job-runs/2026-12-09T12-59-31Z.json)

The **7 December 2026 follow-up** added **16 more openings across nine companies**. Nine are in India, including Elip AI’s ₹75,000/month internship and two backend roles at Parspec. Seven offer international relocation, with three in Barcelona, two in Berlin and two in Paris. The boards have 339 active India jobs and 49 active relocation jobs after 27 India listings aged out. [Refresh audit](data/job-runs/2026-12-06T12-36-42Z.json)

The **6 December 2026 refresh** added **five openings across three companies**. Four are in India, ranging from a coding role that counts internship experience to a staff backend role. HUD offers relocation and visa support for selected simulation engineers moving to Singapore. After 17 India listings aged out, the boards have 357 active India roles and 42 active relocation roles. [Refresh audit](data/job-runs/2026-12-06T11-58-33Z.json)

The **5 December 2026 refresh** added **18 openings across 14 companies**. Fifteen are in India, including an engineering internship and a junior AI engineering role in Bengaluru. Three offer relocation to Berlin, London or Tokyo. The active boards have 370 India roles and 42 relocation roles. [Refresh audit](data/job-runs/2026-12-05T07-42-49Z.json)

The **3 December 2026 refresh** added **9 openings across 6 companies**. Six are in India, including a three-month engineering internship in Bengaluru. Three offer relocation to London, Cologne or Tokyo. The boards have 403 active India roles and 48 active relocation roles. [Refresh audit](data/job-runs/2026-12-02T19-45-10Z.json)

The **2 December 2026 refresh** added **13 openings across 10 companies**. Nine are in India, including two paid engineering internships in Bengaluru. Four offer relocation to Amsterdam, London or Vancouver. The active boards now contain 421 India roles and 45 relocation roles. [Refresh audit](data/job-runs/2026-12-01T19-22-12Z.json)

The **1 December 2026 refresh** added **22 software development, AI and ML openings in India across 15 companies**, plus **four relocation openings**. At validation the India board had 412 active roles across 193 companies and the relocation board had 41 active roles. The final window ran from 1 November through 1 December inclusive. Across the two pruning passes, 79 India postings aged out. [Refresh audit](data/job-runs/2026-11-30T15-54-47Z.json)

The **27 November 2026 evening refresh** added **50 verified India technical openings across 28 private companies**, following 50 additions in the morning. The board contained **498 active listings across 214 companies** at evening validation, covering 27 October through 27 November inclusive. The morning run archived 20 older postings. None aged out in the evening. [Evening run audit](data/job-runs/2026-11-27T15-00-17Z.json) · [Morning run audit](data/job-runs/2026-11-26T20-44-32Z.json)

The [earlier 100-role sourcing run](data/job-runs/2026-11-16T18-53-21Z.json) remains in the history. On 28 November, 29 more postings aged out of the one-month window. At that validation the board held 469 active roles across 208 companies and the archive held 283 listings. Each job carries its own verification date.

The earlier cross-source pass searched LinkedIn, Wellfound, Instahyre, Naukri, Himalayas, Remotive, Remote OK and Cutshort. It added five employer-authored Wellfound roles (Simplismart, Fibr AI, Zenskar), three India-remote OrbitShift roles confirmed through its official Zoho careers feed after discovery on LinkedIn/Himalayas, and five Prodigal roles from its current Greenhouse feed. Naukri denied automated retrieval; Instahyre returned errors/challenge content, so no listings available only on those platforms were claimed as verified. Stale and duplicate leads were excluded. `data/source-search.json` records coverage, access limits and rejected leads; new job audit entries contain `discovered_on` links. Board mirrors do not create extra opportunities.

Sources include employer ATS feeds (Ashby, Greenhouse, Lever, Workable, Keka and Teamtailor), official career pages, and employer-authored Wellfound and YC listings. India eligibility comes from advertised locations, including India-specific remote roles. Duplicate application URLs and company/title/location combinations were checked; near-identical Ema infrastructure postings were consolidated. Lyzr's Staff DevOps and DevOps roles remain separate because their minimum experience differs. Sales-led roles were excluded. Funding evidence is in `data/company-funding.json`; per-job sources and verification records are in `data/job-sources.json`. Descriptions are short editorial paraphrases, and skill chips reflect technologies mentioned in the JD, including preferred tools. Application links lead to the original listing or application form. Availability can change after verification.

`posted_date` uses the source's published or creation timestamp. Relative ages or unavailable dates remain blank and require `verified_date`; undated roles remain in historical evidence but are excluded from the recent feed. Verification is never presented as a new posting date. Unknown work styles use `Not specified`, rather than assuming on-site from a city. No salary or closing date is invented. The production build rejects rows marked `is_demo=true`.

The board puts the most recently added jobs first, using the earliest import that lists each ID in `added_ids`. Within an import, newer employer postings appear first, with the job ID breaking ties. Rechecking a listing keeps its original position. For manual CSV additions, set `ingested_at` on first entry. Jobs without an import record or timestamp follow dated additions in both sort directions.

Edit `data/jobs.csv` in GitHub or a spreadsheet, preserving the column names. Export as UTF-8 CSV. Every row is a job. Keep IDs stable so existing links continue to work.

| Column | Format |
| --- | --- |
| `id` | Unique lowercase slug, e.g. `acme-frontend-001`; letters, digits, hyphens; up to 100 characters |
| `title`, `company`, `location` | Required text; use a consistent location name for filtering |
| `work_mode` | `Remote`, `Hybrid`, `On-site`, or `Not specified` |
| `employment_type` | `Full-time`, `Part-time`, `Contract`, or `Internship` |
| `experience_min`, `experience_max` | Optional years, 0–60; decimals allowed. Both blank = unspecified; min only = N+ years; max only = up to N years. If both supplied, min must not exceed max |
| `skills` | Optional skills separated by `|`, e.g. `React|TypeScript|CSS` |
| `funding_stage` | Required for real jobs: `Bootstrapped`, `Pre-seed`, `Seed`, any named `Series A`–`Series Z` round, or `Undisclosed` |
| `funding_source_url` | Required HTTPS evidence URL; prefer the company or investor announcement |
| `funding_checked_at` | Required actual research date, `YYYY-MM-DD`; do not refresh automatically on build |
| `salary` | Employer-disclosed salary only; blank when undisclosed. Include currency, period and pay basis |
| `apply_url` | Required HTTPS application URL for real jobs; no credentials in URLs |
| `ingested_at` | Optional first import timestamp for manual entries, including time zone, e.g. `2026-11-27T15:00:00Z` |
| `posted_date` | Source date, `YYYY-MM-DD`; blank only with `verified_date`. Future listings stay hidden |
| `expiry_date` | Optional `YYYY-MM-DD`; visible through that date in Asia/Kolkata, hidden afterward |
| `description` | Required plain text; blank lines create paragraphs; HTML is displayed as text |
| `is_demo` | Required `false` for a real job, `true` for a fictional sample |

Quote CSV cells containing commas, quotes, or line breaks. Double embedded quotes (`""`). Common spreadsheet exports handle this automatically. Blank records are ignored. Duplicate IDs, unknown or missing columns, invalid dates, malformed rows, and unsafe application URLs stop the build with an error.

Optional `company_logo` and `verified_date` columns supplement the required schema. `company_logo` is a lowercase PNG filename from `site/companies/`; builds validate the local asset before replacing output. Without a logo, company initials remain as a fallback. `verified_date` records the actual listing check in `YYYY-MM-DD`; it remains in the source data separately from `posted_date`, so older open jobs are not presented as newly posted today.

Official logos are stored locally and documented in `data/company-logos.json`, including source page and asset URLs. Company trademarks belong to their owners. The site makes no external logo requests. The Drivetrain recruiting wordmark is displayed through a square CSS viewport showing its emblem.

The Jobs abroad page matches employers to this logo registry by company name and shows initials for new employers. Its flight photograph is by [Fujiphilm on Unsplash](https://unsplash.com/photos/airplane-engine-and-wing-above-clouds-at-sunset-wNNdhPycLkU), under the [Unsplash License](https://unsplash.com/license).

### Location filters

City filters include every city on multi-location roles, normalize Bangalore/Bengaluru, and group Delhi, Noida and Gurugram under Delhi NCR. Counts update against the other active filters, including saved jobs. Empty choices are disabled while the current selection remains removable. Explicit remote jobs have a separate choice; a country-only India listing is shown as city unspecified and is never assumed remote. The card retains the employer's original location. City aliases also work in search, and previously shared location URLs still resolve.

### Salary research

On 28 November, **274 of 469 active openings show expected compensation**. Employers published pay for 71 roles, and 203 other roles have sourced estimates. The board preserves each amount’s currency and pay period.

Estimates use relevant company employee reports where available, then documented India role/experience benchmarks from Instahyre, Naukri, Glassdoor and Michael Page. Market estimates are **not company-confirmed salary bands**. Finite experience ranges use the envelope of overlapping published bands; open-ended experience uses the minimum band. Title-only comparisons, mismatched sectors, small samples and aging reports are documented per job. Some ranges include equity and variable pay; base-pay sources remain marked separately in the CSV. These are not take-home amounts. Internship estimates retain their monthly period. No arbitrary startup premium or currency conversion is added.

Cards and job details show only **Expected salary** and the amount. The job brief and key skills remain prominent. Sources, pay basis, methodology and confidence limitations stay in `data/salary-research.json` and the CSV, with no research links, notes or dates in the UI. LPA means lakh rupees per year. Cyble's employer-authored YC ranges and the existing Wellfound employer ranges are preserved; raw employer amounts remain in `data/job-sources.json`.

These additional CSV columns are optional for older feeds. When `salary_benchmark` is populated, all six are required:

| Column | Format |
| --- | --- |
| `salary_benchmark` | Sourced display amount, currency and explicit period (LPA for annual pay, /month for stipends); explicitly mark a median when used |
| `salary_basis` | `Total pay`, `Fixed pay`, or `Base pay`; never mix these |
| `salary_source_url` | Direct HTTPS evidence URL without credentials |
| `salary_source_name` | Publisher, e.g. Glassdoor, Levels.fyi or Weekday |
| `salary_note` | Comparison role, geography, sample size, source date and important mismatches; may also explain why a benchmark is unavailable |
| `salary_checked_at` | Actual research date in `YYYY-MM-DD`, not automatically refreshed by a build |

`data/salary-research.json` records the research decisions; the CSV supplies the displayed content. Update both when researching again. Keep employer salary separate from benchmarks, and leave unsupported figures blank. Review aging sources when refreshing job listings.

The CSV is public repository content. Keep only information intended for job seekers in it. The site never sends applications or collects candidate data; Apply opens the supplied URL.

## Rolling one-month feed

The [Internships section](https://go-careers.github.io/internships/) combines active India listings classified as internships with overseas internships that qualify for the relocation board. Both link to the original Go Careers detail page and use the same bookmarks and expiry dates.

Only postings from one calendar month ago through today (inclusive, Asia/Kolkata) appear. For example, 16 November keeps 16 October onward. Month ends clamp to the previous month's last day; this is not a fixed 30-day window. Original publication dates determine age. Verification, collection and modification timestamps never extend it. Undated postings are excluded until a reliable in-window publication date is established. Employer closing dates can expire a role earlier; future postings stay hidden until their publication day.

The daily-jobs skill runs these commands before sourcing and again before final validation:

```sh
npm run jobs:prune -- --dry-run  # Preview IDs and reasons
npm run jobs:prune              # Archive and remove ineligible rows
```

The command archives complete removed CSV rows in `data/job-archive/` before replacing `data/jobs.csv`. It is safe to rerun: no changes or duplicate archive are created when nothing needs removal. Archive reasons distinguish old postings, unknown posting dates and employer expiry. Source, salary and company audits remain historical supersets, preserving evidence and duplicate detection. Removal for age does not mean the employer closed the vacancy. Read archived IDs and application URLs when sourcing to avoid reintroducing the same old requisition.

Builds enforce the same window without modifying the CSV, including scheduled daily deployments. Browser tabs recheck the generated retention deadline every minute, remove stale cards and disable Apply on aged-out detail pages. Generated pages and sitemap entries disappear on the next build. No new analytics events are added.

## Jobs abroad with relocation

On the homepage, the **Jobs abroad** tab between **All jobs** and **Saved jobs** opens `/relocation/`. Each role shows its destination, the employer's moving and visa terms, the posting and verification dates, and a link to the original vacancy. The destination filter is shareable, for example `/relocation/?country=JP`. These roles have their own feed so searches and charts for India keep their geographic scope.

Select a job title to open its shareable detail page, or **Recruiters & connections** to jump to the employer’s LinkedIn searches. **Save job** adds the role to the same **Saved jobs** list as India openings and **Mark as applied** adds it to **Applications**. Both use this browser’s storage. Add a verified employer ID to `data/company-linkedin.json` alongside new relocation employers.

Filter by country, city, company, visa support, role family, advertised experience or posting date. Counts reflect the other active filters and keyword search. A role offered in two cities appears under both. Date ranges include today in India time. The default sort is recently added, with newest or oldest employer posting date also available. Filter and sort choices travel with the directory URL.

For the visa filter, set `visa_status` from each role’s existing visa terms: `sponsorship` for an explicit offer, `conditional` when sponsorship is considered case by case, `assistance` for stated visa help without a sponsorship commitment, or `confirm` when local work-pass support needs clarification. An older record without this field appears under **Not classified**. Keep the employer’s qualifications in `visa_support` and `experience` for readers.

Maintain `data/relocation-jobs.json` from employer postings. Record advertised years in the optional `experience` field, preserving the relevant skill, approximate ranges, and whether the figure is preferred. When the employer gives no duration, omit the field and the card displays “Not specified”. Check the application is open to applicants moving from overseas, record the advertised moving support and work-authorization terms, and omit domestic-only moves and visa-only offers. Preserve the original posting date and first ingestion timestamp when rechecking a role. Remove confirmed closures or set an advertised `expiry_date`. The build and open browser tabs apply the board's one-calendar-month window. Listings appear newest import first, with posting date as a tie-breaker.

## Search discovery

The homepage links to static pages for role families, engineering internships, remote work and major Indian cities. The generator creates a collection only when it contains current openings. Every listing is readable without JavaScript and links to its original application page. The selection and salary methodology is published at `/about/`.

`/companies/` lists employers with two or more current openings across both boards. Each active relocation destination has a country page linked from `/relocation/`, with moving and visa terms shown separately. The India-only internship collection and the worldwide internships board link to one another. Job details link to up to three similar openings on the same board. Recently viewed keeps up to six job IDs in the current browser. Visitors can clear that list independently of their saved jobs.

Production pages have a clean canonical URL, a search description and social preview metadata. Job briefs use WebPage and breadcrumb structured data. The daily rebuild removes closed or aged-out URLs and empty collections from both the output and the sitemap. Missing URLs return the site's 404 page.

The first ten reviewed India listings use [Google JobPosting markup](https://developers.google.com/search/docs/appearance/structured-data/job-posting) on their individual detail pages. To extend the pilot, verify the original job and add its ID to `data/job-posting-details.json`. Record the actual `checked_at` date, `source_url`, `posted_date` and `employer_title`. Summarize responsibilities and qualifications in your own words, including stated experience, education, skills and hours. Confirm the city or the employer's India-wide remote eligibility. The title, posting date and application URL must match the feed. Review any changed job before updating the record. The build uses the visible details in the markup, excludes pay estimates and only uses employer deadlines for `validThrough`. Aged-out records lose their page on rebuild. Check a live example with the [Rich Results Test](https://search.google.com/test/rich-results) and URL Inspection before expanding the pilot.

The sitemap is [go-careers.github.io/sitemap.xml](https://go-careers.github.io/sitemap.xml). A verified owner can submit it once in [Google Search Console](https://search.google.com/search-console) and use the Performance report to measure search impressions and clicks.

## Analytics

Production pages use the owner's Umami Cloud website `e6cb80e5-9b47-4a06-823e-7d76c5c0e762`, restricted to `go-careers.github.io`. Local/preview builds omit tracking. The website ID is public configuration, not a secret.

The Hobby-plan configuration records the following activity.

- **Pageviews**: one per document load, supporting visitors, traffic sources and popular job pages. Job detail views do not generate a duplicate custom event.
- **`apply_click`**: one per Apply click, with no custom properties; its page URL identifies the job. This measures an outbound click, not a completed application.
- **`job_saved`**: one per save action, with only `job_id` to distinguish jobs saved from the board. Unsave actions are not recorded. This counts actions, not a synchronized database of saved jobs.
- **`dsa_brief_open`** records the first time a reader expands a particular problem brief during a page visit.
- **`dsa_leetcode_click`** records an outbound click on a problem title, including opening it in a new tab with the middle mouse button.
- **`dsa_marked_solved`** records a reader checking the Solved box. Readers can mark a problem again after clearing it. Restoring progress from this browser is silent.

- `search_submitted` records a nonempty search submission or a suggestion selection. `search_no_results` records the subset with zero matches. `search_result_open` records a listing opened with an active query, including live searches before an explicit submission. Each event carries only `board` (india, abroad, internships or saved) and `results` (0, 1–5, 6–20 or 21+).

Compare zero-result events divided by submissions for the same board and period. Treat opens per submission as an activity ratio since a visitor can open multiple listings. Compare clicks and impressions on the new pages in Search Console over 28-day windows.

Typing, filtering, pagination, LinkedIn links and copying links generate no extra events. Automatic history-based pageviews, performance tracking and error tracking are not enabled. Each DSA event carries one property, `problem_id`, the LeetCode slug (for example, `two-sum`). The event URL identifies the combined list or the company. Umami counts pageviews, custom events and stored event properties toward usage. [Umami pricing](https://umami.is/pricing)

The sender removes search/filter/return parameters and URL fragments from analytics URLs, preserving only standard UTM campaign parameters. Referrer query strings are removed. Normal navigation remains unchanged. Tracking is asynchronous, queues at most 50 early actions in memory, and does not interrupt the site if blocked. There is no session replay, custom visitor identity or free-form search-text collection.

In Umami Cloud, open Go Careers. Under **Pages**, compare `/dsa/` with individual company pages such as `/dsa/samsung/` and `/dsa/jp-morgan/`. Under **Events**, select a DSA event and open **Properties → problem_id** to see which problems readers opened or marked solved. The same Events view shows `apply_click` and `job_saved` for job listings. [Umami Cloud](https://cloud.umami.is/)

`tests/analytics-browser.mjs` exercises the real public tracker using a locally downloaded script supplied via `UMAMI_SCRIPT_PATH`. It intercepts every request (including collection and outbound destinations), checks the payloads and verifies preview, blocked-tracker and delayed-tracker behavior without sending test data to Umami. It uses the same `PLAYWRIGHT_MODULE` / `CHROMIUM_EXECUTABLE` environment variables as the main browser QA.

## GitHub Pages deployment

The live job board is published at **https://go-careers.github.io/** through `.github/workflows/csv-site.yml`. The workflow runs validation on pushes and pull requests, then publishes successful default-branch builds when the Actions repository variable `ENABLE_CSV_SITE` is `true`. GitHub Pages uses **GitHub Actions** as its source, and the `github-pages` environment permits the default branch, `development-2`, to deploy.

The existing `gocareers.in` domain points to a separate Vercel site. Its DNS and deployment are unchanged. The stale custom-domain mapping was removed from GitHub Pages so this board is accessible at its own HTTPS address. Moving the custom domain to this board requires access to the domain's DNS or the existing Vercel project. The root `CNAME` file belongs to the older app and is not included in this build.

To release changes, review the verified listings and application links, then merge or push to `development-2`. Real jobs must have `is_demo=false`; keep only the CSV header for an empty board. The **CSV job board** workflow can also be run manually on the default branch. Its daily schedule hides jobs outside the one-month window or past employer expiry and releases eligible future-dated jobs; it does not source new listings. Set `ENABLE_CSV_SITE` to `false` to pause future publishing without taking the existing deployment offline.

### Twice-daily cloud refresh

The [repository skill](.agents/skills/go-careers-daily-jobs/SKILL.md) and [cloud run instructions](.github/cloud-jobs.md) travel with the board. Job research runs in Codex Cloud using ChatGPT sign-in. The Pages workflow handles deployment and Telegram after a verified push. It never calls the OpenAI API. The schedule must be saved separately in a cloud-capable scheduler.

1. In [Codex Cloud](https://chatgpt.com/codex/cloud), create and publish an environment for this repository with Node.js 22, access to public job sites and permission to push to `development-2`. Test it with “Run only the environment check in .github/cloud-jobs.md.” A dry run checks connectivity. Verify write access on the first real release.
2. Save the bot token in [Actions secrets](https://github.com/go-careers/go-careers.github.io/settings/secrets/actions) as `TELEGRAM_BOT_TOKEN`. Give `@go_careers_blr_bot` permission to post to `@gocareers`. Keep the token out of the Cloud environment. Test the connection from **CSV job board → Run workflow** on `development-2` with **Check Telegram access only** selected. This checks identity and posting permission without sending a message or deploying.
3. Where [Scheduled](https://learn.chatgpt.com/docs/automations) supports choosing the published Cloud environment, use that environment and set the schedule to **09:00 and 19:00 Asia/Kolkata every day**. The custom rule is `RRULE:FREQ=DAILY;BYHOUR=9,19;BYMINUTE=0;BYSECOND=0`. If the environment cannot be selected, the unattended setup is incomplete. A regular web chat with read-only GitHub access cannot publish the feed.

Each run targets **10–50 new verified openings** across India and relocation, including internships. The read-only discovery command `NODE_USE_ENV_PROXY=1 node scripts/discover-jobs.mjs` returns JSON leads and source outcomes. It supplements the usual employer feeds with Rippling, Keka, Workable, Trakstar, Wellfound, Cutshort and YC. Restricted environments need access to the relevant employer subdomains, including Keka and Trakstar. A run below 10 must widen the search across the full month, check new employers and report rejection counts before releasing the verified openings.

Use this task prompt:

> In Codex Cloud, fetch the latest development-2 of go-careers/go-careers.github.io and follow .github/cloud-jobs.md and the repository job skill. Target 10–50 distinct new verified jobs combined. Run the discovery helper and expand the search below 10. Publish all qualifying jobs up to 50 and explain any shortfall with counts by reason. Report the published commit, Pages and Telegram results, and any blockers.

Only a single validated push with a `Go Careers refresh:` commit triggers the announcement. Ordinary changes, preview runs, retention-only builds and empty batches stay silent. The workflow verifies the live Apply link for each new listing and records a `go-careers/telegram` commit status before attempting delivery. If delivery is uncertain, inspect the channel before posting manually. A rerun will skip a confirmed post and refuse to repeat an unconfirmed attempt.

The deployment passes the Pages base URL into the generator for canonical links and a sitemap, including project-site subpaths. Root and job assets use relative paths. Custom domains are managed in Pages settings; the old root `CNAME` is not copied automatically.

For another static host:

```sh
SITE_URL=https://your-domain.example npm run build -- --production
```

Upload `dist/` and configure the host to serve directory index pages and `404.html`. There is no SPA fallback. `SITE_URL` is optional locally; use the final HTTPS URL in production so canonical links and the sitemap are generated. GitHub's [custom workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) explains the hosting setup.

## Structure and limitations

- `data/jobs.csv`: the source of job listings.
- `data/company-funding.json`: eligibility decisions, funding stages, research dates and sources.
- `data/company-linkedin.json`: researched LinkedIn company IDs and source pages for employee, recruiter and first-degree connection searches. Add a verified mapping for each new employer; the coverage test catches omissions. IDs come from the company's public employee-search link, not guessed company-name matches.
- `data/job-sources.json`: source links and verification records for the imported jobs; update these when refreshing the feed.
- `data/source-search.json`: cross-source search coverage, retrieval limits and rejected leads.
- `scripts/jobs.mjs`: CSV parsing and validation.
- `scripts/build.mjs`: static HTML generation and expiry filtering.
- `site/`: browser JavaScript, CSS, and favicon.
- `tests/`: Node tests and optional browser QA.
- `dist/`: generated, ignored output; do not edit by hand.
- The older React/Vite files in `src/`, `redux/`, `public/`, and the root Vite/TypeScript configuration remain as migration references. The new npm scripts do not use them. Git history and the original checkout also preserve the old app.

Search matches whole words across titles, companies, locations, work styles, job types and skills. India, internships and relocation share aliases such as Node.js/NodeJS, BLR/Bengaluru and Go/Golang. A Noida query stays specific while the Delhi NCR filter spans the metro area. Suggested completions and spelling corrections show counts within the selected filters. Choose one by touch or with the arrow keys and Enter. Escape dismisses suggestions. Filters combine, and experience matches overlapping ranges. Jobs without any numeric experience requirement appear with no experience filter selected, and are excluded when a numeric range is selected. Filter state is stored in the URL. Twenty results appear per page with JavaScript; all active jobs remain readable without it. This approach suits a modest feed (hundreds or a few thousand jobs); a very large catalogue would need a different search strategy.

Under **Filters → Advanced filters**, narrow results by when Go Careers first added a listing, role family, salary source, or startup funding stage. **Today** and the last 3, 7 or 14 days use calendar days in India, including today. Listings with unknown import times still appear under **Any time**. Role families use the same title matches as the browse pages and can overlap. **With salary info** includes employer-published pay and market estimates. Advanced selections also filter the charts and saved jobs and can be shared in the board URL.

Expiry is applied at build time and rechecked in open browser tabs every minute. With JavaScript disabled, expiry changes require the next build. GitHub scheduled workflows can be delayed and can be disabled after repository inactivity; check Actions if listings appear stale. Already-open pages cannot receive changed CSV content until refreshed after deployment.

Optional browser checks use an existing Playwright installation, with the preview server running:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/browser.mjs
```

Set `CHROMIUM_EXECUTABLE` if the installed browser is outside Playwright's default cache. Optionally set `AXE_MODULE` to an installed `@axe-core/playwright/dist/index.js` for accessibility checks. Screenshots go into ignored `.artifacts/`.

**Explore job charts** shows the five cities with the most matching jobs and the counts by work style. Selecting a bar applies the corresponding filter, and selecting it again clears that filter. Both charts use all matching listings across pages. Each chart respects the other filters and the saved-jobs view. Multi-city roles count once in each named city. On phones, switch between Top cities and Work style. The matching-jobs link closes the charts and jumps to the results.

Run `node tests/search-browser.mjs` against the same preview to compare the IDs and order of search results with filters and check keyboard and touch suggestions, history, employer and country links.

Run `node tests/charts-browser.mjs` against the preview with the same Playwright environment to check chart counts, filter interactions, and the light-only appearance. Set `BROWSER=firefox` or `BROWSER=webkit` for those engines.

Run `node tests/advanced-filters-browser.mjs` with the same environment to check the advanced controls, India date boundaries, saved jobs, and links back to filtered results on a fixed set of listings.

Browser QA includes narrow phone and tablet layouts, unclipped default filter labels, single-line header navigation, the active saved-jobs state and keyboard focus during background updates. Filters collapse at 900px and below, with a single column on phones up to 480px. CSS and JavaScript asset URLs include content hashes so new releases load the matching assets; an already-open page still needs a refresh to load updated HTML.

Job cards show the role, company logo/name, location, work style and known experience, plus available pay labeled Expected salary. Cards show the first Go Careers import date in India time when it is known. Skills and employer posting dates live on detail pages; funding evidence, verification dates and salary research stay in the repository. Full-time and unknown-value placeholders are omitted from cards; internships remain identifiable in the title or metadata. Skill search and all filters still use the complete CSV data.

The interface uses the original yellow branding, readable job rows and larger controls. A sticky desktop sidebar includes company, location, work style, job type and experience filters. Quick searches combine with existing filters, and removable chips show the current selection. Filters collapse on mobile with a “Show results” action. Pagination shows 20 jobs per page with a page selector, and the footer links back to the top. Job links preserve search, filters, sort, saved view and page in a return query, so “Back to your results” restores the same view. Shared job links omit that return query. The application action appears at the top of the desktop details panel and stays within reach at the bottom of mobile screens.

Bookmark buttons on cards and detail pages build a Saved jobs shortlist without an account. Job IDs are stored in this browser's localStorage (`go-careers:saved:v1`) and synchronized across tabs; clearing site data removes the shortlist. Only active jobs appear in the saved view. When storage is unavailable, saving works in memory for the current page visit. With JavaScript disabled, all current job cards and detail pages remain available, while interactive controls stay hidden.

On a job detail page, **Mark as applied** records the role, company and time in this browser. **Applications** shows the history newest first, with dates in India time. Each record has its own storage key so different tabs can update different jobs independently. Records stay visible when jobs leave the feed, and candidates can remove them. Clearing site data clears the tracker. Opening an employer application link leaves the history unchanged.

Run `node tests/applications-browser.mjs` for tracker regression checks with the same Playwright environment as the main browser suite. Set `BROWSER=firefox` or `BROWSER=webkit` to select another installed engine. The tests rebuild a fixture board to exercise listing removal and use isolated browser storage.

Job detail pages include three LinkedIn shortcuts beneath the skills: employees, recruiters/talent acquisition, and the visitor's first-degree connections at that company. All use a verified `currentCompany` ID; only the connections link adds `network=["F"]`. Recruiters are a keyword search within that company, so relevance depends on LinkedIn profiles. The links open LinkedIn in a new tab and use the visitor's own signed-in account. Go Careers does not access or store their connections or send messages. Signed-in result availability is controlled by LinkedIn and is not verified by the local URL/layout tests.
