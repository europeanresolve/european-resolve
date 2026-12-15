---
phase: 20-activity-pages-and-fresh-slug-router
plan: 06
subsystem: ui
tags: [react, css-modules, activity-article, date-tile, vitest, tdd]

requires:
  - phase: 20-activity-pages-and-fresh-slug-router
    provides: ActivityBody (20-03), ShareLinks and ShareLabels (20-04), fillTemplate and ActivityDetail (work.ts)
provides:
  - ActivityArticle, one pure hook-free article for both render paths, plus the ArticleLabels type
  - DateTile size l (25rem, 3 / 2, 10rem day numeral from 30rem)
  - ActivityMeta align prop ("between" default, "start" left-aligned)
affects: [20-07, 20-08, 20-09 page shells, 20-10 preview checks]

status: complete
actuals:
  tokens: 9000
  tasks: 3
  commits: 6
plan_head_before: 281fea4c73c926d453333bd54403f8dd6fed14e4
plan_head_after: ce5ce6b560f33fdfc52182946e8a5ac862868476

tech-stack:
  added: []
  patterns:
    - "Article reads only the eight public fields by name; every field is a React text node"
    - "Summary fallback split on blank lines into plain paragraphs, never Markdown"
    - "CSS contract tests read the module source and pin tokens"

key-files:
  created:
    - src/components/ui/ActivityArticle.tsx
    - src/components/ui/ActivityArticle.module.css
    - src/__tests__/activity-article.test.tsx
  modified:
    - src/components/ui/DateTile.tsx
    - src/components/ui/DateTile.module.css
    - src/components/ui/ActivityMeta.tsx
    - src/components/ui/ActivityMeta.module.css
    - src/__tests__/work-cards.test.tsx

key-decisions:
  - "ActivityMeta is rendered in the article header from Task 1 (not only Task 2) because Task 1 Test 2 needs the single time element"
  - "Campaign and lead rules use rem for the 13px Meta size (0.8125rem, same as ActivityMeta) so the px-font-size contract holds"

requirements-completed: []
---

# Phase 20 Plan 06: ActivityArticle, tile L and left-aligned meta Summary

One pure article component renders the D-03 order (tile L, H1, optional lead, meta, optional campaign line, body or plain-text summary, Share row last) from props only, with no non-public field reachable and all styles from tokens.

## Tasks

| Task | Name | RED | GREEN |
| ---- | ---- | --- | ----- |
| 1 | Tracer: article, tile L, body, Share row | ae558db | 3d47a5e |
| 2 | Lead, campaign line, summary fallback, empty states, meta align | 6ad1ed0 | 3537d57 |
| 3 | Article styles and CSS contract | 47d8551 | ce5ce6b |

## RED evidence

- Task 1: 7 of 8 cases failed on assertions (heading not found, no article, tile class `_s_` not `l`); the stub exported the component so no import error.
- Task 2: 8 cases failed first: lead order, campaign line, summary split, summary Markdown literal, whitespace body fallback, empty body wrapper, Cyrillic and emoji, ActivityMeta align. The "body wins over summary" and "non-public fields" cases already held and act as regression guards.
- Task 3: only the article CSS token-pin case failed; the tile L and `flex-start` needles in `work-cards.test.tsx` already passed because those rules landed in Tasks 1 and 2.

## Verification

- `vitest run` on activity-article, work-cards, work-list, work-carousel: 82 tests pass.
- `npm run typecheck` and `npm run lint` exit 0.
- `grep -c 'size === "m"' DateTile.tsx` is 0.
- ActivityArticle.module.css has no hex or colour function.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] ActivityMeta rendered in Task 1, not Task 2**
- **Found during:** Task 1 GREEN
- **Issue:** Task 1 Test 2 requires exactly one `time` element, but the plan only adds ActivityMeta in Task 2.
- **Fix:** Rendered `<ActivityMeta>` (default alignment) with a `.meta` wrapper in Task 1; Task 2 switched it to `align="start"`.
- **Files modified:** src/components/ui/ActivityArticle.tsx
- **Commit:** 3d47a5e

**2. [Process] Stray prettier run on other test files**
- **Found during:** Task 3 RED
- **Issue:** A glob `prettier --write src/__tests__/*.test.tsx` reformatted six unrelated tests.
- **Fix:** Reverted those six files with a per-file `git checkout --`; none were committed.

Otherwise the plan was executed as written.

## Known Stubs

None. `campaignName` is intentionally supplied by the page shells (20-07 to 20-09), and the campaign line links nowhere until phase 21.

## Deferred / Human Checks

- Task 3 human visual check (long title, 300-character impact, no impact, at 320px and 1280px) is not run here; it is covered by the 20-10 preview pass.
- FIGMA-OPEN values (tile L size, padding, header gaps) are UI-SPEC defaults, CSS-only to change.
- `components.test.tsx` was not run in this plan; 20-10 runs the full suite.

## Threat Flags

None.

## Self-Check: PASSED

Files present: ActivityArticle.tsx, ActivityArticle.module.css, activity-article.test.tsx, 20-06-SUMMARY.md. Commits ae558db, 3d47a5e, 6ad1ed0, 3537d57, 47d8551, ce5ce6b verified in history.
