---
phase: 15-open-positions-api
plan: 02
subsystem: api
tags: [fastify, volunteer, positions, cors, tdd, pos-02]

requires:
  - phase: 15-open-positions-api
    plan: 01
    provides: GET /positions, readPositions, allowedOrigins Set, parsePositions
provides:
  - POST position validated against current sheet titles (exact trim, enum 400)
  - 503 positions_unavailable when sheet unreadable on submit
  - Shared originGuard Set for POST/OPTIONS and GET CORS (D-20)
  - POSITIONS_SHEET_PATH startup guard and .env.example docs
affects:
  - phase-16-volunteer-form-page

actuals:
  tokens: 32000
  tasks: 3
  commits: 6
plan_head_before: ca316b6309a128c2f189ce6fbbc7dfa7145f6226
plan_head_after: edc12f5e685f6981532be84805425106ce0fbdf1

tech-stack:
  added: []
  patterns:
    - "Position check in handler after hooks; honeypot and schema never read sheet"
    - "originGuard factory echoes exact matched Origin from shared Set"

key-files:
  created: []
  modified:
    - backend/src/volunteer.ts
    - backend/src/volunteer.test.ts
    - backend/src/app.ts
    - backend/src/server.ts
    - backend/.env.example

key-decisions:
  - "Exact trimmed Set.has only; no case fold or partial match (D-10)"
  - "Stored position is trimmed submitted title when listed (D-11)"

patterns-established:
  - "readPositions invoked once per successful POST after all guards (D-16)"

requirements-completed: [POS-02, POS-01]

coverage:
  - id: D1
    description: Listed position stored; unlisted returns 400 fields.position enum without echo
    requirement: POS-02
    verification:
      - kind: unit
        ref: backend/src/volunteer.test.ts#open position check (POS-02)
        status: pass
    human_judgment: false
  - id: D2
    description: Sheet failure on submit returns 503 and never calls store
    requirement: POS-02
    verification:
      - kind: unit
        ref: backend/src/volunteer.test.ts#position check edges (POS-02)
        status: pass
    human_judgment: false
  - id: D3
    description: POST and GET share allowedOrigins Set including preview extras (D-20)
    requirement: POS-02
    verification:
      - kind: unit
        ref: backend/src/volunteer.test.ts#allowed origins (D-20)
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-11-30
status: complete
---

# Phase 15 Plan 02: Open Position Check Summary

**Volunteer submissions are accepted only when `position` exactly matches a title from the live sheet, with trim and 503 on read failure, and POST CORS shares the same allowed-origin Set as GET /positions.**

## Performance

- **Duration:** 4min
- **Started:** 2026-11-30T14:56:00Z
- **Completed:** 2026-11-30T14:57:56Z
- **Tasks:** 3
- **Files modified:** 5

## TDD Gate Compliance

| Task | RED commit | GREEN commit |
|------|------------|--------------|
| 1 Open position check | `977149b` test(15-02): add failing tests for the open position check | `ad5f681` feat(15-02): accept only currently listed positions |
| 2 Trim and 503 | `95e4929` test(15-02): add failing tests for position trimming and sheet failure on submit | `3f895a7` feat(15-02): trim the submitted position and answer 503 when the sheet is unreadable |
| 3 Shared origins | `b9ca898` test(15-02): add failing tests for extra allowed origins on the submission route | `edc12f5` feat(15-02): share the allowed origin list between the POST guard and GET CORS |

**RED evidence (task 1):** `npm --prefix backend test -- src/volunteer.test.ts` — 3 failed (e2e expected 2 fetches; POS-02 readPositions uncalled / unlisted accepted).

## Accomplishments

- Handler reads sheet via `parsePositions`, rejects unlisted titles with 400 `fields.position: enum`, maps read failures to 503 `positions_unavailable`.
- Trimmed exact title stored on success; regression guards for honeypot, origin, rate limit, and schema before sheet read.
- `originGuard(allowed)` on POST/OPTIONS; `registerVolunteer` receives shared Set from `buildApp`; server requires `POSITIONS_SHEET_PATH`.

## Task Commits

1. **Task 1** — `977149b` (test), `ad5f681` (feat)
2. **Task 2** — `95e4929` (test), `3f895a7` (feat)
3. **Task 3** — `b9ca898` (test), `edc12f5` (feat)

## Files Created/Modified

- `backend/src/volunteer.ts` — Position membership, trim, 503, origin guard factory
- `backend/src/volunteer.test.ts` — POS-02, edges, D-20 (90 tests in file)
- `backend/src/app.ts` — Wire readPositions and allowed into registerVolunteer
- `backend/src/server.ts` — Startup guard for positions path
- `backend/.env.example` — POSITIONS_SHEET_PATH, EXTRA_ALLOWED_ORIGINS, :read grant note

## Decisions Made

- Empty `position` schema assertion uses `minLength` keyword (ajv), aligned with existing D-12 tests.

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check

- `backend/src/volunteer.ts` — FOUND
- `backend/src/volunteer.test.ts` — FOUND
- `977149b` — FOUND
- `ad5f681` — FOUND
- `95e4929` — FOUND
- `3f895a7` — FOUND
- `b9ca898` — FOUND
- `edc12f5` — FOUND

## Self-Check: PASSED
