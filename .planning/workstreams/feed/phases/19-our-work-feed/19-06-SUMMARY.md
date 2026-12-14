---
phase: 19-our-work-feed
plan: 06
subsystem: work-carousel
tags: [react, scroll-snap, css-modules, tdd, activity-feed]
status: complete

requires:
  - phase: 19-our-work-feed
    provides: "work.ts (19-01), ActivityCard (19-03), useFreshActivities (19-04)"
provides:
  - "src/lib/carousel.ts: pure nearestIndex and stepTarget snap math"
  - "src/components/ui/ActivityCarousel.tsx: client carousel (props initial, labels), type CarouselLabels"
  - "src/components/ui/ActivityCarousel.module.css: native scroll-snap geometry with end padding, header, controls, progress"
  - "src/__tests__/work-carousel-math.test.ts and work-carousel.test.tsx (33 tests incl. CSS contract pins)"
affects: [19-07, 19-08]

plan_head_before: 5a07d887e9312ca22177f171d43f77de26d36798
plan_head_after: ba545fd965e97d442d207923f21972008cf78ff4

actuals:
  tokens: 6400
  tasks: 3
  commits: 6

tech-stack:
  added: []
  patterns:
    - "Native overflow scroll plus CSS scroll-snap; JS only reads scrollLeft and calls scrollTo({ left }) with no behavior key, so CSS decides smooth or instant"
    - "Stored scroll index clamped at render so a shorter refreshed list never leaves a stale counter"
    - "CSS contract tests read the module source because jsdom cannot exercise layout"

key-files:
  created:
    - src/lib/carousel.ts
    - src/components/ui/ActivityCarousel.tsx
    - src/components/ui/ActivityCarousel.module.css
    - src/__tests__/work-carousel-math.test.ts
    - src/__tests__/work-carousel.test.tsx
  modified: []

key-decisions:
  - "Bars use two classes on the current bar (bar plus barCurrent) so the amber override sits after the base rule and size is declared once"
  - "Heading underline is a top-level .heading::after rule (not nested) so the CSS contract test can find its block"
  - "Previous gets a mirrored chevron via an inline scaleX(-1) on the one shared SVG instead of a second icon"

requirements-completed: [FEED-06, FEED-02, FEED-03]
---

# Phase 19 Plan 06: Homepage carousel Summary

`ActivityCarousel` shows the five newest activities in a native scroll-snap track with Previous/Next buttons, a bars-and-counter progress indicator, keyboard focus kept on screen, and refresh through `useFreshActivities(initial, 5)`; no carousel library was added.

## Commits

| Task | Phase | Commit | Message |
| ---- | ----- | ------ | ------- |
| 1 | RED | 12abf1d | test(19-06): add failing carousel snap math and tracer tests |
| 1 | GREEN | c8108df | feat(19-06): add carousel snap math and tracer component |
| 2 | RED | e2dd204 | test(19-06): add failing carousel boundary and focus tests |
| 2 | GREEN | ea7e9f0 | feat(19-06): guard carousel boundaries and keep focused cards on screen |
| 3 | RED | 757c5ad | test(19-06): add failing carousel CSS contract tests |
| 3 | GREEN | ba545fd | feat(19-06): add full carousel stylesheet with scroll-snap geometry |

## TDD record

- Task 1 RED: the 10 tests failed on assertions (`expected -1 to be 2`, `Unable to find an accessible element with the role "list"`), not on a missing module, because the shells existed.
- Task 2 RED: only 2 of 20 tests failed (disabled click must not scroll; focus must call scrollIntoView). The rest are characterisation of behaviour that already held after Task 1: Previous/Next `aria-disabled` markup, one/two/zero items, the clamp on a shorter refreshed list (render clamp written in Task 1), the refresh rules (delivered by the 19-04 hook), semantics, content rules and the source check.
- Task 3 RED: 5 of 6 CSS contract tests failed against the minimal stylesheet; the `--font-semibold` test passed already (characterisation).

## Verification

- `npx vitest run` (whole suite): 29 files, 556 tests pass. `npm run lint` and `npm run typecheck` exit 0. `package.json` and `package-lock.json` unchanged.
- `npm run build` fails on `/work` in this environment. That is the fail-closed build from plan 19-05 (no backend data), unrelated to this plan; no page imports the carousel yet (19-07).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] CSS contract test could not find a nested heading underline or shared bar rule**
- **Found during:** Task 3 GREEN
- **Issue:** A nested `&::after` and a shared `.bar, .barCurrent` rule made the block lookups return the wrong block.
- **Fix:** Top-level `.heading::after` rule; `.barCurrent` applied together with `.bar`.
- **Files modified:** ActivityCarousel.module.css, ActivityCarousel.tsx
- **Commit:** ba545fd

**2. [Rule 1 - Bug] Comment containing the banned viewport unit failed the contract test**
- **Found during:** Task 3 GREEN
- **Fix:** Reworded the CSS comment.
- **Commit:** ba545fd

The All-activities arrow `className` and prettier formatting were applied in the Task 2 GREEN commit (a first sed attempt failed on macOS and the Task 1 GREEN commit went in unformatted).

## Pending real-browser backstops

Not verifiable in jsdom; pending the Cloudflare preview: 1440px three-and-a-half cards and four Next clicks to "5 / 5"; 1024px and 375px every card reaches the start edge; 375px about 1.2 cards with arrows hidden and bars/counter kept; Tab focus snaps each card in Chromium, Safari and Firefox with the ring around the whole card; reduced motion jumps instantly. Firefox and real iOS Safari were not probed in research.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

All five created files exist and all six commits are ancestors of HEAD.
