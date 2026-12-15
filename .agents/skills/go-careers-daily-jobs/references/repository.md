# Go Careers data integration

Inspect current files before writing; these are the schema conventions observed when this skill was created, not immutable copies of the schema.

## Data files

- `data/jobs.csv`: current rolling-window listings. `scripts/jobs.mjs` defines required and optional columns; `scripts/build.mjs` generates pages and validates logo assets. Use `npm run check` for tests, validation and build.
- `data/relocation-jobs.json`: international moving-support listings. See the current README and `scripts/relocation.mjs` for fields and active-window behavior. Preserve the first `ingested_at`; record advertised experience as qualified text when available. Record employer evidence for eligibility, private independent ownership, overseas moving support and work authorization in the run's relocation audit. Reuse the employer ownership record when available. Record the canonical employer role URL and any separate policy or ownership URLs. Only confirmed closures or documented expiry justify removal for closing; a retrieval timeout is insufficient.
- `data/job-sources.json`: object with `jobs` array keyed by `id`. Preserve existing fields and add/update records by stable ID. Typical fields: `source_url`, `application_url`, `source_api`, `checked_at`, `http_status`, source location/workplace/commitment and source publication timestamp. Include `discovered_on` links, concise verification notes and raw salary evidence when relevant. Record only evidence actually retrieved. Never fabricate an HTTP status or content hash.
- `data/company-funding.json`: object with `companies` array. Records use `company`, `stage`, `eligible`, `round_date`, `source_url`, `additional_sources`, `note`; add a per-record `checked_at` when refreshing. Preserve older records' research dates rather than treating the file-level timestamp as a blanket recheck.
- Ownership validation: each real India employer in `data/company-funding.json` must also have `ownership: {status: "private", independent: true, checked_at: "YYYY-MM-DD", sources: ["https://..."]}` with actual researched evidence. Record conflicting sources and your resolution in `ownership.note`. Public, acquired, unknown or missing ownership records fail the build; an eligible funding stage alone is insufficient. The company record must be `eligible: true` and its stage must match its CSV rows.
- `data/company-linkedin.json`: each new employer needs a verified numeric `company_id`, `source_url` pointing to its LinkedIn company page and actual `checked_at` date. Derive the ID from the public company page’s employee-search link (`currentCompany` or `facetCurrentCompany`), checking company name/domain to avoid namesakes. Do not guess IDs or use broad company-name searches as exact current-employer filters. Existing IDs are reused across jobs; the coverage test catches missing employers. No personal profiles or connection lists are stored.
- `data/company-logos.json`: object with `logos` array, usually `company`, `file`, `page`, `url`. Assets live in `site/companies/`.
- `data/salary-research.json`: benchmark decisions, only update if doing corresponding benchmark research.
- `data/source-search.json`: existing cross-source search audit. Preserve its previous evidence; daily history belongs in `data/job-runs/`.

Use the actual existing objects as examples. Additive metadata is acceptable in audit JSON; the CSV rejects unrecognized columns.

## Retention and archives

`npm run jobs:prune -- --dry-run` previews removals; `npm run jobs:prune` applies them using the actual Asia/Kolkata date. The shared calendar policy is `scripts/job-window.mjs`. Call the helper at the start and end of sourcing; never reset posting dates to keep rows.

`data/job-archive/*.json` stores `created_at`, `run_date`, `cutoff`, `policy`, and `records`, each with `reason` plus a `job` object containing every original CSV column. Reasons distinguish `older-than-one-month`, `posting-date-unknown`, and `employer-expired`. Source, salary and company audits remain historical supersets of the current feed; require evidence for each current job, not equal counts. Compare archived IDs, canonical application URLs and employer requisitions before adding candidates. Archive files are immutable; retrying a completed prune makes no changes.

## CSV conventions

