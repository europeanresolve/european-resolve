---
phase: 19-our-work-feed
plan: 03
subsystem: ui-components
tags: [react, css-modules, tdd, activity-feed, plain-text]
status: complete

requires:
  - phase: 19-our-work-feed
    provides: "src/lib/work.ts (Activity, dateParts, formatActivityDate, activityHref) from 19-01"
provides:
  - "DateTile (size s or m): image-free, aria-hidden date tile built from dateParts"
  - "ActivityMeta: one <time datetime> plus the category badge"
  - "ActivityCard: carousel card, four fields, stretched title link in an h3"
  - "ActivityRow: /work row, h2 title, impact, summary and campaign line only when non-empty"
  - "src/__tests__/work-cards.test.tsx: 19 tests (rendering, plain-text and href guards, source guards, CSS contract pins)"
affects: [19-05, 19-06, 19-07]

plan_head_before: 8120651b493abcd648a1fcf1e3fee5cdcb532942
plan_head_after: 1ed0f40ed8ae450ec2d06be4602f0f2b49072ea2

actuals:
  tokens: 4500
  tasks: 2
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Stretched link: title a::after with position absolute and inset 0 against a position relative card or row; clamp on the heading only, never overflow hidden on the link or card"
    - "Focus ring on the whole card via :has(a:focus-visible); the link's own outline removed"
    - "CSS contract pinned by reading the stylesheet source in a test (nav-css.test.ts precedent)"

key-files:
  created:
    - src/components/ui/DateTile.tsx
    - src/components/ui/DateTile.module.css
    - src/components/ui/ActivityMeta.tsx
    - src/components/ui/ActivityMeta.module.css
    - src/components/ui/ActivityCard.tsx
    - src/components/ui/ActivityCard.module.css
    - src/components/ui/ActivityRow.tsx
    - src/components/ui/ActivityRow.module.css
    - src/__tests__/work-cards.test.tsx
  modified: []

key-decisions:
  - "Components are hook-free and import no locale bundle, so 19-05 and 19-06 client components can reuse them without bundle growth or hydration mismatch"
  - "Row empty-field rule implemented by a small hasText guard (string and non-blank after trim) for impact, summary and campaignLine"

patterns-established:
  - "Components read named fields only (slug, title, date, category, plus impact and summary on the row), so extra wire keys never reach the DOM"

requirements-completed: [FEED-01, FEED-06]

duration: 6min
completed: 2026-12-14
---

# Phase 19 Plan 03: Activity card and row components Summary

Image-free ActivityCard and ActivityRow built on a shared aria-hidden DateTile and a single-`<time>` ActivityMeta, with plain-text rendering, a whole-card stretched title link and 3-line title clamps pinned by tests.

## What was built

- **Task 1 (tracer):** DateTile, ActivityMeta, ActivityCard and their CSS modules. The card shows exactly tile, one date, category badge and title; the title link (`activityHref(slug)`) covers the whole card through `::after`.
- **Task 2:** ActivityRow with a two-column layout (20rem and 1fr from 48rem), the same stretched link, clamp and focus rules, and impact, summary and campaign line rendered only when non-empty.

## TDD record

- RED 1: `85dc3b4` test(19-03): 9 of 11 tests failed on rendering and CSS assertions with empty shells (imports resolved, so not a missing-module RED).
- GREEN 1: `5d50656` feat(19-03): ActivityCard, 11 passing.
- RED 2: `5d414a8` test(19-03): 6 new tests failed on assertions against an empty ActivityRow shell.
- GREEN 2: `1ed0f40` feat(19-03): ActivityRow, 19 passing.
- REFACTOR: not needed. Card and row share the title, link, focus rules by design (plan: one stylesheet per component), so no extraction.

## Verification

- `npx vitest run src/__tests__/work-cards.test.tsx`: 19 passed.
- `npm run typecheck` and `npm run lint`: clean. Prettier check clean on all new files.
- `git diff` on EventCard.tsx, EventCard.module.css and tokens.css is empty.
- `line-clamp: 3` appears 4 times in ActivityRow.module.css (needs 2 or more); `grid-template-columns: 20rem` once.

## Deviations from Plan

None. Plan executed as written. The `@media (min-width: 48rem)` wrapper satisfies the `min-width: 48rem` pin.

## Known Stubs

None.

## Threat Flags

None. No new network, auth or file-access surface; T-19-08, T-19-10 and T-19-23 mitigations are covered by tests (literal markup text, extra-key leak test, `javascript:` slug stays under `/work/`).

## Deferred to preview (backstop checks)

- Longest real title (15 February Shahed replica) clamping to three lines at 1440px and 375px with the full accessible name.
- Longest category badge staying on one line while the meta row wraps.
- FIGMA-OPEN values (tile padding, 20rem tile column, badge padding, day line height) are at UI-SPEC defaults; impact and campaign lines are unclamped by design (flagged assumption).

## Self-Check: PASSED

All nine created files exist; commits 85dc3b4, 5d50656, 5d414a8, 1ed0f40 are ancestors of HEAD.
