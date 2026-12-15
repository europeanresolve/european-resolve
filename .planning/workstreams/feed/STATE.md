---
gsd_state_version: "1.0"
milestone: v1.3
milestone_name: Our work
current_phase: 20
current_phase_name: Activity pages and fresh-slug router
status: executing
stopped_at: Completed 20-07-PLAN.md
last_updated: "2026-12-15T05:27:07.387Z"
last_activity: 2026-12-14
last_activity_desc: Phase 19 execution started
state_head: 1868934abaeb9b49f89959bfaf371dcbe2950197
progress:
  total_phases: 6
  completed_phases: 0
  total_plans: 23
  completed_plans: 19
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-11-30). Workstream `feed`: requirements in `.planning/workstreams/feed/REQUIREMENTS.md`, roadmap in `.planning/workstreams/feed/ROADMAP.md`.

**Core value:** european-resolve.org is a credible, transparent public face for the organisation: mission, people and work in one place. Links to team pages and assets keep working.
**Current focus:** Phase 19 — Our work feed

## Current Position

Phase: 20 (Activity pages and fresh-slug router) — READY TO EXECUTE
Plan: 8 of 8
Status: Ready to execute
Last activity: 2026-12-14 — Phase 19 execution started

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: -
- Total execution time: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 18 P01 | 10min | 2 tasks | 7 files |
| Phase 18 P02 | 25min | 3 tasks | 2 files |
| Phase 18 P03 | 20min | 3 tasks | 9 files |
| Phase 18 P04 | 20min | 3 tasks | 4 files |
| Phase 18 P05 | 12min | 3 tasks | 6 files |
| Phase 19 P01 | 15min | 3 tasks | 4 files |
| Phase 19 P02 | 6min | 3 tasks | 9 files |
| Phase 19 P03 | 6min | 2 tasks | 9 files |
| Phase 19 P04 | 20min | 3 tasks | 2 files |
| Phase 19 P05 | 15min | 2 tasks | 6 files |
| Phase 19 P06 | 25min | 3 tasks | 5 files |
| Phase 19 P07 | 15min | 1 tasks | 4 files |
| Phase 19 P08 | 15min | 2 tasks | 1 files |
| Phase 20 P01 | 12min | 3 tasks | 4 files |
| Phase 20 P03 | 14min | 3 tasks | 7 files |
| Phase 20 P04 | 20min | 3 tasks | 8 files |
| Phase 20 P05 | 20min | 3 tasks | 7 files |
| Phase 20 P06 | 25min | 3 tasks | 8 files |
| Phase 20 P07 | 25min | 3 tasks | 8 files |

## Accumulated Context

### Decisions

Locked decisions: `.planning/notes/work-feed-architecture.md`. Research: `.planning/workstreams/feed/research/SUMMARY.md`.

