---
gsd_state_version: "1.0"
milestone: v1.2
milestone_name: Volunteer Forms
current_phase: 14
current_phase_name: Volunteer submission route
status: executing
stopped_at: Phase 14 context gathered
last_updated: "2026-11-30T12:45:41.795Z"
last_activity: 2026-11-30
last_activity_desc: Roadmap created for v1.2 (4 phases, 14/14 requirements mapped)
state_head: ed7c772a2b4ace06e8774e71b8dd9961ec0bcec3
progress:
  total_phases: 4
  completed_phases: 0
  total_plans: 3
  completed_plans: 0
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-11-30)

**Core value:** european-resolve.org is a credible, transparent public face for the organisation: mission, people and work in one place. Links to team pages and assets keep working.
**Current focus:** Phase 14 — Volunteer submission route (milestone v1.2 Volunteer Forms, Phases 14-17)

## Current Position

Phase: 14 (Volunteer submission route) — READY TO EXECUTE
Plan: — (not yet planned)
Status: Ready to execute
Last activity: 2026-11-30 — Roadmap created for v1.2 (4 phases, 14/14 requirements mapped)

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0 (v1.2)
- Average duration: -
- Total execution time: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

*Updated after each plan completion*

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

Last session: 2026-11-30T09:55:06.085Z
Stopped at: Phase 14 context gathered
Resume file: .planning/phases/14-volunteer-submission-route/14-CONTEXT.md
