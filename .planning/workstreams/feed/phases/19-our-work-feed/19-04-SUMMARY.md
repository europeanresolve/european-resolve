---
phase: 19-our-work-feed
plan: 04
subsystem: client-refresh
tags: [react, hooks, tdd, activity-feed, takedown]
status: complete

requires:
  - phase: 19-our-work-feed
    provides: "src/lib/work.ts (fetchActivities, fetchCampaigns, visibleActivities, brusselsToday, campaignNames, campaignName) from 19-01"
provides:
  - "useFreshActivities(initial, limit?): returns initial on first render, then replaces the list with the refreshed, Brussels-filtered, limited list"
  - "useFreshCampaignNames(initial): returns the build map, then replaces it whole on a non-empty GET /campaigns"
  - "src/__tests__/work-refresh.test.tsx: 20 tests (replace, keep, boundary, limit, order, unmount, campaign map)"
affects: [19-05, 19-07]

plan_head_before: 3a77bc7e641e209dbadba5e5148c57c461fdb611
plan_head_after: 97785bf019675252945eadcdee5816419c832209

actuals:
  tokens: 2800
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "Refresh hook: useState(initial) plus one empty-deps effect with a live flag; setState only on a non-empty result, so no path can clear the list"
    - "Date and filter work only inside the effect, never in render, so server HTML and the first client render match"
    - "Date-only fake timers (toFake: [Date]) so waitFor keeps running"

key-files:
  created:
    - src/lib/useFreshActivities.ts
    - src/__tests__/work-refresh.test.tsx
  modified: []

key-decisions:
  - "Both hooks live in one plain module, no directive; only client components import it"
  - "No eslint-disable: the config has no react-hooks plugin and an unknown rule name in a disable comment is an error"
  - "Empty-deps effect because initial and limit are build-time constants"

requirements-completed: [FEED-02, FEED-03, FEED-05]
---

# Phase 19 Plan 04: Client refresh hooks Summary

Client-only hooks that keep the pre-built list on screen and swap in the live one: replace-not-merge (takedown works), Europe/Brussels date filter on every refresh, and any failure or empty result leaves the build list untouched.

## Commits

| Task | Phase | Commit | Message |
| ---- | ----- | ------ | ------- |
| 1 | RED | 3187714 | test(19-04): add failing useFreshActivities replace tests with passthrough shell |
| 1 | GREEN | 121c221 | feat(19-04): add useFreshActivities replacing the pre-built list with the refreshed one |
| 2 | test | 7c43245 | test(19-04): pin keep rules, Brussels boundary, limit-after-filter, order and unmount |
| 3 | RED | 905e95b | test(19-04): add failing useFreshCampaignNames tests with passthrough shell |
| 3 | GREEN | 97785bf | feat(19-04): add useFreshCampaignNames refreshing the slug-to-name map |

No REFACTOR commit: the hooks are already minimal.

## TDD Gate Compliance

- Task 1 RED: 3 of 4 tests failed on assertions (no fetch call, `['a','b']` vs `['n','a','b']`, `['a','b']` vs `['a']`); the passthrough shell made imports resolve, so no import error. GREEN: 4 of 4 pass.
- Task 2: Tests 1 to 9 (12 test cases) all passed immediately. They characterise behaviour Task 1 already built (filter in effect, limit after filter, `live` flag, non-empty-only setState). The plan asked for Tests 5, 6 and 8 to fail first; they could not, because the Task 1 implementation was already written to the full spec. To prove they are not vacuous, the implementation was mutated and each mutant checked:
  - limit applied before the filter: "applies limit after the filter" fails
  - UTC date instead of `brusselsToday()`: the 2026-12-06T23:30:00Z boundary test fails
  - `setList(next)` without the non-empty guard: the empty and all-future keep tests fail
  - `live` guard removed: no test fails (see Known Limitation)
- Task 3 RED: 4 of 4 failed on assertions against the passthrough shell. GREEN: 20 of 20 pass, also under `TZ=Pacific/Kiritimati`.

## Verification

- `npx vitest run src/__tests__/work-refresh.test.tsx`: 20 passed, also with `TZ=Pacific/Kiritimati`
- `npm run typecheck` and `npm run lint`: exit 0
- `grep -c 'no-store'` = 2 (one per hook), `eslint-disable` = 0, `export function useFresh` = 2, `fetchCampaigns` present
- `git diff` on `EventTimeline.tsx` and `events.ts`: empty

## Deviations from Plan

None in behaviour. One process deviation: the plan required Tests 5, 6 and 8 to fail before implementation; they passed on first run because Task 1's implementation already satisfied them. Covered by the mutation checks above.

## Known Limitation

The unmount test (does not update state after unmount) cannot detect removal of the `live` guard: React 19 ignores `setState` on an unmounted hook without warning or visible change, so the guard is unobservable from `result.current` or `console.error`. The guard stays as defence against late resolution; the test pins that no error is logged and the list is untouched.

## Threat Model

T-19-11 (takedown), T-19-12 (future-dated rows) and T-19-13 (blanked list) are mitigated and test-covered. T-19-14 (60 s backend cache plus drive cache) is accepted and belongs in the phase 22 runbook. No new surface found.

## Known Stubs

None.

## Self-Check: PASSED

- src/lib/useFreshActivities.ts: FOUND
- src/__tests__/work-refresh.test.tsx: FOUND
- Commits 3187714, 121c221, 7c43245, 905e95b, 97785bf: all ancestors of HEAD
