---
phase: 16-volunteer-form-page
plan: 04
subsystem: ui
tags: [volunteer, sitemap, static-export, tdd, design-tokens]

requires:
  - phase: 16-01
    provides: /volunteer route, 66 volunteer.* keys, VolunteerClient shell
provides:
  - Sitemap-only discovery for /volunteer (D-02)
  - volunteer-copy.test.ts FORM-04 guard (66 keys, em dash, locale fallback)
  - UI-SPEC page layout shell and dark-mode --color-error contrast fix
affects: [16-02, 16-03, 16-VERIFICATION]

actuals:
  tokens: 22000
  tasks: 2
  commits: 3

plan_head_before: 41063e1d89746b670e4890e2a45efc44f01bb1fc
plan_head_after: ed42ad161f3c500b9e237cf1868e952164f65d31
commits: 3

tech-stack:
  added: []
  patterns: [sitemap-only volunteer entry; @layer components page shell; dark red-60 error token]

key-files:
  created:
    - src/__tests__/volunteer-copy.test.ts
    - src/app/volunteer/page.module.css
  modified:
    - src/app/sitemap.ts
    - src/__tests__/profile.test.tsx
    - src/app/volunteer/page.tsx
    - src/styles/tokens.css

key-decisions:
  - "Volunteer sitemap priority 0.7 before /privacy (D-02; no nav/footer/home links)"

patterns-established:
  - "FORM-04 copy guard: 66 volunteer.* keys, \\u2014 scan, en fallback via tWithLocale"

requirements-completed: [FORM-04]

coverage:
  - id: D1
    description: "/volunteer in sitemap and static export once"
    requirement: FORM-04
    verification:
      - kind: unit
        ref: "src/__tests__/volunteer-copy.test.ts#lists /volunteer once"
        status: pass
      - kind: other
        ref: "npm run build && grep out/sitemap.xml"
        status: pass
    human_judgment: false
  - id: D2
    description: "English volunteer copy guard and locale fallback"
    requirement: FORM-04
    verification:
      - kind: unit
        ref: "src/__tests__/volunteer-copy.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Page layout shell and dark-mode error contrast"
    requirement: FORM-04
    verification:
      - kind: unit
        ref: "src/__tests__/volunteer-page.test.tsx"
        status: pass
      - kind: other
        ref: "grep Volunteer with European Resolve out/volunteer.html"
        status: pass
    human_judgment: true
    rationale: "PLAN human-check: layout fit and contrast at 320–375px in light/dark need a real browser"

duration: 3min
completed: 2026-11-30
status: complete
---

# Phase 16 Plan 04: Volunteer page shell and discovery Summary

**`/volunteer` is sitemap-discoverable with a copy guard, UI-SPEC layout shell, and readable dark-mode field errors, with no new nav links.**

## TDD Gate Compliance

| Task | RED commit | GREEN commit | Notes |
|------|------------|--------------|-------|
| 1 Tracer | afd7a06 | 51aaab3 | Sitemap + profile URL count |
| 2 Layout/tokens | — | ed42ad1 | Single implementation commit |

### RED evidence (Task 1)

- Targets: `lists /volunteer once`, `has 7 unique URLs`
- Failures: 0 volunteer URLs in sitemap; profile expected 7, got 6
- Regression guards (66 keys, em dash, fallback) passed at RED

## Performance

- **Duration:** 3 min
- **Started:** 2026-11-30T19:29:38Z
- **Completed:** 2026-11-30T19:32:00Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- Sitemap lists `https://european-resolve.org/volunteer` once (7 unique URLs); D-02 respected (no layout or home changes)
- `volunteer-copy.test.ts` guards 66 `volunteer.*` strings, bans U+2014, asserts fr/nl/de/uk fallback to English
- `/volunteer` page module: centred 42rem column, Display h1, intro spacing per UI-SPEC
- Dark themes set `--color-error` to `--color-red-60` in both dark token blocks
- Suite: 333 tests; typecheck, lint, build green; `out/volunteer.html` and sitemap loc verified

## Task Commits

1. **Task 1: Tracer, sitemap + copy guard** — `afd7a06` (test), `51aaab3` (feat)
2. **Task 2: Page layout and dark-theme error colour** — `ed42ad1` (feat)

## Files Created/Modified

- `src/__tests__/volunteer-copy.test.ts` — FORM-04 discovery and copy tests
- `src/app/sitemap.ts` — `/volunteer` entry priority 0.7
- `src/__tests__/profile.test.tsx` — sitemap expects 7 URLs
- `src/app/volunteer/page.module.css` — page shell styles
- `src/app/volunteer/page.tsx` — CSS module class names
- `src/styles/tokens.css` — dark `--color-error` override

## Decisions Made

None beyond plan defaults (sitemap-only entry, priority 0.7).

## Deviations from Plan

None - plan executed exactly as written.

### Deferred / human verification

- Task 2 `<human-check>` (375px/320px layout and contrast in browser) not run in executor; covered by `human_judgment: true` on coverage D3.

## Self-Check: PASSED

- `src/app/sitemap.ts`, `src/__tests__/volunteer-copy.test.ts`, `src/app/volunteer/page.module.css`, `out/volunteer.html` present
- Commits afd7a06, 51aaab3, ed42ad1 on branch `ZioHimself/volunteer-form`
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` green at plan completion