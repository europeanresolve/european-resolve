---
phase: 20-activity-pages-and-fresh-slug-router
plan: 05
subsystem: seo
tags: [rss, sitemap, next-static-export, vitest, tdd]

requires:
  - phase: 20-activity-pages-and-fresh-slug-router
    provides: loadActivitiesOrThrow, activityHref, visibleActivities (work.ts, work-build.ts)
provides:
  - RSS 2.0 feed at /work/feed.xml built from the visible, fail-closed activity list
  - Async sitemap listing every visible /work/<slug>
  - Shared BASE_URL and SITE_NAME constants in src/lib/seo.ts
affects: [20-09 seo metadata, 20-10 preview checks]

status: complete
actuals:
  tokens: 3900
  tasks: 3
  commits: 6
plan_head_before: 4b7d7ee6b7cd121098a1d24ecd400ddd6e9f068e
plan_head_after: a2509da84c5a2e8a934d12392dcab589898c7122

tech-stack:
  added: []
  patterns:
    - "Pure XML builder with a fixed item shape (five known fields, never iterates row keys)"
    - "Build-time loaders reject rather than catch, so a failed backend fails next build"

key-files:
  created:
    - src/lib/seo.ts
    - src/lib/work-rss.ts
    - src/app/work/feed.xml/route.ts
    - src/__tests__/work-rss.test.ts
  modified:
    - src/app/sitemap.ts
    - src/__tests__/profile.test.tsx
    - src/__tests__/volunteer-copy.test.ts

key-decisions:
  - "Escape instead of CDATA for all feed text (T-20-16)"
  - "Activity sitemap entries carry priority 0.7 and no lastModified (activity date is not a modification date)"

requirements-completed: [FEED-07, ACTP-07]
---

# Phase 20 Plan 05: RSS feed and async sitemap Summary

RSS 2.0 at `/work/feed.xml` and an async sitemap that both come from the same fail-closed visible activity list, with XML-safe escaping and a fixed five-element item shape.

## Tasks

| Task | Commit RED | Commit GREEN |
| ---- | ---------- | ------------ |
| 1 Tracer feed route | 7fb0156 | 3fd96b4 |
| 2 Feed hardening | 3af9df0 | a9ead26 |
| 3 Async sitemap | 492d594 | a2509da |

## RED evidence

- Task 1: all 5 cases failed on assertions (stubbed route returned an empty text response, parser error and no rejection), not on import errors.
- Task 2: 3 of 7 new cases failed first (control character stripping, hostile text with a NUL character, whitespace description fallback). The other four already held after Task 1.
- Task 3: the activity-order, count of 11 and rejection cases failed on the still-synchronous sitemap (entries missing, rejects given a non-promise). The existing assertions and volunteer case passed through `await` on the sync value.

## Verification

`npx vitest run` full suite 33 files, 726 tests pass. `npm run typecheck` and `npm run lint` exit 0. `grep -c 'async function sitemap' src/app/sitemap.ts` is 1. `npm run build` was not run (needs the live backend); the Content-Type of the static `feed.xml` is checked in 20-10.

## Deviations from Plan

None - plan executed as written. One lint detail: an `eslint-disable no-control-regex` comment was unneeded (rule did not fire) and was removed.

## Known Stubs

None.

## Threat Flags

None. The feed and sitemap are the surfaces already covered by T-20-16 to T-20-19.

## Self-Check: PASSED

Files and the six commits exist (verified via git log over the plan range).
