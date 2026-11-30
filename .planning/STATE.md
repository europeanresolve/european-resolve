---
gsd_state_version: "1.0"
milestone: v1.2
milestone_name: Volunteer Forms
current_phase: 15
current_phase_name: Open positions API
status: verifying
stopped_at: Completed 15-02-PLAN.md
last_updated: "2026-11-30T14:58:04.333Z"
last_activity: 2026-11-30
last_activity_desc: Completed Phase 15 Plan 01
state_head: edc12f5e685f6981532be84805425106ce0fbdf1
progress:
  total_phases: 4
  completed_phases: 1
  total_plans: 5
  completed_plans: 5
  percent: 25
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-11-30)

**Core value:** european-resolve.org is a credible, transparent public face for the organisation: mission, people and work in one place. Links to team pages and assets keep working.
**Current focus:** Phase 15 — Open positions API

## Current Position

Phase: 15 (Open positions API) — EXECUTING
Plan: 2 of 2
Status: Phase complete — ready for verification
Last activity: 2026-11-30 — Completed Phase 15 Plan 01

Progress: [███░░░░░░░] 25%

## Performance Metrics

**Velocity:**
- Total plans completed: 3 (v1.2)
- Average duration: -
- Total execution time: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 14 | 3 | - | - |

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 14 P01 | 12 | 3 tasks | 8 files |
| Phase 14 P02 | 18min | 2 tasks | 3 files |
| Phase 14 P03 | 25min | 3 tasks | 6 files |
| Phase 15 P01 | 12min | 3 tasks | 5 files |
| Phase 15-open-positions-api P02 | 4min | 3 tasks | 5 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [v1.2]: Phases 14 and 15 are backend-only and may merge to `main` as they finish; from Phase 16 on, visitor-visible work stays on a feature branch (preview deploy only) and Phase 17 is the single merge to `main`.
- [v1.2]: One position per submission, listed positions only; no "general interest" option, no newsletter consent, ALTCHA deferred (CAPT-01).
- [v1.2]: The storage API stays internal; the browser talks only to our backend, which holds the API key.
- [Phase 13]: fastify pinned 5.12.8 after human approval; tsx moved to dependencies; PORT/HOST read inline in server.ts
- [Phase 13]: Image name ghcr.io/europeanresolve/european-resolve-backend; backend.yml is push-only (no pull_request) so branch pushes run once
- [Phase 13]: Backend image published to ghcr.io (tags main, sha-085c464), package visibility=public
- [Phase 14]: Storage env guard in server.ts keeps config importable for DMARC/email scripts
- [Phase 14]: Strict ajv: coerceTypes and removeAdditional false; D-12 volunteerBody on POST
- [Phase 14]: Hand-rolled originGuard and rateLimiter; TRUST_PROXY CIDR string for client IP
- [Phase 15-open-positions-api]: POST position check runs in handler after hooks; exact trimmed Set.has only
- [Phase 15-open-positions-api]: POST and GET CORS share one allowedOrigins Set via originGuard factory

### Roadmap Evolution

- v1.2 roadmap created 2026-11-30: Phases 14-17 (submission route, open positions API, volunteer form page, privacy/retention/go-live)

### Pending Todos

- `drive-api-sheets-tracer-first` (high): drive API plan 04-01 must be done before Phase 15
- `drive-api-erasure-for-retention` (high): erasure approach must be settled before Phase 17 can pass

### Blockers/Concerns

- [Phase 15]: Blocked on drive API plan `04-01` (sheet tracer) in `mailbox-org-drive-rest-api`, not started.
- [Phase 17]: Blocked on a retention decision: bring the drive API GDPR erasure forward, or agree a manual procedure (delete record, delete mirror, purge trash and versions, regenerate). Drive keeps old versions and trash, so deleting a record alone does not erase it. Does not block Phases 14-16, but decide early.
- [Phase 17]: Open question: who on the team can open the submissions spreadsheet (needed for `/privacy` and the Drive mount).
- [Phase 14]: Where the backend runs publicly (hostname, TLS, reverse proxy) is not covered by a requirement; settle in discuss-phase 14.
- [Phase 14-16]: No requirement links the volunteer page from the nav, footer or sitemap; decide at discuss-phase 16 or add one.
- [Phase 15]: Whether a position past its optional deadline still counts as "currently listed" (POS-02) is undefined; decide at discuss-phase 15.

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| verification | Phase 13 `13-VERIFICATION.md` is `human_needed` (UAT passed 4/4) | known gap | 2026-11-30 | v1.1 |
| plan | 08-04 deploy wiring verify, D-19 zero-stat hide, closure ops checkpoint | known gap | 2026-11-14 | v1.0 |

## Session Continuity

Last session: 2026-11-30T14:58:04.228Z
Stopped at: Completed 15-02-PLAN.md
Resume file: None
