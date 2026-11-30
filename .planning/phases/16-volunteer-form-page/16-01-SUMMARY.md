---
phase: 16-volunteer-form-page
plan: 01
subsystem: ui
tags: [volunteer, react-markdown, static-export, tdd, positions-api]

requires: []
provides:
  - Static /volunteer route with build-time GET /positions and client refresh
  - VolunteerClient positions state machine (checking, list, empty, error)
  - Restricted markdown descriptions via react-markdown 10.x
  - 66 volunteer.* English locale keys (VolunteerLocale typing)
affects: [16-02, 16-03, 16-04]

actuals:
  tokens: 72000
  tasks: 3
  commits: 6

plan_head_before: 518323331b82eaec32cf113a20fe35ec1c43cb82
plan_head_after: 3d93e16ab2ed8defedc247d306b972b19f450588
commits: 6

tech-stack:
  added: [react-markdown@^10.1.0]
  patterns: [EventTimeline-style build fetch + client refresh; fetchPositions null vs [] semantics]

key-files:
  created:
    - src/lib/volunteer.ts
    - src/app/volunteer/page.tsx
    - src/components/ui/VolunteerClient.tsx
    - src/components/ui/VolunteerClient.module.css
    - src/__tests__/volunteer-page.test.tsx
    - src/__tests__/volunteer-api.test.ts
    - src/__tests__/VolunteerClient.test.tsx
  modified:
    - src/locales/types.ts
    - src/locales/en.ts
    - package.json
    - package-lock.json

key-decisions:
  - "t() without LocaleProvider so volunteer copy stays English (recorded plan deviation)"
  - "NEXT_PUBLIC_BACKEND_URL with https default; build fetch uses no cache option (A1)"

patterns-established:
  - "fetchPositions never throws: [] = nothing open, null = could not load"
  - "Description markdown: allowedElements subset, urlTransform allow-list, no rehype-raw"

requirements-completed: [POS-03, POS-04, FORM-04]

duration: 6min
completed: 2026-11-30
status: complete
---

# Phase 16 Plan 01: Volunteer positions page Summary

**Static `/volunteer` pre-renders open positions from the API, refreshes in the browser, and renders safe markdown descriptions with English-only copy.**

## TDD Gate Compliance

| Task | RED commit | GREEN commit | Notes |
|------|------------|--------------|-------|
| 1 Tracer | 8d34ca1 | add8bd3 | Page + lib + locales end-to-end |
| 2 States/refresh | 1800187 | f57e7bd | VolunteerClient state machine + CSS |
| 3 Markdown | 9856c14 | 3d93e16 | react-markdown with allow-list |

### RED evidence (Task 1)

- Target: `pre-renders the open positions` in `volunteer-page.test.tsx`
- Failure: empty page fragment / missing h1 (skeleton before GREEN)
- Semantic: intentional assertion failure on planned behavior

## Accomplishments

- `/volunteer` exports in static build with metadata (canonical, OG, Twitter summary, no image)
- `fetchPositions` + `formatDeadline` in `src/lib/volunteer.ts`
- Positions UI: cards, checking/empty/error notices, Try again, mount refresh with `cache: "no-store"`
- 66 `volunteer.*` keys in `en.ts`; `VolunteerLocale` + `Partial` on `Locale`
- 28 new tests (330 total suite)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `@testing-library/user-event` not in project**
- **Found during:** Task 2 tests
- **Fix:** Use `fireEvent` from `@testing-library/react` for Try again click
- **Files:** `src/__tests__/VolunteerClient.test.tsx`

**2. [Rule 1 - Test] Try again race with instant mock response**
- **Found during:** Task 2 GREEN verification
- **Fix:** Deferred second fetch resolution in Try again test
- **Files:** `src/__tests__/VolunteerClient.test.tsx`

None otherwise — plan executed as written (including no `LocaleProvider` deviation).

## Self-Check: PASSED

- `src/lib/volunteer.ts`, `src/app/volunteer/page.tsx`, `src/components/ui/VolunteerClient.tsx`, `out/volunteer.html` present
- Commits 8d34ca1, add8bd3, 1800187, f57e7bd, 9856c14, 3d93e16 on branch `ZioHimself/volunteer-form`
- `npm test` (330 passed), `npm run typecheck`, `npm run lint`, `npm run build` green at plan completion