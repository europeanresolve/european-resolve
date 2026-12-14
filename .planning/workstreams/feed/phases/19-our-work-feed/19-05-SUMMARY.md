---
phase: 19-our-work-feed
plan: 05
subsystem: work-page
tags: [nextjs, static-export, fail-closed, react, tdd, activity-feed]
status: complete

requires:
  - phase: 19-our-work-feed
    provides: "work.ts and work-build.ts (19-01), locale keys (19-02), ActivityRow (19-03), refresh hooks (19-04)"
provides:
  - "src/app/work/page.tsx: async WorkPage, fail-closed through both throwing loaders, plus /work metadata"
  - "src/components/ui/ActivityList.tsx: client list of ActivityRow, replace-on-refresh rows and campaign-name refresh"
  - "src/app/work/page.module.css, src/components/ui/ActivityList.module.css: Paper surface, shell, amber h1 underline, list reset and row separators"
  - "src/__tests__/work-page.test.tsx (14 tests) and src/__tests__/work-list.test.tsx (17 tests)"
affects: [19-06, 19-07, 19-08]

plan_head_before: 8efa331a79d1e2ef629bb65c4d628fe6fd3e8843
plan_head_after: 9b5015cf14e8342f6b1a6898c615a761f809adc1

actuals:
  tokens: 5200
  tasks: 2
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Server page awaits both throwing loaders with Promise.all; any rejection fails next build"
    - "Client list takes the campaign template as a prop so the bundle never imports @/locales"
    - "Rows keyed by slug so refreshed lists keep existing DOM nodes"

key-files:
  created:
    - src/app/work/page.tsx
    - src/app/work/page.module.css
    - src/components/ui/ActivityList.tsx
    - src/components/ui/ActivityList.module.css
    - src/__tests__/work-page.test.tsx
    - src/__tests__/work-list.test.tsx
  modified: []

key-decisions:
  - "Page wrapper paints --color-background itself because #main paints --color-surface (white) in the base layer"
  - "Campaign line built in ActivityList via campaignName (own-key check) and fillTemplate; slug never printed"
  - "No loading, error or empty UI: the build guarantees a non-empty list and the hooks ignore bad refreshes"

requirements-completed: [FEED-01, FEED-02, FEED-03, FEED-05]
---

# Phase 19 Plan 05: /work page Summary

`/work` renders every visible activity newest first with its campaign name when mapped, fails the build on any bad backend response, and refreshes rows and campaign names in the browser on load without ever clearing the pre-built list.

## Commits

| Task | Phase | Commit | Message |
| ---- | ----- | ------ | ------- |
| 1 | RED | bb6f69d | test(19-05): add failing /work page tests with empty page and list shells |
| 1 | GREEN | e9ca368 | feat(19-05): add fail-closed /work page and ActivityList |
| 2 | RED | 1b62785 | test(19-05): add failing ActivityList refresh tests |
| 2 | GREEN | 9b5015c | feat(19-05): refresh ActivityList rows and campaign names on load |

No REFACTOR commit: the files are already minimal.

## TDD Gate Compliance

- Task 1 RED: all 14 tests failed on assertions (missing heading and articles, undefined metadata, promise resolved `null` instead of rejecting, empty CSS files); the empty shells made imports resolve, so no import error. GREEN: 14 of 14 pass.
- Task tracer gate: after Task 1 GREEN the automated `<verify>` was re-run (14 passing, typecheck and lint clean) before expanding to Task 2.
- Task 2 RED: 14 of 17 failed on assertions (refresh never wired, so `['Alpha','Beta']` stayed in place, fetch never called, no campaign line after refresh); the 3 initial-render tests passed, as the plan expected. GREEN: 17 of 17 pass.
- Full suite after GREEN: 27 files, 523 tests passing; `npm run typecheck` and `npm run lint` clean.

## Deviations from Plan

None - plan executed as written. `git diff --stat -- src/app/events` is empty.

## Known Stubs

None.

## Threat Flags

None. T-19-15 is mitigated and tested (unknown slug "gone" and prototype key "constructor" render no line and the slug text is absent from the DOM). T-19-16 accepted as planned.

## Notes for the owner

- Empty `/campaigns` fails the whole build (locked FEED-05 behaviour, 19-RESEARCH Open Question 1); only `loadCampaignsOrThrow` would change if that should be allowed.
- Row impact line and campaign name have no clamp (unresolved UI consideration carried from 19-03).

## Self-Check: PASSED

- Files present: page.tsx, page.module.css, ActivityList.tsx, ActivityList.module.css, work-page.test.tsx, work-list.test.tsx
- Commits present: bb6f69d, e9ca368, 1b62785, 9b5015c
