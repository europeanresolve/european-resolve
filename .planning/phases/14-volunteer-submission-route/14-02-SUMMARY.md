---
phase: 14-volunteer-submission-route
plan: 02
subsystem: api
tags: [fastify, ajv, vitest, validation, volunteer-forms]

requires:
  - phase: 14-volunteer-submission-route
    plan: 01
    provides: POST /volunteer-applications route, buildApp, volunteer.test helpers
provides:
  - JSON-only parsing with 8KB bodyLimit and D-11 error codes
  - volunteerBody D-12 schema with strict ajv (no coercion, no strip)
  - Field-level validation_failed responses with ajv keywords
affects: [14-03, 16-volunteer-form-page]

actuals:
  tokens: 52000
  tasks: 2
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Fastify setErrorHandler maps CTP and ajv validation to D-11 bodies"
    - "Honeypot website stripped before store"

key-files:
  created: []
  modified:
    - backend/src/app.ts
    - backend/src/volunteer.ts
    - backend/src/volunteer.test.ts

key-decisions:
  - "cityCountry and availability required per D-12 (A1)"
  - "helpAreas may be empty array (A2)"
  - "Required text fields reject whitespace-only via pattern \\S (A3)"
  - "fields values are raw ajv keywords for Phase 16 localization (A7)"

patterns-established:
  - "volunteerBody as single backend schema source (D-14)"

requirements-completed: [BACK-01]

coverage:
  - id: D1
    description: Non-JSON, oversized, and malformed bodies rejected with stable D-11 codes; store never called
    requirement: BACK-01
    verification:
      - kind: integration
        ref: backend/src/volunteer.test.ts#payload size, content type and JSON
        status: pass
    human_judgment: false
  - id: D2
    description: D-12 schema enforced with validation_failed and per-field ajv keywords
    requirement: BACK-01
    verification:
      - kind: integration
        ref: backend/src/volunteer.test.ts#schema (D-12)
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-11-30
status: complete
commits: 4
plan_head_before: 2a6676bd307ad6788ea4ff1448f465bebcae871f
plan_head_after: 5f45a63
---

# Phase 14 Plan 02: Volunteer submission validation Summary

**Public POST accepts only JSON up to 8KB, maps Fastify parse errors to D-11 codes, and validates bodies against D-12 with no coercion before storage.**

## Performance

- **Duration:** 18min
- **Tasks:** 2
- **Commits:** 4 (measured 2a6676bd..5f45a63)

## TDD Record

### Task 1: JSON, size, parse errors

- **RED:** text/plain returned 201; 8193-byte body passed default limit; Fastify default 400 bodies exposed `message`/`statusCode`. Committed `test(14-02): add failing tests for content type, size and JSON parsing` (2d4c027).
- **GREEN:** `bodyLimit: 8192`, removed `text/plain` parser, CTP error handler. Committed `feat(14-02): accept only JSON up to 8 KB with stable error codes` (1872c44).

### Task 2: D-12 schema

- **RED:** Route accepted invalid payloads and passed `website` to the store. Committed `test(14-02): add failing tests for the volunteer schema` (fd5cdf5).
- **GREEN:** `volunteerBody`, strict ajv options, validation branch in error handler, honeypot stripped. Committed `feat(14-02): validate volunteer submissions against the D-12 schema` (5f45a63).

### REFACTOR

None required; implementation matches plan scope.

## Accomplishments

- Content types other than JSON answer 415 `unsupported_media_type`
- Bodies over 8192 bytes answer 413 `payload_too_large` before parse
- Malformed/empty/`__proto__` JSON answer 400 `invalid_json`
- Every D-12 rule failure answers 400 `validation_failed` with first-field ajv keyword
- Unknown keys rejected without echoing attacker-chosen property in `fields`
- Maximum-length payloads and empty optional fields accepted
- `website` honeypot never reaches the store

## Flagged assumptions (Phase 16)

- **A1:** `cityCountry` and `availability` are required.
- **A2:** `helpAreas` is required but may be `[]`.
- **A3:** Whitespace-only required text rejected via `pattern: "\\S"`.
- **A7:** `fields` values are ajv keywords for localization mapping.

## Deviations from Plan

None — plan executed as written.

## Self-Check

- FOUND: backend/src/volunteer.ts
- FOUND: backend/src/app.ts
- FOUND: backend/src/volunteer.test.ts
- FOUND: commit 2d4c027
- FOUND: commit 1872c44
- FOUND: commit fd5cdf5
- FOUND: commit 5f45a63

## Self-Check: PASSED