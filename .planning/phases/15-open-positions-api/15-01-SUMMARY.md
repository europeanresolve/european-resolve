---
phase: 15-open-positions-api
plan: 01
subsystem: api
tags: [fastify, drive-api, positions, cors, tdd]

requires:
  - phase: 14-volunteer-submission
    provides: buildApp inject pattern, storage createRecord, volunteer tests
provides:
  - GET /positions with drive API readSheet and parsePositions
  - config.storage.positionsPath and config.http.allowedOrigins
  - Shared allowed-origin Set wired for 15-02 POST guard
affects:
  - phase-16-volunteer-form-page
  - phase-15-plan-02

actuals:
  tokens: 5853
  tasks: 3
  commits: 6
plan_head_before: 1176f4ec0f9c4436bebd69fd9ed8aaad6272a4c5
plan_head_after: 4046c30dba40bdff6aa9da766fda5a2e41a69882

tech-stack:
  added: []
  patterns:
    - "Read-only CORS on GET without 403; Vary Origin on every response"
    - "503 positions_unavailable with no-store on any sheet read/parse failure"

key-files:
  created:
    - backend/src/positions.ts
    - backend/src/positions.test.ts
  modified:
    - backend/src/services/storage.ts
    - backend/src/app.ts
    - backend/src/config.ts

key-decisions:
  - "GET /positions never returns 403; only echoes ACAO for exact allowed origins"
  - "Parse warnings use row number and reason only, never cell text"

patterns-established:
  - "readSheet mirrors createRecord timeout and Bearer auth against STORAGE_API_URL + path"
  - "buildApp accepts readPositions and allowedOrigins for test injection"

requirements-completed: [POS-01]

coverage:
  - id: D1
    description: GET /positions returns listed positions from the drive sheet API on every request
    requirement: POS-01
    verification:
      - kind: unit
        ref: backend/src/positions.test.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Unreadable sheet yields 503 positions_unavailable; valid empty sheet yields 200 and max-age=60
    requirement: POS-01
    verification:
      - kind: unit
        ref: backend/src/positions.test.ts#GET /positions HTTP surface
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-11-30
status: complete
---

# Phase 15 Plan 01: Open Positions API Summary

**`GET /positions` reads `positions.xlsx` via the drive sheet route on each request, skips invalid rows with minimal warnings, and serves cacheable 200s or non-cacheable 503 `positions_unavailable` with read-only CORS for allowed origins.**

## Performance

- **Duration:** 12min
- **Started:** 2026-11-30T14:52:00Z
- **Completed:** 2026-11-30T15:54:00Z
- **Tasks:** 3
- **Files modified:** 5

## TDD Gate Compliance

| Task | RED commit | GREEN commit |
|------|------------|--------------|
| 1 Tracer GET /positions | `1451029` test(15-01): add failing end-to-end test for GET /positions | `eab3bf2` feat(15-01): serve open positions from the drive API sheet |
| 2 Parsing D-04–D-08 | `62889f6` test(15-01): add failing tests for positions sheet parsing rules | `6137a80` feat(15-01): validate positions sheet headers and rows |
| 3 Failures, cache, CORS | `3d9a366` test(15-01): add failing tests for GET /positions failures, caching and CORS | `4046c30` feat(15-01): answer 503 on unreadable sheet and serve CORS for allowed origins |

**RED evidence (task 1):** `npm --prefix backend test -- src/positions.test.ts` returned 404 on GET /positions before the route existed (2 failed).

## Accomplishments

- Added `readSheet` and wired default `readPositions` through `buildApp` to `GET /positions`.
- Implemented `parsePositions` with header normalisation, row skipping, deadline rules, and duplicate-title handling.
- HTTP surface: 503 on failures, `Cache-Control: public, max-age=60` on success, `Vary: Origin` and selective ACAO from `config.http.allowedOrigins`.

## Task Commits

1. **Task 1: Tracer GET /positions** — `1451029` (test), `eab3bf2` (feat)
2. **Task 2: Sheet parsing** — `62889f6` (test), `6137a80` (feat)
3. **Task 3: Failures, caching, CORS** — `3d9a366` (test), `4046c30` (feat)

## Files Created/Modified

- `backend/src/positions.ts` — Route, parsing, CORS hook, error mapping
- `backend/src/positions.test.ts` — E2E, parse unit, HTTP surface tests (43 cases in file)
- `backend/src/services/storage.ts` — `readSheet`
- `backend/src/app.ts` — `readPositions`, `allowedOrigins`, `registerPositions`
- `backend/src/config.ts` — `POSITIONS_SHEET_PATH`, `EXTRA_ALLOWED_ORIGINS`

## Decisions Made

- Followed plan D-17: no POST `originGuard` reuse on GET; allowed-origin `Set` shared for 15-02.
- No new npm dependencies (backend lockfile unchanged vs `4e1d72e`).

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check

- `backend/src/positions.ts` — FOUND
- `backend/src/positions.test.ts` — FOUND
- `1451029` — FOUND
- `eab3bf2` — FOUND
- `62889f6` — FOUND
- `6137a80` — FOUND
- `3d9a366` — FOUND
- `4046c30` — FOUND

## Self-Check: PASSED