- [Roadmap]: Phase numbering continues at 18; v1.2 Volunteer Forms owns 14-17 in the flat roadmap.
- [Roadmap]: Release rule. Phase 18 (backend only) may merge to `main` when done; Phases 19-22 stay on a feature branch, are verified on a Cloudflare Pages preview, and land on `main` in one merge at the end of Phase 22.
- [Roadmap]: Text-only v1.3. The images phase (research Phase 23, IMG-01..04) is deferred to v1.4.
- [Roadmap]: Phase 21 runs in parallel with Phase 20; its closing wave (CAMP-03 links and ACTP-06 JSON-LD on activity pages) waits for Phase 20's `/work/<slug>`.
- [Roadmap]: FEED-07 (RSS) sits in Phase 20 so every feed item links to a real activity page.
- [Requirements]: Future-dated activities are hidden (FEED-03); a "Coming up" block is deferred (FEED-F1).
- [Requirements]: Delivery-type rows need `opsec_checked` before they publish (SRC-06).
- [Requirements]: Campaign stats are staff-entered and shown verbatim, never summed from activities (CAMP-02).
- [Research]: Build fetches fail closed, browser fetches degrade. Markdown renders through `react-markdown` + `remark-gfm` with one shared allowlist; never `rehype-raw` or `dangerouslySetInnerHTML`.
- [Phase 18]: Preview CORS: one OriginCheck predicate (exact list + https://<one label>.<PREVIEW_ORIGIN_SUFFIX>) shared by GET and volunteer POST; suffix needs >=3 labels or buildApp throws
- [Phase 18]: Category list (Street action, Fundraising, Opinion, Event) and status list (active, completed) approved by maintainer; guide is the column contract
- [Phase 18]: 18-03: no start-up guard for WORK_WORKBOOK_PATH; unset gives 503 campaigns_unavailable without a network call
- [Phase 18]: 18-04: OPSEC rule repeated in activities.ts (not extracted) so 18-03 campaign code stays untouched; no backend filter for future-dated activities (open user decision)
- [Phase 19]: 19-01: fetchActivities and fetchCampaigns share one private fetchList helper
- [Phase 19]: 19-02: nav label reuses work.heading; Events swapped for Our work per D-30; other locales fall back to English
- [Phase 19]: Plan 19-03: activity card and row are hook-free, locale-free presentational components; empty row fields render no element (hasText guard)
- [Phase 19]: 19-04: both refresh hooks in one plain module; empty-deps effect, no eslint-disable (no react-hooks plugin); non-empty-only setState so no path clears the list
- [Phase 19]: 19-05: /work page wrapper paints --color-background itself because #main paints --color-surface; ActivityList takes the campaign template as a prop to keep @/locales out of the client bundle
- [Phase 19]: 19-06: carousel bars use bar plus barCurrent classes; scrollTo called with { left } only so CSS scroll-behavior decides smooth vs instant
- [Phase 19]: 19-07: Home slices loader result to five itself; carousel needs no campaign data
- [Phase 19]: 19-08: build smoke script deletes .next/out after every run, binds loopback only, never wired into CI
- [Phase 20]: 20-01: only HTTP 404 is not_found; every other fetchActivity failure is unavailable
- [Phase 20]: 20-03: allowlist + urlTransform is the whole Markdown sanitiser; h1 stays allowed so the heading remap (# -> h2) works
- [Phase 20]: 20-04: ShareLinks is one use client file; Copy link renders only after hydration and writes the canonical url prop, never location
- [Phase 20]: 20-05: feed text escaped, never CDATA; activity sitemap entries priority 0.7 without lastModified
- [Phase 20]: 20-06: ActivityMeta rendered in ActivityArticle header from the tracer task (time element needed by Test 2)
- [Phase 20]: 20-07: skeleton bars targeted by adjacent-sibling selectors; takedown on pre-built page takes effect on next load, baked HTML persists for crawlers until nightly rebuild (phase 22 runbook)

### Pending Todos

- `work-404-router-spike` (high): Cloudflare preview check of nested `work/404.html`, Phase 20 wave 0.
- `drive-api-erasure-for-retention`, `drive-api-sheets-tracer-first`: v1.2, not this workstream.

### Blockers/Concerns

- Fail-closed side effect: after the Phase 22 merge, while the backend is down no push to `main` deploys, v1.2 and team fixes included. Accepted; the `WORK_ALLOW_STALE_BUILD` escape hatch is not built.
- Shared files with v1.2: Phase 20 moves the Markdown allowlist out of `src/components/ui/VolunteerClient.tsx`, which v1.2 is still changing on `ZioHimself/volunteer-form`. The nav, sitemap and `public/_redirects` are also touched by both. Expect merge conflicts; rebase onto `main` before the Phase 22 merge.
- OPSEC/GDPR rules in the content guide need review by the European Resolve privacy owner before the first real post (Phase 18).
- Takedown latency: drive API cache TTL / `stale-if-error` can delay unpublishing; the maximum delay goes into the runbook (Phase 22).
- Owner input needed: Run for Ukraine 2026 stats and currency (Phase 21); which event rows migrate and their impact lines (Phase 22).

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 261214-30g | Point work content guide and env example at website/work/ folder instead of work/ | 2026-12-14 | 470c0c8 | [261214-30g-point-work-content-guide-and-env-example](./quick/261214-30g-point-work-content-guide-and-env-example/) |

## Deferred Items

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| Phase | Activity images (IMG-01..04) | Deferred | 2026-12-07 | v1.4 |

## Session Continuity

Last session: 2026-12-15T05:27:07.286Z
Stopped at: Completed 20-07-PLAN.md
Resume file: None

### Roadmap Evolution

- Phase 23 added: Homepage rework (design A), split out of Phase 19 (carousel only) on 2026-12-14
