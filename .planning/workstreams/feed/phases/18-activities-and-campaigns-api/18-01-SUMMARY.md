---
phase: 18-activities-and-campaigns-api
plan: 01
subsystem: api
tags: [cors, fastify, origin-check, cloudflare-pages, tdd]

requires: []
provides:
  - "makeOriginCheck(exact, previewSuffix): one origin predicate for GET CORS and the volunteer POST/OPTIONS guard"
  - "OriginCheck type and applyAllowedOriginCors taking a predicate"
  - "config.http.previewOriginSuffix from PREVIEW_ORIGIN_SUFFIX (trimmed, lower-cased)"
  - "buildApp({ previewOriginSuffix }) option"
affects: [18-02, 18-03, 18-04, 18-05, 19-our-work-feed]

tech-stack:
  added: []
  patterns:
    - "Origin allow-list as a predicate built once in buildApp and passed to every route registrar"

key-files:
  created:
    - backend/src/allowedOriginCors.test.ts
  modified:
    - backend/src/allowedOriginCors.ts
    - backend/src/config.ts
    - backend/src/app.ts
    - backend/src/positions.ts
    - backend/src/volunteer.ts
    - backend/src/volunteer.test.ts

key-decisions:
  - "Preview match is https:// + one DNS label (^[a-z0-9-]{1,63}$) + . + suffix; upper-case hosts are refused (browsers send lower-case)"
  - "Broad-suffix guard (>= 3 labels) lives in makeOriginCheck so buildApp and tests share one rule; no server.ts guard since empty means off"
  - "D-12: the same predicate guards the volunteer POST, so preview deploys can submit real applications (rate limit still applies)"

patterns-established:
  - "Routes take isAllowedOrigin: OriginCheck, never a Set"

requirements-completed: [SRC-10]

duration: 10min
completed: 2026-12-14
status: complete
actuals:
  tokens: 9000
  tasks: 2
  commits: 4
plan_head_before: 87da7fb5d5775786008476b31e736e477b9fb7d0
plan_head_after: c35a238718551a3fa82b6a779822d0fecc87bef7
commits: 4
---

# Phase 18 Plan 01: Preview-aware origin check Summary

**One shared origin predicate (exact list plus `https://<label>.<PREVIEW_ORIGIN_SUFFIX>`) now serves GET /positions CORS and the volunteer POST/OPTIONS guard, and a too-broad suffix stops `buildApp`.**

## Accomplishments
- Task 1 (tracer): a preview origin gets ACAO on GET /positions and a 201 on the volunteer POST; a lookalike gets neither.
- Task 2: env value normalised, broad suffix (`pages.dev`, `dev`, slash, colon, upper-case, empty label) throws naming PREVIEW_ORIGIN_SUFFIX, 16-origin allow/deny table, empty suffix means off, concurrent GETs keep origins apart, 503 carries Vary and preview ACAO, volunteer preflight/lookalike cases.
- Backend suite 166 baseline to 199 tests passing; typecheck clean. No dependency added.

## Task Commits
1. Task 1 RED: `fc70e61` test(18-01) failing end-to-end preview CORS test
2. Task 1 GREEN: `de03db7` feat(18-01) shared preview-aware origin check
3. Task 2 RED: `9b34d55` test(18-01) failing normalisation and refusal tests
4. Task 2 GREEN: `c35a238` feat(18-01) refuse a broad preview suffix

## TDD Gate Compliance
Two RED (`test(18-01)`) commits, each followed by a GREEN (`feat(18-01)`) commit. RED evidence: Task 1, preview GET had no ACAO and POST answered 403; Task 2, env-normalisation and 7 broad-suffix tests failed while the characterization tests passed. No refactor commit needed.

## Deviations from Plan
None - plan executed exactly as written.

## Known Stubs
None.

## Issues Encountered
None. `PREVIEW_ORIGIN_SUFFIX` is documented in `backend/.env.example` by plan 18-02, as planned.

## Self-Check: PASSED
