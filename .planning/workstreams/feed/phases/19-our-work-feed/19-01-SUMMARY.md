---
phase: 19-our-work-feed
plan: 01
subsystem: data-layer
tags: [fail-closed, brussels-date, intl, tdd, server-only]

requires: []
provides:
  - "src/lib/work.ts: Activity, Campaign, fetchActivities, fetchCampaigns, brusselsToday, visibleActivities, formatActivityDate, dateParts, campaignNames, campaignName, fillTemplate, activityHref"
  - "src/lib/work-build.ts (server-only): loadActivitiesOrThrow, loadCampaignsOrThrow"
affects: [19-02, 19-03, 19-04, 19-05, 19-06, 19-07, 19-08, 20-activity-pages-and-fresh-slug-router, 21-campaign-pages]

tech-stack:
  added: []
  patterns:
    - "One private fetchList(path, key, init) behind fetchActivities and fetchCampaigns: never throws, null on any failure"
    - "Build loaders throw 'Refusing to build' instead of degrading to []"
    - "Dates anchored at noon UTC and formatted with a long month so build and browser print the same text"

key-files:
  created:
    - src/lib/work.ts
    - src/lib/work-build.ts
    - src/__tests__/work-lib.test.ts
    - src/__tests__/work-build.test.ts
  modified: []

key-decisions:
  - "fetchActivities and fetchCampaigns share one private generic fetchList instead of two copies of the envelope check"
  - "No REFACTOR commit: the shared helper was written into GREEN, so no duplication was left to remove"
  - "volunteer.ts is read only (BACKEND_URL import); git diff on it is empty"

patterns-established:
  - "Loader tests mock server-only and fake only Date (vi.useFakeTimers({ toFake: ['Date'] }))"

requirements-completed: [FEED-01, FEED-03, FEED-05]

duration: 15min
completed: 2026-12-14
status: complete
actuals:
  tokens: 9000
  tasks: 3
  commits: 6
plan_head_before: 0729be4fb27b4377655c7fd1bf2b015aeaa9b6e6
plan_head_after: ec41f121df9e035b22aff49f0977cedcb8b661f8
commits: 6
---

# Phase 19 Plan 01: Fail-closed work data layer Summary

Typed fetchers, Brussels-date helpers, visibility filter and build-only throwing loaders for activities and campaigns, built test-first.

## What was built

- `src/lib/work.ts` (shared, no server-only): types, fetchers (10 s AbortController timeout, null on any failure), `brusselsToday`, `visibleActivities` (date <= today, stable newest-first, same row objects, no mutation), `formatActivityDate` and `dateParts` (noon-UTC anchor, long month), `campaignNames`/`campaignName` (`Object.hasOwn`), `fillTemplate` (function replacer), `activityHref` (`/work/` + `encodeURIComponent`).
- `src/lib/work-build.ts`: `loadActivitiesOrThrow` throws `Refusing to build` on null and `empty feed` when nothing is visible; `loadCampaignsOrThrow` throws `Refusing to build` on null or empty.

## TDD gate compliance

| Task | RED | GREEN |
|------|-----|-------|
| 1 tracer | f99f89f (9 assertion failures) | 211b7e8 |
| 2 dates | 2e2ad4a (6 assertion failures) | 21d2f25 |
| 3 fetchers, map, template, href, campaigns loader | 75ba2c9 (19 assertion failures) | ec41f12 |

Every RED run failed on assertions against stubbed signatures, not on an import error. Tracer gate: `<verify>` re-run end-to-end passed (9/9) before expanding. No REFACTOR commit was needed.

## Verification

- `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-build.test.ts`: 65 passed
- `work-lib.test.ts` under default, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`: 49 passed each
- `npm run typecheck` and `npm run lint`: clean
- `git diff -- src/lib/volunteer.ts`: empty

## Deviations from Plan

None. The plan executed as written. In RED commits the stubs and the test files were committed together so every commit builds.

## Known Stubs

None. The RED-phase stubs were all replaced in GREEN.

## Threat Flags

None. No new surface beyond the plan's threat model (T-19-01 to T-19-05, T-19-09 mitigated by tests).

## Self-Check: PASSED

- src/lib/work.ts, src/lib/work-build.ts, src/__tests__/work-lib.test.ts, src/__tests__/work-build.test.ts: found
- Commits f99f89f, 211b7e8, 2e2ad4a, 21d2f25, 75ba2c9, ec41f12: found in history
