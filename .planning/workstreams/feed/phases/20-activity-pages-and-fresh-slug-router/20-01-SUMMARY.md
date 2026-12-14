---
phase: 20-activity-pages-and-fresh-slug-router
plan: 01
subsystem: data-layer
tags: [work, fetch, slug-router, tdd]
requires: []
provides:
  - "fetchActivity(slug, init) three-way result (ok / not_found / unavailable)"
  - "isRoutableSlug, slugFromPathname slug rules"
  - "isVisible single date rule behind visibleActivities"
  - "loadActivityOrThrow build-only throwing per-slug loader"
affects: [20-02, 20-03, 20-05, 20-06, 20-08, 20-09]
tech-stack:
  added: []
  patterns: ["never-throws fetch with explicit field allowlist", "fail-closed build loader wrapped in React cache()"]
key-files:
  created: []
  modified:
    - src/lib/work.ts
    - src/lib/work-build.ts
    - src/__tests__/work-lib.test.ts
    - src/__tests__/work-build.test.ts
key-decisions:
  - "Only HTTP 404 is not_found; every other failure is unavailable (D-13)"
  - "Activity object built from eight named keys, never spread (18 D-24, 19 D-31)"
  - "Slug guard runs before any fetch; '404' is not routable"
  - "One isVisible rule shared by visibleActivities and later callers"
requirements-completed: [ACTP-01, ACTP-03]
status: complete
commits: 6
plan_head_before: 124399ae5f7ee0cfb22d579d7b839f167ad367f5
plan_head_after: 9f3608e57dfbe995a638a93effa7f20ea472eaca
actuals:
  tokens: 9000
  tasks: 3
  commits: 6
duration: ~12min
completed: 2026-12-14
---

# Phase 20 Plan 01: Activity data layer Summary

By-slug `fetchActivity` with a three-way result, slug rules for the fresh-slug router, the single `isVisible` date rule, and a fail-closed `loadActivityOrThrow` build loader.

## Tasks and commits

| Task | RED | GREEN |
| ---- | --- | ----- |
| 1 Tracer: loadActivityOrThrow | 40c8371 | ea38b2a |
| 2 Slug rules and guard | 19564dc | 64fe199 |
| 3 Wire validation, failure matrix, isVisible | 890e462 | 9f3608e |

## TDD Gate Compliance

Each task has a `test(20-01)` RED commit before its `feat(20-01)` GREEN commit. RED runs failed on assertions, not import errors (stub exports were added with the tests):
- Task 1: 7 of 8 new cases failed (the "no extra keys" case passes vacuously against the stub; the exact-keys case covers it).
- Task 2: 19 failed (13 isRoutableSlug rejections, 3 slugFromPathname accepts, 3 guard cases).
- Task 3: 16 failed (envelope/field/slug-mismatch validation, isVisible true cases).

No refactor commit was needed.

## Verification

- `npx vitest run` on work-lib, work-build, work-refresh, work-page, work-list: 197 passed.
- `npm run typecheck`, eslint and prettier clean on touched files.
- `grep -c 'Refusing to build' src/lib/work-build.ts` = 4; `grep -c '^export ' src/lib/work.ts` = 18.

## Deviations from Plan

None. Plan executed as written.

## Known Stubs

None.

## Threat Flags

None. T-20-01 to T-20-04 mitigations implemented (slug allowlist plus encodeURIComponent, named-key object, slug equality, 10 s timeout).

## Self-Check: PASSED

Commits 40c8371, ea38b2a, 19564dc, 64fe199, 890e462, 9f3608e present; src/lib/work.ts and src/lib/work-build.ts contain the new exports.
