---
phase: 14-volunteer-submission-route
plan: 01
subsystem: api
tags: [fastify, vitest, drive-api, volunteer-forms]

requires:
  - phase: 13-backend-service
    provides: Fastify backend package, buildApp, CI image
provides:
  - POST /volunteer-applications route with drive API proxy
  - createRecord storage client with Bearer auth and 5s timeout
  - 503 storage_unavailable error contract
  - Server fail-fast on missing STORAGE_API_* env
affects: [14-02, 14-03, 15-open-positions, 16-volunteer-form-page]

actuals:
  tokens: 48000
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "StoreVolunteer injectable seam on buildApp"
    - "createRecord receives storage config, no process.env in service"

key-files:
  created:
    - backend/src/services/storage.ts
    - backend/src/services/storage.test.ts
    - backend/src/volunteer.ts
    - backend/src/volunteer.test.ts
  modified:
    - backend/src/app.ts
    - backend/src/config.ts
    - backend/src/server.ts
    - backend/.env.example

key-decisions:
  - "Storage env guard lives in server.ts so DMARC scripts can import config without storage vars"
  - "Success response strips drive record to { id } only"

patterns-established:
  - "volunteer.test.ts helpers ORIGIN, valid, setup, post for plans 14-02/14-03"

requirements-completed: [BACK-01, BACK-02]

coverage:
  - id: D1
    description: Valid volunteer POST stored via drive API; client receives only id
    requirement: BACK-02
    verification:
      - kind: integration
        ref: backend/src/volunteer.test.ts#stores a valid submission through the drive API and returns only the id
        status: pass
    human_judgment: false
  - id: D2
    description: Storage failures map to 503 without leaking key or submission data
    requirement: BACK-01
    verification:
      - kind: unit
        ref: backend/src/services/storage.test.ts
        status: pass
      - kind: integration
        ref: backend/src/volunteer.test.ts#returns 503 storage_unavailable when storage fails and does not retry
        status: pass
    human_judgment: false
  - id: D3
    description: Server refuses start without STORAGE_API_URL and STORAGE_API_KEY
    requirement: BACK-01
    verification:
      - kind: other
        ref: "node spawn server.ts with empty storage env (plan verify)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-11-30
status: complete
commits: 5
plan_head_before: d3edf0d71af5be8f4cabe6190932f8a660def201
plan_head_after: 22cca59df5625a215b13a73885260604b3c8e88e
---

# Phase 14 Plan 01: Volunteer submission route Summary

**POST /volunteer-applications proxies to the drive API via createRecord; failures become 503 storage_unavailable; server requires storage env at boot.**

## Performance

- **Duration:** 12min
- **Started:** 2026-11-30T12:57:42Z
- **Completed:** 2026-11-30T13:00:00Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments

- Tracer slice: inject and fetch-backed paths return 201 `{ id }` only
- `createRecord` with Bearer auth, 5s abort, status-safe errors
- Route maps store failures to `{ error: "storage_unavailable" }` with structured log, no PII
- `server.ts` fail-fast when storage env is missing; `.env.example` updated

## Task Commits

1. **Task 1 RED** - `826e1e7` (test)
2. **Task 1 GREEN** - `441dd82` (feat)
3. **Task 2 RED** - `74adb55` (test)
4. **Task 2 GREEN** - `5067548` (feat)
5. **Task 3** - `22cca59` (feat)

## TDD Gate Compliance

| Gate | Task 1 | Task 2 |
|------|--------|--------|
| RED  | `826e1e7` | `74adb55` |
| GREEN | `441dd82` | `5067548` |

RED evidence: Task 1 target 404→201 (TAP); Task 2 target 500→503 on `storage_unavailable` test (full storage suite documented in commit message).

## Files Created/Modified

- `backend/src/volunteer.ts` - Route and `StoreVolunteer` type
- `backend/src/services/storage.ts` - Drive API create client
- `backend/src/app.ts` - Default store wiring
- `backend/src/config.ts` - `config.storage`
- `backend/src/server.ts` - Storage env guard
- `backend/src/volunteer.test.ts` - Tracer + 503 tests + shared helpers
- `backend/src/services/storage.test.ts` - createRecord contract tests
- `backend/.env.example` - STORAGE_API_* documentation

## Decisions Made

- Storage startup guard in `server.ts` (not `config.ts`) so email/DMARC tooling keeps importing config without storage credentials

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

Drive API collection `volunteer-applications` and `STORAGE_API_*` values per plan `user_setup` block (external to this repo).

## Next Phase Readiness

- Plans 14-02/14-03 can add validation, origin guard, honeypot, and rate limiting on the wired route
- Shared test helpers exported from `volunteer.test.ts` for reuse

## Self-Check: PASSED

- All listed artifacts found on disk
- Commits `826e1e7` … `22cca59` are ancestors of HEAD
- `npm --prefix backend test` passes (31 tests)

---
*Phase: 14-volunteer-submission-route*
*Completed: 2026-11-30*