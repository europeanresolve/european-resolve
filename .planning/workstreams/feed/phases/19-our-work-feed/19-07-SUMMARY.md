---
phase: 19-our-work-feed
plan: 07
subsystem: homepage
tags: [next, server-component, tdd, tracer, fail-closed, activity-feed]
status: complete

requires:
  - phase: 19-our-work-feed
    provides: "loadActivitiesOrThrow (19-01), work.* locale keys (19-02), ActivityCarousel (19-06)"
provides:
  - "src/app/page.tsx: async Home, five newest visible activities, ActivityCarousel under the untouched hero, labels from t()"
  - "src/__tests__/work-home.test.tsx: homepage composition, fail-closed and D-30 guard tests"
  - "about.test.tsx and copy-sweep.test.tsx migrated to render(await Home())"
affects: [19-08]

plan_head_before: 2048262400b37bb25d9d7c3af9f21a78a2cc92be
plan_head_after: 1b53f1818d113781f0e264053d02cc9dcec9dc99

actuals:
  tokens: 5500
  tasks: 1
  commits: 2

tech-stack:
  added: []
  patterns:
    - "Home awaits the same throwing loader as /work, so any backend failure fails next build"
    - "Legacy tests rendering an async server component use vi.mock('server-only') plus a fetch stub with past-dated fixtures"

key-files:
  created:
    - src/__tests__/work-home.test.tsx
  modified:
    - src/app/page.tsx
    - src/__tests__/about.test.tsx
    - src/__tests__/copy-sweep.test.tsx

key-decisions:
  - "Home slices the loader result to five itself; the carousel receives only the five and needs no campaign data (D-20)"
  - "The progress label template is passed unfilled; the carousel fills {current} and {total}"

requirements-completed: [FEED-06, FEED-05, FEED-02, FEED-03]

duration: 15min
completed: 2026-12-14
---

# Phase 19 Plan 07: Homepage Our work carousel Summary

Homepage is now an async server component that renders the five newest visible activities in the "Our work" carousel under the unchanged hero, and throws (failing the build) when GET /activities is unreachable, malformed, empty or all future-dated.

## Commits

- `ea23aa0` test(19-07): failing homepage carousel and fail-closed tests, plus migration of about and copy-sweep to `render(await Home())`
- `1b53f18` feat(19-07): async Home with `loadActivitiesOrThrow().slice(0, 5)` and `<ActivityCarousel initial labels />`

## RED evidence

The RED run failed on assertions, not imports: 10 work-home tests failed (no "Our work" region found, `.rejects` got a non-promise because Home was still synchronous, no refresh fetch). The migrated about and copy-sweep tests passed already under the synchronous Home, as expected for a pure migration.

## Verification

- `npx vitest run` : 30 files, 568 tests pass
- `npm run typecheck` and `npm run lint` exit 0
- `src/app/page.module.css` not touched; hero markup, metadata and `LegacyHashRedirect` line unchanged
- Not run: a real `npm run build` (production backend returns 404 for /activities, so /work fails closed by design)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test fixture title contained "Campaign"**
- **Found during:** GREEN run
- **Issue:** Test 4 asserted no "Campaign" text, but its own fixture title was "Campaign item"
- **Fix:** Renamed the fixture to "Run day item"
- **Files modified:** src/__tests__/work-home.test.tsx
- **Commit:** 1b53f18

No REFACTOR commit: the tracer needed none.

## Known Stubs

None.

## Deferred Issues

`npx prettier --check` reports `src/app/page.tsx` and `src/__tests__/about.test.tsx`; both were already non-conforming at HEAD before this plan (page.tsx h1 wrapping), so they were left alone.

## Threat Flags

None. T-19-19 (outage blocks deploys) is the accepted FEED-05 cost, proven deliberate by the fail-closed tests.

## Self-Check: PASSED

- FOUND: src/__tests__/work-home.test.tsx, src/app/page.tsx
- FOUND commits ea23aa0 and 1b53f18
