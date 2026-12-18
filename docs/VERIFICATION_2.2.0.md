# AML Intelligence 2.2.0 · Pilot verification

## What the numbers mean

The benchmarks below exercise fictional records. They measure implementation behavior on specific examples. They do not predict the number of missed matches in a production portfolio or establish regulatory compliance.

**Name screening.** At a 0.85 similarity threshold, 21 test queries against 16 fictional records produced 16 expected hits and no extra hits. The 336 comparisons include spacing, initials, accents, reversed order, aliases and transliteration. Run python tools/screening_benchmark.py to repeat the measurement. The test data is in that file.

**PDF extraction.** With seed 7, 40 generated PDFs in five layouts contained 188 candidates. The reader returned all 188, with no extras. All tested date of birth, nationality and reference fields matched the generated expectations. No source date was extracted as a birth date. Run python tools/benchmark.py --reports 40 --seed 7. Separate tests exercise fictional Bridger, World-Check and WorldCompliance layouts.

**35-user exercise.** The local test created 35 temporary analyst accounts and one shared queue. After login each user loaded the work queue and search index, attempted the same single case claim, wrote a draft and reopened that hit. One claim succeeded and all 35 private drafts returned to their owners. The audit chain verified. A repeat run had a 414 ms 95th percentile across 175 requests excluding login. This is a local observation, not a service-level target. Run python tools/team_check.py.

**Assistant.** The test server used a simulated OpenAI response. Missing and reused confirmations were rejected. Only the approved text and fixed instructions were prepared for the model. The isolated UI component test used a simulated document and HTTP service. A live API key, browser rendering and network connectivity still require verification on the deployment system.

## Specific regression checks

Run python tests/test_reliability.py. These standard-library tests use temporary data and local simulated sources.

- Screening finds Li Wei against Liwei and tests fuzzy spelling variants, alias selection and comparisons against exhaustive scoring.
- Distinct customer references and aliases remain separate. Exact duplicates carry the original results.
- Expired lists and failed refreshes show incomplete coverage. A recovered source can trigger a new alert after multiple unavailable runs or a first-run outage.
- Changing a registration number or the customer profile blocks clearance reuse. A valid unchanged record can still be reused by an analyst.
- Truncating a simulated 18-jurisdiction page to one entry fails the update without recording 17 removals.
- The suite covers draft separation, competing assignment and decision updates, time metrics, consent, AI usage and the offline setting.

## Before live use

1. Run the full development suite with pytest, httpx and the optional browser dependencies. Run a fresh frontend type check and production build. Exercise the clean Windows installation, sign-in and recovery steps in the target environment.
2. Run an authorised pilot with independent expected outcomes on anonymised provider reports. For every missed hit or incorrect field, record the layout, language, scan type and cause. Re-run the same labelled cases after each fix.
3. Exercise simultaneous PDF uploads, source refreshes, reviews, exports and longer sessions. Verify supervisor returns, outages, logouts and database restoration. Check that the shared case visibility model suits the team.
4. Measure elapsed time and review quality before and after the pilot on comparable cases. Keep ordinary working time, waiting time and training effects separate in any competition claims.