| Fields | Rules |
| --- | --- |
| `id` | Stable lowercase slug, max 100 characters. Prefer company plus employer requisition ID. |
| `title`, `company`, `location` | Source-supported text; use consistent company and city names. |
| `work_mode` | `Remote`, `Hybrid`, `On-site`, `Not specified`. |
| `employment_type` | `Full-time`, `Part-time`, `Contract`, `Internship`. |
| `experience_min`, `experience_max` | Optional numeric years; minimum-only means N+; do not turn N+ into a fabricated range. |
| `skills` | Pipe-separated skills, e.g. `Python|PyTorch|AWS`. |
| `description` | Concise plain text JD; real blank lines separate paragraphs. |
| `salary` | Employer-disclosed pay only, including currency and period. |
| `apply_url` | Direct HTTPS application/listing URL with no embedded credentials. |
| `posted_date` | Actual source publication date in `YYYY-MM-DD`. Use creation time only when its semantics establish publication; never use last modification or research date. Unknown candidates are excluded; never substitute verification dates. |
| `verified_date` | Actual role verification date; required when publication date is blank. |
| `expiry_date` | Employer-disclosed closing date only, otherwise blank. |
| `is_demo` | `false` for all imported roles. |
| `funding_stage` | Bootstrapped / Pre-seed / Seed / any named Series round / Undisclosed. There is no maximum funding round; verify private ownership separately. |
| `funding_source_url`, `funding_checked_at` | HTTPS evidence and actual check date. |
| `company_logo` | Bare lowercase PNG filename, e.g. `simplismart.png`, located in `site/companies/`. Blank uses initials. |

If `salary_benchmark` is populated, supply `salary_basis` (`Total pay`, `Fixed pay`, `Base pay`), `salary_source_url`, `salary_source_name`, `salary_note`, `salary_checked_at`. Capture comparison role/location, sample size and source age/mismatches. Keep all six blank for an unsupported benchmark; existing evidence should not be replaced with guesses.

## Run audit

A run record should contain:

- `started_at`, `finished_at`: actual ISO timestamps; `run_date` in Asia/Kolkata.
- `status`: `in_progress`, `complete`, or `partial`. For new refreshes use `target: 10`, `cap: 50`, and `target_met` equal to whether `combined_added_count >= 10`. Older audits used the cap as the target. Leave them unchanged.
- Preserve the established India-only `added_ids` and `added_count` and the separate `relocation_additions` objects and `relocation_added_count`. Add `combined_added_count` for the number of distinct new requisitions surviving across both feeds. Record the first India ingestion time in `ingested_at`. Summarize the experience mix (identify unstated years separately) and relocation destinations.
- `search_window`: initial start/end, expanded start if used, prior completed run reference.
- `added_ids`, `updated_ids`, `new_companies`.
- `dated_recent_ids`: all surviving additions must have reliable in-window posting dates. `undated_discovery_ids` remains empty for compatibility with older runs.
- `retention`: actual cutoff/run date, initial and final pruning outputs, removed IDs grouped by reason and archive paths. Count archived removals separately from additions; do not describe archival as verified employer closure.
- `sources`: platform/feed, query or URL, retrieval outcome, checked timestamp and access limits.
- `excluded`: candidate URL, role/company and concrete reason (duplicate, closed, India ineligible, funding, nontechnical, unverifiable).
- `flagged_existing_ids`: closures or eligibility changes requiring follow-up, with evidence.
- `validation`: commands and actual results; count active and total listings after the run.
- `publication_status` and the outcome of each check.
- Below 10 including zero, set `search_window.expanded_start` to the calendar cutoff. In `sources` mark actual follow-up attempts on at least two different hosts with `phase: "expansion"`, an HTTPS `url`, `checked_at` and a `status` or failure `note`. Include blocked attempts honestly.
- Below 10, record `reviewed_count` and `excluded_counts` (an object of nonnegative counts by primary reason, such as duplicate, expired, missing date, ineligible employer, geography or insufficient moving support). Count each reviewed candidate once, including rejected candidates. Exclude raw page totals and retries. The reviewed count must equal combined additions plus summed exclusions. In `shortfall_reason` explain the specific causes, sources tried, access gaps and any shortage of new employers. Report this to the operator and keep Telegram focused on the verified openings.

Keep existing run files immutable after completion; a later invocation gets a new timestamp. Resume an interrupted run against both feeds and the same run record. Its existing additions count against the same combined cap. Run counts must match actual added IDs, not total roles fetched from an API.

## Local preview checks

`npm run dev` serves `http://localhost:4173` and watches data/assets; use an existing server when appropriate. Generated `dist/` is ignored and should not be edited by hand.

`tests/browser.mjs` accepts `PLAYWRIGHT_MODULE`, `CHROMIUM_EXECUTABLE`, optional `AXE_MODULE` and `PREVIEW_URL`. Discover installed paths rather than downloading dependencies needlessly.

Browser checks cover cards, logos, filters, job details, mobile layout and accessibility when Axe is available. Keep audit prose and salary methodology out of the public job-card UI.
