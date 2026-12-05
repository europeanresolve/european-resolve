---
id: SEED-261205-dat
status: dormant
planted: 2026-12-05
planted_during: v1.2 Volunteer Forms (Phase 16 in progress)
trigger_when: when milestone v1.2 Volunteer Forms closes and the next milestone starts
scope: Large
---

# SEED-261205-dat: v1.3 Our work feed milestone

## Why This Matters

European Resolve is not an event agency, but `/events` is a date-ordered timeline that can only say what happened and when. An impact-first "Our work" feed at `/work` shows what the work achieved ("€X raised → N charging stations delivered to units in Y"), with content the team edits in Drive, and lays the ground for campaigns.

## When to Surface

**Trigger:** when milestone v1.2 Volunteer Forms closes and the next milestone starts

This seed will surface during `/gsd-new-milestone` when the milestone scope matches.

## Scope Estimate

**Large**: a full milestone. Candidate phases:

1. **Activities source:** `activities.xlsx` on Drive (date, slug, title, place, impact, body doc, campaign, photo) plus backend `GET /activities` mirroring `GET /positions`; docx body as Markdown via the drive API.
2. **`/work` feed page:** impact-first cards, pre-baked at build plus client refresh like `EventTimeline`, nav "Our work", `/events` 301 to `/work` (Run for Ukraine hub stays at `/events/2026-run-for-ukraine/`), migrate existing event-sheet rows.
3. **Activity pages `/work/<slug>`:** `generateStaticParams`, OG metadata, Markdown rendered at build and sanitised on the client, nested `out/work/404.html` client router for slugs posted after the last build.
4. **Freshness and go-live:** Cloudflare deploy hook (nightly and/or publish trigger), production check.

Campaigns (`/campaigns/<slug>`) are deferred to the milestone after this one.

## Breadcrumbs

- `.planning/notes/work-feed-architecture.md`: all decisions, rejected hash-redirect option, open questions
- `.planning/todos/pending/work-404-router-spike.md`: prerequisite for phase 3
- `.planning/todos/pending/drive-api-docx-markdown.md`: prerequisite for phase 1
- `src/lib/events.ts`, `src/lib/events-server.ts`, `src/components/ui/EventTimeline.tsx`: pattern to replace
- `src/app/events/page.tsx`, `src/components/layout/Nav.tsx`, `src/app/sitemap.ts`: pages and links to move
- backend `GET /positions` (Phase 15): pattern to copy for `GET /activities`
- `public/_redirects` and `src/__tests__/legacy-links.test.ts`: redirect rules and their test

## Notes

Captured from `/gsd-explore` on 2026-12-05.
