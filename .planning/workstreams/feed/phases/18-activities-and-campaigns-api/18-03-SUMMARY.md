---
phase: 18-activities-and-campaigns-api
plan: 03
subsystem: api
tags: [fastify, campaigns, drive-api, work-workbook, opsec, tdd]

requires:
  - phase: 18-activities-and-campaigns-api
    provides: "18-01 makeOriginCheck / OriginCheck; 18-02 approved column contract"
provides:
  - "GET /campaigns: published, OPSEC-checked campaigns with typed stats, read per request from the Campaigns and Campaign stats tabs"
  - "backend/src/sheetRows.ts: shared row helpers plus assertColumns, readCalendarDate, isValidSlug, isPublished"
  - "ReadWorkSheet type, buildApp({ readWorkSheet }) seam and config.storage.workWorkbookPath (WORK_WORKBOOK_PATH)"
  - "readSheet refuses a paginated response"
  - "backend/src/fixtures/work.ts CAMPAIGN_ROWS and STAT_ROWS, to be extended by 18-04"
affects: [18-04, 18-05, 19-our-work-feed, 21-campaign-pages]

tech-stack:
  added: []
  patterns:
    - "Sheet parsers share sheetRows.ts; each warns 'tab row N skipped: reason' with no cell text"
    - "Per-tab reader: workbook path + / + encodeURIComponent(tab)"

key-files:
  created:
    - backend/src/sheetRows.ts
    - backend/src/campaigns.ts
    - backend/src/campaigns.test.ts
    - backend/src/fixtures/work.ts
  modified:
    - backend/src/positions.ts
    - backend/src/config.ts
    - backend/src/app.ts
    - backend/src/services/storage.ts
    - backend/src/services/storage.test.ts

key-decisions:
  - "No start-up guard for WORK_WORKBOOK_PATH: unset gives 503 campaigns_unavailable with no network call, volunteer form unaffected"
  - "One warning reason (unknown or unpublished campaign) for stat rows, so logs never reveal held-back campaigns"
  - "readCalendarDate treats an absent key like null (positions treated it as invalid); unreachable because the drive API puts every header key on every row"

patterns-established:
  - "Parsers build output objects field by field; hidden columns cannot leak"

requirements-completed: [SRC-04, SRC-02, SRC-05, SRC-06, SRC-07]

duration: 20min
completed: 2026-12-14
status: complete
actuals:
  tokens: 15000
  tasks: 3
  commits: 6
plan_head_before: 0d7595fb658c96030216c07b5deda9b81de07821
plan_head_after: 02392e3e5324c5630b347e68f6c358b5e2af41f6
commits: 6
---

# Phase 18 Plan 03: GET /campaigns Summary

**GET /campaigns serves published, OPSEC-initialled campaigns with staff-typed stats, exactly as typed, from the Campaigns and Campaign stats tabs of work.xlsx, with row-numbered warnings for bad rows and 503 on any read failure.**

## Accomplishments
- Task 1 (tracer): end-to-end through a stubbed drive API, URLs `.../work.xlsx/Campaigns` and `.../work.xlsx/Campaign%20stats`, Bearer key, abort signal, tabs re-read on every request. Row helpers moved from positions.ts to sheetRows.ts; the positions suite stayed green.
- Task 2: drafts skipped silently, published rows without OPSEC initials skipped with a warning (SRC-06 as amended), slug/name/status/beneficiary/As of validation (SRC-05, SRC-07 calendar date from datetime cells), first duplicate slug wins, stats ordered by Order (null last, stable), values never computed.
- Task 3: 503 `campaigns_unavailable` with `no-store` on any failure, `public, max-age=60` on 200, reflect-if-allowed CORS with Vary: Origin, exact key sets and secret-marker test, unset WORK_WORKBOOK_PATH answers 503 with no fetch, `readSheet` throws "sheet read is paginated".
- Backend suite 199 to 223 passing; typecheck clean. No dependency added; server.ts untouched.

## Task Commits
1. Task 1 RED: `f228460` test(18-03) failing end-to-end test
2. Task 1 GREEN: `d2b402d` feat(18-03) serve published campaigns from the work workbook
3. Task 2 RED: `4109164` test(18-03) failing row-rule tests (plus fixtures/work.ts)
4. Task 2 GREEN: `097c79c` feat(18-03) skip draft, OPSEC-pending and malformed rows
5. Task 3 RED: `d5a6f63` test(18-03) failing HTTP surface and pagination tests
6. Task 3 GREEN: `02392e3` feat(18-03) 503, cache, CORS and pagination guard

## TDD Gate Compliance
Three RED (`test(18-03)`) commits, each followed by a GREEN (`feat(18-03)`) commit. RED evidence: Task 1, both tests failed on the missing route (404); Task 2, 10 of 16 failed (drafts and OPSEC-pending rows served, bad rows not skipped, stats unvalidated); Task 3, 5 failed (read failures surfaced as 500 without cache or CORS headers, paginated read accepted). The SRC-02 key-set test already passed at RED because the tracer maps fields one by one; it stays as a regression guard. No refactor commit.

## Deviations from Plan

**1. [Verify count] Task 2 test total is 16, plan asked for at least 18**
- The behavior bullets are all covered, but grouped into fewer `it` blocks (several cases loop inside one test). The `-t "SRC-05"` and `-t "SRC-07"` acceptance runs pass. The Task 3 count criterion (>= 35 across campaigns and storage tests) is met: 36 tests, all passing after GREEN.
- Impact: none on coverage; only the literal count in the plan's fails_when line for Task 2.

**2. [Rule 1 - Behaviour note] readCalendarDate treats a missing key as null**
- Old positions code treated an `undefined` deadline cell as "invalid deadline". Drive output always includes every header key, so the difference is unreachable and the positions suite passes unchanged.

## Known Stubs
None.

## Threat Flags
None. New surface is the planned public GET /campaigns, covered by T-18-09 to T-18-12.

## Issues Encountered
None. Unrelated working-tree change to `19-RESEARCH.md` was left alone.

## Self-Check: PASSED
Created files present (sheetRows.ts, campaigns.ts, campaigns.test.ts, fixtures/work.ts); all six commit hashes are ancestors of HEAD; `npm --prefix backend test` 223 passed, typecheck clean.
