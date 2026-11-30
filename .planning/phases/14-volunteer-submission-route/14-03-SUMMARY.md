---
phase: 14-volunteer-submission-route
plan: 03
subsystem: api
tags: [fastify, cors, rate-limit, honeypot, cloudflare, vitest]

requires:
  - phase: 14-volunteer-submission-route
    plan: 02
    provides: POST validation, error handler, volunteerBody schema
provides:
  - BACK-03 origin guard and OPTIONS preflight for european-resolve.org only
  - BACK-04 honeypot fake 201 and 10 POST/hour/IP rate limit
  - TRUST_PROXY client IP via Fastify trustProxy string
affects: [16-volunteer-form-page, 17-privacy]

actuals:
  tokens: 52000
  tasks: 3
  commits: 6

tech-stack:
  added: []
  patterns:
    - "Hand-rolled originGuard and rateLimiter hooks on volunteer route"
    - "trustProxy IP/CIDR string from TRUST_PROXY env"

key-files:
  created: []
  modified:
    - backend/src/volunteer.ts
    - backend/src/volunteer.test.ts
    - backend/src/app.ts
    - backend/src/config.ts
    - backend/src/server.ts
    - backend/.env.example

key-decisions:
  - "Exact Origin https://european-resolve.org only (D-02)"
  - "Client IP from X-Forwarded-For through trustProxy only, not CF-Connecting-IP (D-03 amendment)"
  - "Honeypot preValidation before schema so bots get fake 201"
  - "Per buildApp rateLimiter instance, not module-level"

patterns-established:
  - "onRequest originGuard + limit; OPTIONS without limiter"

requirements-completed: [BACK-03, BACK-04]

coverage:
  - id: D1
    description: Only allowed origin receives CORS headers; others and missing Origin get 403 before store
    requirement: BACK-03
    verification:
      - kind: integration
        ref: backend/src/volunteer.test.ts#CORS (BACK-03)
        status: pass
    human_judgment: false
  - id: D2
    description: Honeypot and per-IP hourly cap enforced before persistence
    requirement: BACK-04
    verification:
      - kind: integration
        ref: backend/src/volunteer.test.ts#abuse handling (BACK-04)
        status: pass
    human_judgment: false
  - id: D3
    description: Rate limit keys on real client IP when TRUST_PROXY lists Cloudflare and local hop
    requirement: BACK-04
    verification:
      - kind: integration
        ref: backend/src/volunteer.test.ts#client IP (D-03)
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-11-30
status: complete
commits: 6
plan_head_before: cf137bb59b0b8155d67ba2b6ad11f9eeaca4eb5a
plan_head_after: d60cab6d75e73ad4ab139dfb145415cbec26ce4e
---

# Phase 14 Plan 03: Origin and abuse controls Summary

**Volunteer POST accepts only https://european-resolve.org, fakes success on honeypot hits, limits to 10 POSTs per hour per client IP, and reads that IP through TRUST_PROXY behind Cloudflare.**

## Performance

- **Duration:** 25min
- **Tasks:** 3
- **Commits:** 6 (measured cf137bb5..d60cab6)

## TDD Record

### Task 1: Origin guard and preflight

- **RED:** Other origins still 201, no ACAO, OPTIONS 404 (14 failures). Committed `test(14-03): add failing tests for the origin guard and preflight` (12094b9).
- **GREEN:** `originGuard`, OPTIONS route. Committed `feat(14-03): allow cross-origin requests only from european-resolve.org` (218b8a1).

### Task 2: Honeypot and rate limit

- **RED:** Filled website validation_failed, 11th POST 201, rateLimiter missing (7 failures). Committed `test(14-03): add failing tests for honeypot and rate limit` (88b715e).
- **GREEN:** `preValidation` honeypot, exported `rateLimiter(10, 3600000)`. Committed `feat(14-03): add honeypot and per-IP rate limit` (ae8346d).

### Task 3: TRUST_PROXY

- **RED:** XFF client not used for limit key (3 failures; ignore cases already passed). Committed `test(14-03): add failing tests for trusted proxy client IP` (8a995a7).
- **GREEN:** `buildApp({ trustProxy })`, `config.http.trustProxy`, server wire-up, `.env.example`. Committed `feat(14-03): read the client IP through TRUST_PROXY` (d60cab6).

### REFACTOR

None required.

## TDD Gate Compliance

RED and GREEN commits present for all three tasks in order.

## Accomplishments

- Exact-origin CORS on POST and OPTIONS, including error responses, without credentials
- Disallowed, missing, and lookalike origins return 403 `origin_not_allowed` without calling the store
- OPTIONS preflight 204 with POST, content-type, max-age 600
- Filled `website` returns fake UUID 201 before validation
- 10 POST/hour/IP with Retry-After, OPTIONS exempt, concurrent burst capped at 10 stores
- Map eviction at 10 000 IPs
- Fastify `trustProxy` from `TRUST_PROXY` env with Cloudflare CIDR documentation

## Deviations from Plan

None - plan executed as written.

## Self-Check

- FOUND: backend/src/volunteer.ts
- FOUND: backend/src/volunteer.test.ts
- FOUND: backend/src/app.ts
- FOUND: backend/src/config.ts
- FOUND: backend/src/server.ts
- FOUND: backend/.env.example
- FOUND: 12094b9
- FOUND: 218b8a1
- FOUND: 88b715e
- FOUND: ae8346d
- FOUND: 8a995a7
- FOUND: d60cab6

## Self-Check: PASSED
