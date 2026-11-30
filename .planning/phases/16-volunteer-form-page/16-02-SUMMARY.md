---
phase: 16-volunteer-form-page
plan: 02
subsystem: ui
tags: [volunteer, form, tdd, accessibility, static-export]

requires:
  - phase: 16-01
    provides: VolunteerClient positions list, volunteer lib fetch, locale keys
  - phase: 16-04
    provides: page shell, copy guard, sitemap discovery

provides:
  - VolunteerForm with full field set, client validation, error summary, honeypot
  - submitApplication POST /volunteer-applications with typed payload
  - Apply links, selected card state, #apply anchor (D-06, D-07)
  - Thank-you panel with focused heading (D-17)

affects: [16-03, 16-VERIFICATION]

actuals:
  tokens: 95000
  tasks: 3
  commits: 6

plan_head_before: ed42ad161f3c500b9e237cf1868e952164f65d31
plan_head_after: ac92e253db4dc0a17207c33fc50d9dc3dd72588a
commits: 6

tech-stack:
  added: []
  patterns:
    - "Submit counter + focus on error summary without scrollIntoView (Pattern 5)"
    - "Derived position select value in VolunteerClient (Pattern 4)"
    - "Hydration-gated submit + method post without action (T-16-05)"

key-files:
  created:
    - src/components/ui/VolunteerForm.tsx
    - src/components/ui/VolunteerForm.module.css
    - src/__tests__/VolunteerForm.test.tsx
  modified:
    - src/lib/volunteer.ts
    - src/components/ui/VolunteerClient.tsx
    - src/components/ui/VolunteerClient.module.css
    - src/__tests__/volunteer-api.test.ts
    - src/__tests__/VolunteerClient.test.tsx

key-decisions:
  - "Inline field error clearing uses live input values, not async validate() (Rule 1)"
  - "Help note test regex aligned to locale copy (Anything else you'd like)"

patterns-established:
  - "ApplicationPayload built with LANGUAGES/HELP_AREAS filter order for uniqueItems"
  - "Apply click prevents default only when selectRef is mounted (Pitfall 5)"

requirements-completed: [FORM-01, FORM-02, FORM-03]

coverage:
  - id: D1
    description: "POST volunteer-applications with schema payload and 201 thank-you panel"
    requirement: FORM-01
    verification:
      - kind: unit
        ref: "src/__tests__/VolunteerForm.test.tsx#thank-you panel"
        status: pass
      - kind: unit
        ref: "src/__tests__/volunteer-api.test.ts#submitApplication"
        status: pass
    human_judgment: false
  - id: D2
    description: "Client validation, consent, error summary (D-16, D-18)"
    requirement: FORM-02
    verification:
      - kind: unit
        ref: "src/__tests__/VolunteerForm.test.tsx#client validation"
        status: pass
    human_judgment: false
  - id: D3
    description: "Apply from card and position sync (D-06, D-07)"
    requirement: FORM-01
    verification:
      - kind: unit
        ref: "src/__tests__/VolunteerClient.test.tsx#choosing a position"
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-11-30
status: complete
---

# Phase 16 Plan 02: Volunteer application form Summary

**Visitors apply under the position cards: the form POSTs the backend payload, client checks block bad submits, and a 201 shows a focused thank-you panel; Apply on a card preselects that role.**

## TDD Gate Compliance

| Task | RED commit | GREEN commit | Notes |
|------|------------|--------------|-------|
| 1 Tracer | b2057e0 | 438a0a9 | E2E submit + submitApplication |
| 2 Fields/checks | f152b7a | 05df241 | 12 VolunteerForm tests |
| 3 Apply/D-06/D-07 | 47120f7 | ac92e25 | 5 choosing-position tests |

### RED evidence (Task 1)

- Target: `sends the application and shows the thank-you panel`
- Failure: Unable to find label Position (no form before GREEN)
- Semantic: intentional assertion on missing VolunteerForm

## Accomplishments

- `submitApplication` with 15s timeout; 201/network/unavailable handling
- `VolunteerForm` full UI-SPEC fields, validation summary, aria-invalid/describedby, noscript + disabled submit pre-hydration
- `#apply` section in list state; success panel replaces form (D-17)
- Apply links on cards with amber selected bar; refresh drops stale position title

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test help-note label regex**
- **Found during:** Task 2 GREEN
- **Issue:** Plan regex `Anything else we should know` did not match locale string
- **Fix:** Updated test to `Anything else you'd like`
- **Files modified:** `src/__tests__/VolunteerForm.test.tsx`
- **Commit:** 05df241

**2. [Rule 1 - Bug] Field error clearance on change**
- **Found during:** Task 2 GREEN
- **Issue:** `revalidateField` used stale React state during onChange
- **Fix:** `clearFieldError` with synchronous value checks per field
- **Files modified:** `src/components/ui/VolunteerForm.tsx`
- **Commit:** 05df241

None otherwise — plan executed as written.

## Self-Check

- FOUND: src/components/ui/VolunteerForm.tsx
- FOUND: src/components/ui/VolunteerForm.module.css
- FOUND: src/lib/volunteer.ts submitApplication
- FOUND: commits b2057e0, 438a0a9, f152b7a, 05df241, 47120f7, ac92e25
- FOUND: 353 unit tests passing (`npm test`)

## Self-Check: PASSED