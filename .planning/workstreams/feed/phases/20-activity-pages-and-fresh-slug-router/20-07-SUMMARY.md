---
phase: 20-activity-pages-and-fresh-slug-router
plan: 07
subsystem: ui
tags: [react, css-modules, activity-page, refresh, takedown, vitest, tdd]

requires:
  - phase: 20-activity-pages-and-fresh-slug-router
    provides: ActivityArticle and ArticleLabels (20-06), work.* locale keys (20-04), fetchActivity, isVisible, brusselsToday (20-01)
provides:
  - activityLabels(), ActivityLabels and StateLabels, the single t()-based label assembler
  - ActivityShell, Paper wrapper with nav clearance, Breadcrumbs and article column
  - ActivitySkeleton, ActivityNotFound, ActivityUnavailable presentations
  - ActivityPage, client shell that shows baked content then refreshes in place and takes itself down on 404 or a future date
affects: [20-08 fresh-slug router, 20-09 page shells, 20-10 preview checks]

status: complete
actuals:
  tokens: 14000
  tasks: 3
  commits: 5
plan_head_before: a04b7c4a4deabb5166fd754e85c4d1582746c5a4
plan_head_after: 1868934abaeb9b49f89959bfaf371dcbe2950197

tech-stack:
  added: []
  patterns:
    - "Refresh effect with a live flag clearing on cleanup guards every state set (same as useFreshActivities)"
    - "Clock read inside the effect only, so server HTML and first client render match"
    - "Only not_found or a future date reaches the Not found state; unavailable and bad responses change nothing"
    - "CSS contract tests read the module source and pin tokens"

key-files:
  created:
    - src/lib/work-labels.ts
    - src/components/ui/ActivityShell.tsx
    - src/components/ui/ActivityShell.module.css
    - src/components/ui/ActivityStates.tsx
    - src/components/ui/ActivityStates.module.css
    - src/components/ui/ActivityPage.tsx
    - src/__tests__/activity-refresh.test.tsx
    - src/__tests__/activity-states.test.tsx
  modified: []

key-decisions:
  - "Skeleton bars are targeted with adjacent-sibling selectors (.tile + .titleBar, .leadBar + .leadBar + .leadBar), not nth-of-type, because the status div and every bar are all divs"
  - "Module CSS has no @layer wrapper, matching the other ui modules in the repo"
  - "The takedown trade-off (crawlers and link previews see baked HTML until the nightly rebuild) is accepted and goes into the phase 22 runbook"

requirements-completed: []
---

# Phase 20 Plan 07: Activity shell, states and refreshing page Summary

A pre-built activity page now renders its baked content at once, asks the backend again on load, swaps the fresh activity in place (same article node), stays silent on any failure and replaces itself with the Not found state on a 404 or a future-dated result.

## Tasks

| Task | Name | RED | GREEN |
| ---- | ---- | --- | ----- |
| 1 | Tracer: baked render then in-place refresh, labels, shell | 5302324 | df7af93 |
| 2 | Takedown and failure paths, skeleton, not found, unavailable | 64c1e10 | 7a8875e |
| 3 | Styles, skeleton pulse, reload button, CSS contract | (no RED, auto task) | 1868934 |

## RED evidence

- Task 1 RED (stubs returning null / empty object): all 5 cases failed on assertions (missing heading, article, fetch calls, campaign text, share link), not on imports.
- Task 2 RED (stub states returning null, no gone handling): 6 cases failed first: skeleton, Not found, Unavailable, headingRef, 404 takedown, future-date takedown. The silent-failure, unmount, campaigns-503 and activityLabels cases passed already, since they pin behaviour that the Task 1 implementation or labels satisfied; they stay as regression guards.

## Deviations from Plan

None. Notes: the 20-06 `ArticleLabels` type is imported by `work-labels.ts`, so `work-labels.ts` is importable from server and client code. REQUIREMENTS.md already had ACTP-01 and ACTP-03 ticked; left as is, since 20-08 and 20-09 still contribute to them.

## Verification

- `npx vitest run src/__tests__/activity-refresh.test.tsx src/__tests__/activity-states.test.tsx src/__tests__/work-refresh.test.tsx`: 56 passed
- `npm run typecheck` and `npm run lint`: exit 0
- Neither new CSS module contains a hex colour or `--color-link-hover`

## Known Stubs

None. (The RED-phase stubs were replaced in the GREEN commits.)

## Threat Flags

None. T-20-23, T-20-24 and T-20-25 are mitigated as planned: 404 or future date hides the article, a live flag guards late responses, and Unavailable copy never says "find", "exist" or "removed".

## Self-Check: PASSED
