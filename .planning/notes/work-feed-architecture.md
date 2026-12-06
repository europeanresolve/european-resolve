---
title: Our work feed architecture (replacing /events)
date: 2026-12-05
context: /gsd-explore session on moving from an "Events" timeline to an impact-first "Our work" feed, later grouped into campaigns
---

# Our work feed architecture

## Why

European Resolve is not an event agency. `/events` is a date-ordered timeline whose rows (`date, name, place, type, description, notes, tags, organizers`) can only say what happened and when. The site should show the impact we bring, e.g. "€X raised → N charging stations delivered to units in Y".

Impact usually arrives after the activity (money raised over weeks, stations delivered in batches), so an impact-first item is a story that keeps getting updates, not one timeline moment.

## Decisions

- **Activity is the core unit.** One dated post with an impact line: "Roundtable on X, 40 attendees, brief sent to 3 MEPs" or "4 stations delivered to units in Y". Impact is a field on every card, not a section name (a one-off roundtable with soft outcomes would look thin under "Impact").
- **Campaigns are an optional grouping.** A campaign groups activities and adds a running results summary. Run for Ukraine is the first one. Every update is visible on its own in the feed and contributes to its campaign's results (option C: both a campaign page and a feed item).
- **Naming and URLs.** Nav label "Our work", feed at `/work`, activity pages at `/work/<slug>`. Campaigns get their own top-level `/campaigns/<slug>` so the two namespaces never collide.
- **Redirects.** `/events` 301 to `/work` in `public/_redirects`. The Run for Ukraine hub stays at `/events/2026-run-for-ukraine/` (printed `/r4u/:slug` links point there) until campaigns exist; moving it is a campaigns-milestone decision. So no `/events/*` splat: it would also catch the hub.
- **Content source: Drive through the existing backend.** Same pattern as `positions.xlsx` → storage API sheet-as-JSON → backend `GET /positions`. Activity rows in a Drive spreadsheet; long-form body as a `.docx` on Drive, converted to Markdown and rendered as HTML. The feed only reads; no writes.
- **Freshness: pre-bake, fetch on load.** Same as `EventTimeline` today. Pre-rendered HTML gives link previews (Facebook, LinkedIn, Telegram) and SEO, which matter because updates should be noticeable and shared. Client fetch shows new items before the next build. A periodic rebuild (Cloudflare deploy hook) turns fresh items into real pages.
- **Fresh slugs before rebuild: nested 404 router, not a redirect.** Considered `/work/* → /work#*`, rejected: Cloudflare applies redirects even when an asset exists, so the splat would shadow every pre-baked `/work/<slug>` page, and fragments never reach the server, so every share would preview as `/work`. Instead `out/work/404.html` is a small client router: Cloudflare serves the nearest `404.html` for an unbuilt `/work/<slug>`, the router reads `location.pathname`, fetches the activity and renders it, or shows "not found". Fresh items return HTTP 404 until the rebuild, which the fetch-on-load tradeoff already accepts. Unverified, see todo `work-404-router-spike`.
- **Sanitise Markdown rendered in the browser.** Content fetched on load comes from a document, so the client render path must sanitise HTML.

## Drive API facts (checked 2026-12-06, mailbox-org-drive-rest-api Phase 4 shipped)

- `GET /v1/{mount}/file.docx` returns `{ name, markdown }` (mammoth + turndown), cached per file version.
- Embedded `.docx` images are served at `GET /v1/{mount}/file.docx/images/{n}.{ext}` when an `images.mount` is configured; otherwise dropped, alt text kept.
- Every sheet and column is exposed, hidden ones included. The backend must map only known columns (as `parsePositions` does), so internal notes in the sheet never reach the site.
- Mammoth leaves some `w:vanish` (hidden) runs visible in the Markdown.

## Open

- Migration of existing event-sheet rows into the activities sheet (and which of them get an impact line).
- Rebuild trigger: nightly cron, a publish button, or both.

## Campaigns (decided 2026-12-06: light campaigns in v1.3)

- In v1.3: an activity carries an optional campaign; `/campaigns/<slug>` lists its activities with a results summary (e.g. "€X raised, N stations delivered") from a campaigns sheet.
- Deferred: moving the Run for Ukraine hub to `/campaigns/run-for-ukraine-2026` with 301s and repointing `/r4u/:slug`.
