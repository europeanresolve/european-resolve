---
phase: 13-backend-service-docker-image-and-ci-split
plan: 01
subsystem: infra
tags: [fastify, docker, node26, health-endpoint, tdd]
status: complete

requires:
  - phase: 12
    provides: backend/ email-ops package (send-deployment-update, process-dmarc-reports scripts)
provides:
  - buildApp() Fastify factory with GET /health
  - server.ts process entry (0.0.0.0:3000, clean SIGTERM/SIGINT exit 0)
  - single-stage node:26-slim backend image, default CMD runs the server, scripts run via command override
  - backend/.dockerignore keeping .env*, output, node_modules out of the build context
affects: [13-02 backend.yml CI split, 13-03, later volunteer form routes]

actuals:
  tokens: 8200
  tasks: 3
  commits: 5
plan_head_before: e9daf27d827d9021ddb64ac5f36401dc069554a4
plan_head_after: 5365d4b6b15f16b14170cc8117bf4a3f0ec57a22
commits: 5

tech-stack:
  added: [fastify 5.12.8]
  patterns: [buildApp factory + app.inject tests (no port), exec-form CMD so node is PID 1]

key-files:
  created:
    - backend/src/app.ts
    - backend/src/app.test.ts
    - backend/src/server.ts
    - backend/Dockerfile
    - backend/.dockerignore
  modified:
    - backend/package.json
    - backend/package-lock.json
    - backend/docs/dmarc-reports.md

key-decisions:
  - "fastify pinned at 5.12.8 after human approval at the blocking-human package checkpoint"
  - "tsx moved to dependencies so npm ci --omit=dev keeps the node --import tsx contract; no tsc build or multi-stage image"
  - "PORT and HOST read inline in server.ts, not added to the frozen config object"

requirements-completed: [BE-01, BE-02, BE-03]

duration: 25min
completed: 2026-11-29
---

# Phase 13 Plan 01: Fastify service and Docker image Summary

Fastify `GET /health` behind a `buildApp()` factory, served by a single-stage `node:26-slim` image that also runs both existing email scripts.

## Accomplishments

- TDD tracer: RED commit `a315e3b` (`GET /health returns 200 ok` failed with `expected 404 to be 200`, exit 1, the 404 test passed), GREEN `a6c4286`. Backend suite is now 5 files, 16 tests, all passing; `npm run typecheck` clean.
- `server.ts` binds `0.0.0.0:3000` (`PORT`/`HOST` override) and closes on SIGTERM/SIGINT. Container smoke printed `health={"status":"ok"} exit=0` (not 137).
- Image runs as `node`, `/app/output` is writable, `/app` contains no `.env*`. `send-deployment-update --preview` printed `Preview written to output/p.html`; `process-dmarc-reports --dry-run` stopped at `IMAP_USER and IMAP_PASS must be set` with no `npm notice` and no module errors.
- Planted-canary build-context check: `.env.canary`, `output/` and `node_modules` did not reach the daemon; canaries removed afterwards.
- `backend/docs/dmarc-reports.md` gained a "Run from the Docker image" section with both `docker run` commands and the `--env-file` and uid warnings.

## Task Commits

1. Task 1 (checkpoint, human-verify fastify): approved `fastify_ok=5.12.8`, no commit
2. Task 2: `19a666c` deps, `a315e3b` RED, `a6c4286` GREEN, `6ffc62b` server and Dockerfile
3. Task 3: `5365d4b` dockerignore and docs

## Deviations from Plan

None. The plan executed as written.

## Auth Gates

None. The Task 1 package checkpoint was resolved by the user before this run.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model (the new `/health` surface is T-13-03, returns only `{"status":"ok"}`).

## Notes

`npm audit` reports advisories on install; they were not investigated (out of scope for this plan).

## Self-Check: PASSED

- FOUND: backend/src/app.ts, app.test.ts, server.ts, Dockerfile, .dockerignore
- FOUND commits: 19a666c, a315e3b, a6c4286, 6ffc62b, 5365d4b
