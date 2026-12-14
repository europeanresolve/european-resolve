---
phase: 19-our-work-feed
plan: 02
subsystem: nav-copy-sitemap
tags: [nav, locale, sitemap, css, tdd]

requires: []
provides:
  - "src/locales/types.ts: WorkLocale; Locale extends Partial<WorkLocale>"
  - "src/locales/en.ts: nine work.* strings"
  - "Nav link 'Our work' to /work (t('work.heading')) replacing the events link"
  - "Nav.module.css: .nav padding-inline in the 22.5rem media block"
  - "sitemap(): /work entry, 8 URLs, still synchronous"
affects: [19-03, 19-05, 19-06, 19-07]

tech-stack:
  added: []
  patterns:
    - "work.* locale group typed by its own interface and enforced with satisfies Locale & VolunteerLocale & WorkLocale"

key-files:
  created:
    - src/__tests__/work-copy.test.ts
  modified:
    - src/locales/types.ts
    - src/locales/en.ts
    - src/components/layout/Nav.tsx
    - src/components/layout/Nav.module.css
    - src/app/sitemap.ts
    - src/__tests__/components.test.tsx
    - src/__tests__/profile.test.tsx
    - src/__tests__/nav-css.test.ts

key-decisions:
  - "Nav label reuses work.heading; no separate work.nav key"
  - "Nav swap follows D-30 (replace Events), not UI-SPEC open item 5 (keep three links)"
  - "fr, nl, de, uk locale files untouched; they fall back to English"

patterns-established:
  - "Expected UI-SPEC strings live inside work-copy.test.ts so a copy edit needs a deliberate test change"

requirements-completed: [FEED-04]

duration: 6min
completed: 2026-12-14
status: complete
actuals:
  tokens: 4500
  tasks: 3
  commits: 6
plan_head_before: a3e9a368b30f93ecfd67d2268841c0c45cf9953f
plan_head_after: 29f83dceddf46261385886fc6a5b26ba5706fd81
commits: 6
---

# Phase 19 Plan 02: Nav swap, work copy and sitemap Summary

The nav now shows "Our work" linking to /work, nine em-dash-free English `work.*` strings exist with English fallback in every other locale, the 320px nav padding is pinned, and /work is listed once in an 8-URL sitemap.

## What was built

- `WorkLocale` (nine keys) and `Locale extends Partial<VolunteerLocale>, Partial<WorkLocale>`; `en.ts` adds the `// work` group and the `satisfies` clause now includes `WorkLocale`.
- `Nav.tsx` renders `<Link href="/work">{t("work.heading")}</Link>` in place of the events link; wordmark and "About us" unchanged.
- `Nav.module.css`: `.nav { padding-inline: var(--space-4); }` inside the existing `@media (max-width: 22.5rem)` block; no other rule moved.
- `sitemap.ts`: `/work` entry (priority 0.9) after `/about`; function stays synchronous, `dynamic = "force-static"` kept.

## TDD gate compliance

| Task | RED | GREEN |
|------|-----|-------|
| 1 tracer (nav link + work copy) | 40ab992 (3 assertion failures: missing keys, old link) | 5198ddf |
| 2 nav padding at 22.5rem | 1d0c807 (real stylesheet test failed on the padding problem) | d091443 |
| 3 sitemap /work | cf1e7a9 (2 failures: /work once, 8 URLs) | 29f83dc |

Every RED failed on assertions, not on import errors. Tracer gate: `<verify>` re-run end-to-end passed (29/29) before expanding. No REFACTOR commit was needed.

## Verification

- Plan verification set (work-copy, components, profile, nav-css, volunteer-copy): 56 passed
- Full suite: 23 files, 453 tests passed
- `npm run typecheck` and `npm run lint`: clean
- `grep -c '"work\.' src/locales/en.ts` = 9; `grep -c '/events' Nav.tsx` = 0; `grep -c 'work.heading' Nav.tsx` = 1
- fr, nl, de, uk locale files: no diff

## Deviations from Plan

None. The plan executed as written. Note: `src/locales/en.ts` was already not Prettier-clean at HEAD (pre-existing long-string wrapping); it was left as is to keep the diff to this plan's lines. `types.ts` and all new code are Prettier-clean.

## Known Stubs

None.

## Threat Flags

None. Static literals only (T-19-06, T-19-07, T-19-SC accepted in the plan).

## Open items

- Backstop (must_haves): confirm in a real browser on the Cloudflare preview that the header is one line and at most 65px tall at 320px and 360px. Not checkable in jsdom.
- The old `/events` listing stays reachable by URL and Run for Ukraine breadcrumbs until phase 22.

## Self-Check: PASSED

- src/__tests__/work-copy.test.ts: found
- Commits 40ab992, 5198ddf, 1d0c807, d091443, cf1e7a9, 29f83dc: found in history
