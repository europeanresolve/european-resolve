# Phase 22: Cutover, rebuilds and release - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

"Our work" replaces "Events" on production in one merge to `main`. This phase moves the 7 rows from the Apps Script events sheet into the `Activities` tab of `work.xlsx`, adds the `/events` and `/events/` 301s, points the Run for Ukraine hub breadcrumbs at `/work`, deletes the Apps Script events code, adds the nightly and manual rebuild workflow behind the Cloudflare Pages deploy hook, and writes the runbook (CUT-01 to CUT-06). It also fills the 6 existing event photos into the migrated rows through phase 18/19's `legacy_thumbnail` (D-06 to D-08) and repairs `/r4u/<slug>` (D-12).

Not in this phase: the image pipeline, `photo_cleared` and new photos (v1.4, IMG-01 to IMG-04); moving the hub to `/campaigns` (CAMP-F1); a publish button for editors (FEED-F2).

</domain>

<decisions>
## Implementation Decisions

### Carried forward (not re-asked)
- Build test-first; `workflow.tdd_mode` is on, and the user passed `--tdd`, so plan tasks as `type: tdd` where a test can lead (guard tests, map/data tests, workflow logic).
- Redirects: exactly `/events /work 301` and `/events/ /work 301`; no `/events/*` or `/work/*` splat; the guard test lives in `src/__tests__/redirects.test.ts` (ROADMAP criterion 2).
- Rebuild: GitHub Actions `schedule` plus `workflow_dispatch`, POSTing the Cloudflare Pages deploy hook kept only as a secret (CUT-05).
- Phase 18: activities may be rows without a body document (18 D-07); source link must be a plain `http(s)` URL (SRC-09); campaign stats are typed in `Campaign stats`, never summed (CAMP-02); fixed activity `type` list (18 D-03).
- Fail-closed builds stay as decided: while the backend is down, no deploy to `main` succeeds (accepted in research).
- Single merge to `main` at the end of this phase, after rebasing onto `main`.

### Migrating the 7 events (CUT-02)
- **D-01:** The plan produces the 7 rows ready to paste into the `Activities` tab (slug, date, title, type mapped onto the fixed list, place, partners from `organizers`, source link, campaign, `tags` and `media_links` per 18 D-17/D-18, `legacy_thumbnail` plus alt and credit per D-06/D-08, published). An editor pastes them by hand. No migration script; the backend stays read-only.
- **D-02:** Row-only activities: no `.docx` bodies. Every `description` and `notes` cell in the events sheet is empty, so there is no text to carry over. The source link is the row's `announcement_url` (Facebook event or post, press-release Google Doc); a relative URL is made absolute (`/events/2026-run-for-ukraine/` becomes `https://european-resolve.org/events/2026-run-for-ukraine/`), and an empty one stays empty.
- **D-03:** Claude drafts impact lines only where evidence exists: Run for Ukraine from `eventDetails.postEvent.finalStats`, a street action only where its announcement or press release states an outcome. The rest stay empty. Drafts follow the phase 18 content guide, and the user approves them during phase verification.
- **D-04:** Run for Ukraine 2026 becomes a `charity run` (or the closest fixed type) activity with campaign `run-for-ukraine-2026`, so it shows in the feed and on the campaign page.
- **D-05:** "Every past event is reachable" is checked against a frozen list of the 7 event names and dates (row-count diff 7 to 7), not a live call to the Apps Script URL, which is deleted in this phase.

