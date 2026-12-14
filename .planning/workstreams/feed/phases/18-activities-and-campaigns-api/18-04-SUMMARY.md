---
phase: 18-activities-and-campaigns-api
plan: 04
subsystem: api
tags: [fastify, activities, drive-api, work-workbook, opsec, tdd]

requires:
  - phase: 18-activities-and-campaigns-api
    provides: "18-03 sheetRows helpers, parseCampaigns, ReadWorkSheet seam, CAMPAIGN_ROWS; 18-02 approved column contract"
provides:
  - "GET /activities: published, OPSEC-checked activities (slug, title, date, category, impact, summary, campaign), newest first, read per request from the Activities and Campaigns tabs"
  - "backend/src/activities.ts: ACTIVITY_CATEGORIES, ActivityCategory, Activity, parseActivities, registerActivities"
  - "backend/src/fixtures/work.ts: ACTIVITY_ROWS and ACTIVITY_SECRET_MARKERS"
affects: [18-05, 19-our-work-feed]

actuals:
  tokens: 14000
  tasks: 3
  commits: 7
plan_head_before: ee0b25a4b520e7aa3a09065b723e89fb5e2223cf
plan_head_after: d6faf48717799c6efa23d277eec117b398574040

tech-stack:
  added: []
  patterns:
    - "Nine columns read by header and mapped field by field; an unknown sheet column can never reach the response"
    - "Same gate order as campaigns: published, then OPSEC initials, then validation, then duplicate check"

key-files:
  created:
    - backend/src/activities.ts
    - backend/src/activities.test.ts
  modified:
    - backend/src/fixtures/work.ts
    - backend/src/app.ts

key-decisions:
  - "OPSEC rule repeated in activities.ts, not extracted, so the 18-03 campaign code stays untouched"
  - "No backend filter for future-dated activities (still an open user decision, see below)"
  - "Summary has no backend length cap; trimmed only, Markdown characters kept as typed"

requirements-completed: [SRC-01, SRC-02, SRC-05, SRC-06, SRC-07]

duration: 20min
completed: 2026-12-14
status: complete
---

# Phase 18 Plan 04: GET /activities Summary

**GET /activities serves published, OPSEC-checked activities newest first with exactly seven public fields, holds back every row without checker initials, and skips and logs malformed rows by spreadsheet row number.**

## Accomplishments

- Task 1 (tracer): end to end through the stubbed drive API from `WORK_WORKBOOK_PATH`; only the Activities and Campaigns URLs are fetched, never Campaign stats.
- Task 2: gates in the order published, OPSEC initials (all four categories, empty, whitespace, checkbox), slug, title, date, category, impact/summary types, campaign, duplicate. Categories are matched ignoring case and repeated spaces and returned in the approved canonical spelling. Datetime cells give the typed date by their first 10 characters.
- Task 3: sort by date descending (stable, ties keep sheet order), `public, max-age=60` on 200, 503 `activities_unavailable` with `no-store` on any read or parse failure (including a Campaigns failure, so no unpublished slug can leak), CORS reflect-if-allowed with `Vary: Origin`.
- Allow-list proof: a fixture with a distinct secret marker in every internal column and as checker initials; none reaches the parser output or the HTTP body, and an unknown new column changes nothing.

## Task Commits

1. Task 1 RED `9fef269`, GREEN `0928ecf`
2. Task 2 RED `9a5d121`, GREEN `7e898d3`
3. Task 3 RED `33b16da`, GREEN `d6faf48`

## Verification

- `npm --prefix backend test`: 11 files, 249 tests passed (plan floor 166).
- `npm --prefix backend run typecheck`: clean.
- `-t "SRC-01"`, `"SRC-02"`, `"SRC-05"`, `"SRC-06"`, `"SRC-07"` each report passed tests.

## Deviations from Plan

**1. [Count thresholds] Test-count floors in the plan were estimates**
- activities.test.ts alone has 26 tests (plan floor 20 after Task 2 was met only after Task 3: 19 at Task 2 end, since the it.each groups and combined behavior bullets collapse into fewer `it` blocks).
- activities plus campaigns tests total 48, below the plan's floor of 55. Every behavior bullet in the plan is covered; the floor assumed one `it` per bullet value. Full suite is 249, well above 166.
- No code change; noted for the verifier.

**2. [Ledger note] `commits: 7` includes one unrelated commit**
- `6d3fa75` (`docs(19): align FEED-01, FEED-06 ...`) landed on the same branch during this plan. The plan's own commits are the six listed above.

Otherwise the plan was executed as written. The Task 1 parser was intentionally minimal (one "invalid row" reason, no gates) so Task 2 had genuine RED evidence.

## Open Decision (unresolved, not built)

**Future-dated activities are served.** GET /activities is public and a row dated after today with OPSEC checked filled early would be returned, even though the site hides future-dated activities (FEED-03). No locked decision covers a backend date filter (18-CONTEXT Deferred Ideas). Only the guide rule (Date is the day the activity happened or was handed over) protects this. The user must decide: keep the guide rule only, or hold back rows dated after today in Europe/Brussels in `parseActivities`. Threat T-18-16 stays `accept`.

Other open points carried from the plan: OPSEC checked accepts any non-empty text (so "x" counts, D-16); a date typed as text in another format is skipped, not parsed.

## Known Stubs

None.

## Threat Flags

None. The new route is covered by the plan's threat model (T-18-13 to T-18-16).

## Self-Check: PASSED

- backend/src/activities.ts, backend/src/activities.test.ts, backend/src/fixtures/work.ts, backend/src/app.ts present.
- Commits 9fef269, 0928ecf, 9a5d121, 7e898d3, 33b16da, d6faf48 are ancestors of HEAD.
