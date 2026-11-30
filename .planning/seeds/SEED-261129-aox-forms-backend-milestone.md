---
id: SEED-261129-aox
status: dormant
planted: 2026-11-29
planted_during: v1.1 About Us (Phase 12 pending)
trigger_when: when milestone v1.1 About Us closes and the next milestone starts
scope: Large
audit_acknowledged:
  milestone: v1.1
  at: 2026-11-30
  status: dormant
---
# SEED-261129-aox: Forms backend milestone (volunteer form + open positions)

## Why This Matters

european-resolve.org has no way to collect volunteer applications. A self-hosted TS service in `backend/` lets the site store submissions in a Drive spreadsheet staff already use, through mailbox-org-drive-rest-api, without exposing that API publicly or adding third-party services.

## When to Surface

**Trigger:** when milestone v1.1 About Us closes and the next milestone starts

This seed will surface during `/gsd-new-milestone` when the milestone scope matches.

## Scope Estimate

**Large** — a full milestone. Candidate phases:

1. Backend service in `backend/`, Docker image pushed to ghcr from a new `backend.yml`, `ci.yml` gets `paths-ignore: backend/**`.
2. Volunteer form (static page + client submit) and its storage collection; `/privacy` update with one-month retention.
3. Open positions from `positions.xlsx` via `GET /positions`; submissions must name one listed position. Blocked on drive API plan `04-01`.
4. Self-hosted ALTCHA with a replay store.

## Breadcrumbs

- `.planning/notes/forms-backend-architecture.md` — all decisions, CAPTCHA research, open questions
- `.planning/todos/pending/drive-api-sheets-tracer-first.md` — prerequisite for phase 3
- `.planning/todos/pending/drive-api-erasure-for-retention.md` — must be settled before go-live
- `.planning/todos/pending/cloudflare-watch-paths-exclude-backend.md`
- `backend/package.json` — existing `@european-resolve/email-ops` package that grows into the service
- `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api/.github/workflows/ci.yml` — docker job to copy

## Notes

Captured from `/gsd-explore` on 2026-11-29.