### Event photos (reconciled with phases 18 and 19)
- **D-06:** The 6 events that have a photo keep it through the `legacy_thumbnail` column decided in 18 D-19 and 19 D-05: the backend accepts it only for activities dated before `LEGACY_THUMBNAIL_CUTOFF`, and the site resizes it at build with `sharp` as `processEventThumbnails` does today. The prepared rows (D-01) carry each event's `thumbnail_url` (Drive) as `legacy_thumbnail`. Phase 22 adds no static files and no `src/data` map. (Superseded in this session: an earlier D-06/D-08 chose committed JPGs plus a typed map; dropped to match phases 18 and 19.)
- **D-07:** A photo appears on the `/work` card (phase 19) and also at the top of `/work/<slug>`, with its credit. The link preview keeps the site default image (ACTP-02 unchanged; no 1200x630 crops). The activity page part is an input to phase 20.
- **D-08:** Two more columns sit next to `legacy_thumbnail`, under the same date cutoff: `legacy_thumbnail_alt` and `legacy_thumbnail_credit` (credit from the events sheet's `image_credit`). Claude drafts the alt text into the prepared rows from each photo; the user approves it at verification. Both are cross-phase inputs for phase 18 (columns, response fields, content guide) and phase 19/20 (rendering); see "Cross-phase inputs" below.

### Cross-phase inputs (from phase 22)
- **Phase 18:** add `legacy_thumbnail_alt` and `legacy_thumbnail_credit` to the `Activities` tab and to `GET /activities` / `GET /activities/:slug`, with the same `LEGACY_THUMBNAIL_CUTOFF` rule as `legacy_thumbnail` (dropped and logged on later rows), and document them in the content guide.
- **Phase 19:** the card renders the legacy thumbnail with its alt text and credit.
- **Phase 20:** `/work/<slug>` shows the legacy thumbnail at the top with alt text and credit; `og:image` stays the site default.

### Takedown and rebuild alerts (CUT-05, CUT-06)
- **D-09:** Urgent takedown: the editor unchecks `published` and tells a maintainer, who runs the rebuild workflow manually. The runbook states: gone from the API and the refreshed feed in about 6 minutes (drive API 5 min cache plus `max-age=60`); pre-built pages gone about 10 minutes after the maintainer acts; worst case the next nightly (about 24 h) if no maintainer is reachable; link previews on social sites need a manual re-scrape.
- **D-10:** The rebuild workflow waits for the result: after POSTing the deploy hook it polls the Cloudflare API until that deployment finishes and fails the job if the build failed, so GitHub sends its failure email. This needs a Cloudflare API token (Pages read) plus account ID and project name as secrets, next to the deploy hook secret.
- **D-11:** No retry. A failed nightly fails straight away. Failure emails go to GitHub's default recipient for scheduled workflows (whoever last edited the cron line, today the user); the runbook notes that editing the schedule hands over the alerts.

### Old links and breadcrumbs (CUT-01, CUT-03)
- **D-12:** `/r4u/:slug` is retargeted from `/events/2026-run-for-ukraine/fundraise/:slug` (which 404s on production today) to `/events/2026-run-for-ukraine/fundraise`, the page with the "fundraising closed, see results" banner. The existing guard test in `src/__tests__/redirects.test.ts` changes with it, and the curl matrix checks `/r4u/<slug>` lands on that page. — **Reversibility:** costly — a 301 is cached by browsers, so changing the target again later only reaches people who haven't visited yet.
- **D-13:** Hub breadcrumbs become Our work (`/work`) > Run for Ukraine 2026 on all four hub pages (`page.tsx`, `register`, `fundraise`, `fundraiser`), reusing the nav label key phase 19 introduces. Translations: uk `Наша робота`, fr `Notre travail`, nl `Ons werk`, de `Unsere Arbeit`. `nav.events` is removed from all locales once unused.

### Claude's Discretion
- Slugs for the 7 migrated events (lowercase, hyphenated, stable, never derived from row numbers).
- Mapping `Street Action` and `Charity run` onto the phase 18 type list.
- Nightly cron time (off the hour, e.g. `17 3 * * *` UTC), polling interval and timeout, workflow file name.
- Runbook location (next to `work-content-guide.md` from phase 18 D-13, or `docs/`) and how editor-facing steps are split from maintainer steps.
- Order of deletions (events page, `EventTimeline`, `EventCard`, `events.ts`, `events-server.ts`, their tests, `NEXT_PUBLIC_EVENTS_API_URL`, the `public/events/` gitignore line) as long as nothing still imports them.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/workstreams/feed/ROADMAP.md` §Phase 22 — goal, success criteria, release rule
- `.planning/workstreams/feed/REQUIREMENTS.md` — CUT-01 to CUT-06; SRC-09 (source link format)
- `.planning/notes/work-feed-architecture.md` — locked decisions: `/work`, hub stays at `/events/2026-run-for-ukraine/`, no splat, fail-closed builds

### Prior phase decisions
- `.planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-CONTEXT.md` — `work.xlsx` tabs and columns, fixed type list, `published`, row-only activities (D-07), content guide location (D-13), preview CORS, `tags` / `media_links` / `legacy_thumbnail` (D-17 to D-20)
- `.planning/workstreams/feed/phases/19-our-work-feed/19-CONTEXT.md` — card fields (D-02), legacy thumbnails on migrated rows only (D-05), nav "Our work" (Nav.tsx), refresh replaces the list (D-17)

### Research
- `.planning/workstreams/feed/research/SUMMARY.md` — Phase 22 section, pitfall 4 (redirect shadowing), takedown latency gap
- `.planning/workstreams/feed/research/STACK.md` — rebuild workflow shape, 60-day scheduled-workflow rule, Worker cron fallback
- `.planning/workstreams/feed/research/PITFALLS.md` — pitfall 4, deploy-hook secret handling, migration off Apps Script

### Platform docs
- https://developers.cloudflare.com/pages/configuration/deploy-hooks/ — deploy hook behaviour and response
- https://developers.cloudflare.com/pages/configuration/redirects/ — rule matching, redirects beat assets

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/__tests__/redirects.test.ts`: parses the real `public/_redirects`; already asserts the `/r4u/:slug` rule (line ~66) and the `/team` rules. Extend it for `/events`, `/events/`, the no-splat guard and the new `/r4u` target.
- `src/components/ui/Breadcrumbs.tsx`: the four hub pages pass `{ label: t("nav.events"), href: "/events" }` as the first item.
- `src/lib/events-server.ts` `processEventThumbnails`: shows how the current thumbnails were made (`sharp(buffer).resize(800).jpeg({ quality: 80 })`, metadata stripped by default); the 6 output files are what D-06 keeps.
- `.github/workflows/ci.yml` and `backend.yml`: existing workflow style (Node versions, checkout, path filters) for the new rebuild workflow.

### Established Patterns
- `public/_redirects` comments explain why each rule exists and which lines must never be deleted; the new rules follow that style.

### Integration Points
- Delete: `src/app/events/page.tsx` (+ `page.module.css`), `src/components/ui/EventTimeline.tsx`, `EventCard.tsx` (+ CSS), `src/lib/events.ts`, `src/lib/events-server.ts`, `src/__tests__/events.test.ts`, `src/__tests__/events-page.spec.tsx`. Keep `EventHero` and `EventGallery` (used by the hub).
- `src/app/sitemap.ts` lists hub URLs under `/events/2026-run-for-ukraine`; they stay.
- Locales `src/locales/{en,fr,nl,de,uk}.ts` and `types.ts`: `nav.events` removed, the phase 19 nav key reused.
- Activity card (phase 19) and activity page (phase 20) render `legacy_thumbnail` with `legacy_thumbnail_alt` and `legacy_thumbnail_credit` (D-06 to D-08).
- `src/lib/events-server.ts` `processEventThumbnails` is reused by phase 19 for `legacy_thumbnail`; when this phase deletes `events-server.ts`, that resize logic must already live in the `/work` build code.
- Production today: `/events` returns 200 and `/events/` 308s to `/events`; `/r4u/test` 301s to `/events/2026-run-for-ukraine/fundraise/test`, which returns 404.

</code_context>

<specifics>
## Specific Ideas

- The 7 events in the sheet, oldest first: 2025-12-12 reparation-loan street action, 2025-12-14 Euroclear, 2026-02-15 Shahed replica, 2026-02-22 Four Years of War, 2026-02-24 Support Ukraine March (no photo), 2026-08-23 Run for Ukraine 2026, 2026-09-28 Stand with Oleshky.
- Most photos are crowd shots from street actions, already public on `/events`; credits include Anastasiia Varvarina, Viacheslav and Iryna Slota.
- Preview verification uses `https://ziohimself-feed.european-resolve.pages.dev` (phase 18 specifics).

</specifics>

<deferred>
## Deferred Ideas

- Pre-built `/work/<slug>` pages hide themselves when the API reports the activity unpublished, so a takedown takes minutes without a rebuild. Considered for D-09, not chosen; would belong in phase 20 or later.
- Retry of a failed nightly build and team-address alerts. Considered for D-10/D-11, not chosen.
- Link-preview images (1200x630) for the 6 kept photos: comes with IMG-03 in v1.4.

### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention.md`: volunteer data retention, belongs to v1.2 Phase 17.
- `work-404-router-spike.md`: belongs to Phase 20 (`resolves_phase: 20`); Phase 22's curl matrix only re-checks its outcome.

</deferred>

---

*Phase: 22-cutover-rebuilds-and-release*
*Context gathered: 2026-12-07*
