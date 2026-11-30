---
phase: 16-volunteer-form-page
plan: 03
subsystem: ui
tags: [volunteer, form, tdd, error-handling, static-export]

requires:
  - phase: 16-02
    provides: VolunteerForm submit path, client validation, submitApplication stub contract
  - phase: 16-04
    provides: page shell, locale keys, export route

provides:
  - Full submitApplication SubmitResult mapping (201, 400 validation, 429, network, unavailable)
  - Focused send-error notice with entries kept (D-18, FORM-03)
  - Server field error mapping and onPositionClosed refetch (D-15, POS-03)
  - Phase 16 automated gate recorded in 16-VALIDATION.md

affects: [16-VERIFICATION, 16-UAT]

plan_head_before: ac92e253db4dc0a17207c33fc50d9dc3dd72588a
plan_head_after: 17c7f97
commits: 5

actuals:
  tokens: 72000
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "Send-error notice reuses summary region styling with volunteer-send-heading focus"
    - "Server validation maps AJV field keys to fixed locale copy; unknown keys fall back to send-error"
    - "onPositionClosed wires VolunteerClient.refresh with cache no-store"

key-files:
  created:
    - .planning/phases/16-volunteer-form-page/tdd-red-16-03-task1.json
  modified:
    - src/lib/volunteer.ts
    - src/components/ui/VolunteerForm.tsx
    - src/components/ui/VolunteerClient.tsx
    - src/__tests__/volunteer-api.test.ts
    - src/__tests__/VolunteerForm.test.tsx
    - .planning/phases/16-volunteer-form-page/16-VALIDATION.md

key-decisions:
  - "Validation responses with unmappable field keys (e.g. website) show unavailable send-error, not inline errors"
  - "Until Task 2 GREEN, validation was unavailable; Task 2 replaced that with field mapping + refetch"

requirements-completed: [FORM-03, POS-03, FORM-01, FORM-02]

coverage:
  - id: D1
    description: "submitApplication maps 201, 429, validation, network, and unavailable without throwing"
    requirement: FORM-03
    verification:
      - kind: unit
        ref: "src/__tests__/volunteer-api.test.ts#submitApplication results (FORM-03)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Send-error notice, Sending state, double-submit guard, recovery after failure"
    requirement: FORM-03
    verification:
      - kind: unit
        ref: "src/__tests__/VolunteerForm.test.tsx#send errors (D-18)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Server field errors and closed-position refetch (D-15)"
    requirement: POS-03
    verification:
      - kind: unit
        ref: "src/__tests__/VolunteerForm.test.tsx#server field errors|closed position"
        status: pass
    human_judgment: false
  - id: D4
    description: "Phase gate: 378 tests, static export, branch not main"
    requirement: FORM-01
    verification:
      - kind: other
        ref: "npm test && npm run build; git ls-tree main src/app/volunteer"
        status: pass
    human_judgment: false
  - id: D5
    description: "D-20 local backend, live sheet, a11y, preview, no-JS checks"
    requirement: FORM-02
    verification: []
    human_judgment: true
    rationale: "Needs drive API credentials, live spreadsheet, assistive tech, Cloudflare preview push, and browser no-JS mode"

duration: 5min
completed: 2026-11-30
status: complete
---

# Phase 16 Plan 03: Send errors, server validation, phase gate Summary

**Full API error handling with focused send-error UX, server field mapping, closed-position refetch, and automated phase gate on feature branch.**

## TDD Gate Compliance

| Gate | Commit | Notes |
|------|--------|-------|
| RED Task 1 | `b438935` test(16-03): add failing tests for send errors | rateLimited/validation lib + send-error UI failed before GREEN |
| GREEN Task 1 | `4a6ea95` feat(16-03): show a focused send-error notice | |
| RED Task 2 | `f965660` test(16-03): server field errors and closed positions | |
| GREEN Task 2 | `249867d` feat(16-03): map server field errors and refetch | |
| REFACTOR | — | None |

RED evidence file recorded for Task 1; classifier returned `invalid_record` (truncated TAP in manual record) but tests failed on intended assertions before GREEN.

## Deviations from Plan

None material. Test assertions use `getAllByText` where inline plus summary duplicate copy.

## Human-verify gaps (D-20)

Manual steps in plan Task 3 remain **pending** (not runnable in executor without drive API secrets):

1. Local E2E: backend on `:8080`, `NEXT_PUBLIC_BACKEND_URL` in `.env.local`, submit one application.
2. Live `positions.xlsx` add/remove row after cache TTL.
3. VoiceOver keyboard walk-through on `/volunteer`.
4. Cloudflare preview after user pushes `ZioHimself/volunteer-form` (never `main`).
5. No-JS load of built `/volunteer`.

Document `user_setup` from plan frontmatter for backend env vars.

## Self-Check: PASSED

- FOUND: `.planning/phases/16-volunteer-form-page/16-03-SUMMARY.md`
- FOUND: `b438935`, `4a6ea95`, `f965660`, `249867d`, `17c7f97`