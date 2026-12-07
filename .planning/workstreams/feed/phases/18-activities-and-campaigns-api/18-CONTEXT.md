# Phase 18: Activities and campaigns API - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Staff publish activities and campaigns by editing one Drive workbook. The backend (`backend/`, Fastify) serves `GET /activities` (list, no bodies), `GET /activities/:slug` (row plus Markdown body from `<slug>.docx`) and `GET /campaigns` (with staff-entered stats). Only published, validated rows from known columns ever leave the backend; delivery posts are held back until the OPSEC column is filled. Browsers on this project's Cloudflare preview origins are allowed alongside production. A content guide for editors ships with the phase.

Requirements: SRC-01 to SRC-10 (`.planning/workstreams/feed/REQUIREMENTS.md`). Backend only: this phase may merge to `main` when done (release rule in the workstream ROADMAP). No site pages here; those are phases 19 to 21.

</domain>

<decisions>
## Implementation Decisions

### Carried forward (v1.2 phases 14 and 15, not re-asked)
- Build test-first: each behaviour starts as a failing Fastify `inject` test with the storage call stubbed (P14 D-01). The user also passed `--tdd`; `workflow.tdd_mode` is on, so plan tasks as `type: tdd`.
- Storage API at `STORAGE_API_URL` with `Authorization: Bearer STORAGE_API_KEY`; sheet paths env-configured and appended to it, in the frozen `backend/src/config.ts` style (P14 D-05, P15 D-01). The drive API mount needs a `:read` grant for that key (manual deploy step, noted in phase docs, like P15 D-02).
- Error bodies `{ error, fields? }`, no stack traces or storage details (P14 D-11).
- Headers are fixed English names matched ignoring case and surrounding/repeated spaces; a missing required column makes the sheet invalid (P15 D-04).
- A bad row is skipped and logged with its row number and reason; other rows still serve; fully blank rows ignored; on duplicate keys the first row wins (P15 D-07, D-08).
- No backend cache; the drive API already caches (ETag, 5 min TTL, stale while Drive is unreachable) (P15 D-13).
- An unreadable or invalid sheet returns `503` with a stable error code and is logged; never an empty list for a failure (P15 D-14).
- GET routes never 403 on a missing or unknown Origin (build-time fetches send none); `Access-Control-Allow-Origin` plus `Vary: Origin` only for allowed origins (P15 D-17). `Cache-Control: public, max-age=60` on `200`, `no-store` on failures (P15 D-18). No rate limit on GETs (P15 D-19).
- Sheet text is one language, returned as-is (P15 D-03).

### Sheet layout
- **D-01:** One workbook, `work.xlsx`, with tabs `Activities`, `Campaigns` and `Campaign stats`. One env var points at the workbook; each tab is read through the drive API's `/file.xlsx/{sheet}` path. — **Reversibility:** costly — editors' file, the guide and the env config all name it; moving to separate files later means a Drive restructure and config change.
- **D-02:** Campaign stats live in the `Campaign stats` tab, one row per stat: campaign slug, value, unit or currency, label, order. Any number of stats per campaign. A stat row naming an unknown or unpublished campaign is skipped with a warning.
- **D-03:** Activity `type` is a fixed list. An unknown value skips the row with a warning. `delivery` is the value that triggers the OPSEC gate (SRC-06).
- **D-04:** `published` is a TRUE checkbox (a `yes` text value also counts). `opsec_checked` holds the checker's initials (any non-empty text). Neither column is ever returned in a response.
- **D-05:** Campaigns have their own `published` checkbox. An activity whose `campaign` names an unknown or unpublished campaign is skipped and logged (SRC-05).

### Activity bodies
- **D-06:** Body documents live in a subfolder next to the workbook: `…/work/activities/<slug>.docx`. One env var holds the folder path; the backend never takes a file path from a sheet cell.
- **D-07:** If `<slug>.docx` does not exist (drive API 404), the activity is still served, with no body (`body: null`). Migrated past events can be rows only.
- **D-08:** If the docx exists but reading it fails or times out (any non-404 failure), `GET /activities/:slug` returns `503`, never a response that looks like an empty body.
- **D-09:** Image nodes are removed from the Markdown, alt text kept (SRC-03; v1.3 is text-only, images are v1.4).

### Preview CORS
- **D-10:** The allowed-origin check accepts `https://<label>.european-resolve.pages.dev`, where `<label>` is exactly one DNS label (covers branch aliases like `ziohimself-feed` and per-deploy hashes). Any other `*.pages.dev` origin, nested labels, and `http:` are rejected. — **Reversibility:** reversible — env switch below.
- **D-11:** The pattern is env-configured (e.g. `PREVIEW_ORIGIN_SUFFIX=european-resolve.pages.dev`); empty means off. It sits next to the existing `https://european-resolve.org` plus `EXTRA_ALLOWED_ORIGINS` list (P15 D-20).
- **D-12:** One shared allowed-origin check serves both GET CORS and the volunteer POST origin guard, so a preview can also submit test volunteer applications.

### Content guide
- **D-13:** The full guide's source is `work-content-guide.md` in the repo (column reference for all three tabs including the fixed type list, impact-line writing rules, OPSEC rules: generic unit names, oblast or direction at most, publish after handover).
- **D-14:** `work.xlsx` has a `Guide` tab with a short summary and a link to the full guide. The backend never reads the `Guide` tab.
- **D-15:** The user reviews and approves the guide as part of phase 18 verification. No separate privacy-owner sign-off.
- **D-16:** The author of a post may fill `opsec_checked` themselves. The backend only checks that it is non-empty for `delivery` rows.

### Cross-phase inputs from Phase 19 (added 2026-12-07, see `../19-our-work-feed/19-CONTEXT.md` D-02 to D-05)
- **D-17:** The `Activities` tab and `GET /activities` add `tags`, an optional list shown as display-only chips. The list format is Claude's choice: for example comma-separated in one cell, trimmed, empty items dropped.
- **D-18:** The `Activities` tab adds `media_links`, an optional list of press-coverage URLs. Each must be a plain `http(s)` URL, validated like the source link (SRC-09). Invalid entries are dropped and logged with the row number; the row itself is kept.
- **D-19:** The `Activities` tab adds `legacy_thumbnail`, an optional URL of an already-public event thumbnail (migrated rows only). The backend accepts it only when the activity date is before a configured launch date (env, e.g. `LEGACY_THUMBNAIL_CUTOFF=YYYY-MM-DD`). Later rows that have one are logged and the field is dropped. The URL must be `http(s)`. The site resizes it at build with `sharp`, as `processEventThumbnails` does today. — **Reversibility:** reversible — removed when v1.4 images ship.
- **D-20:** All three fields appear in `GET /activities` and `GET /activities/:slug`, and the content guide's column reference covers them, including the rule that `legacy_thumbnail` is for migrated rows only.

### Cross-phase inputs from Phase 22 (added 2026-12-07, see `../22-cutover-rebuilds-and-release/22-CONTEXT.md` D-06 to D-08)
- **D-21:** The `Activities` tab adds `legacy_thumbnail_alt` and `legacy_thumbnail_credit` next to `legacy_thumbnail`, under the same `LEGACY_THUMBNAIL_CUTOFF` rule (on a row dated on or after the cutoff they are dropped and logged with `legacy_thumbnail`). Both are optional plain text, returned in `GET /activities` and `GET /activities/:slug`, and covered in the content guide's column reference as migrated-rows-only fields.

### Claude's Discretion
- Exact column names for all three tabs and the exact type list (proposed in the guide for the user to review), partners format, campaign status values.
- Response shapes and field names (follow `GET /positions`: a wrapper object, camelCase, ISO `YYYY-MM-DD` dates or `null`), list sort order, error codes (`activities_unavailable`, `campaigns_unavailable`, etc.).
- Env var names, file layout (e.g. `backend/src/activities.ts`, `campaigns.ts` next to `positions.ts`), and how the docx read is added to `backend/src/services/storage.ts`.
- Whether a slug or a campaign slug is validated by a shared helper.
- Where in the repo `work-content-guide.md` lives (e.g. `docs/`), and the exact link target used in the Guide tab.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone scope and decisions
- `.planning/workstreams/feed/ROADMAP.md` — Phase 18 goal, success criteria, release rule
- `.planning/workstreams/feed/REQUIREMENTS.md` — SRC-01 to SRC-10
- `.planning/notes/work-feed-architecture.md` — locked milestone decisions and drive API facts
- `.planning/workstreams/feed/research/SUMMARY.md` — research synthesis (Phase 18 section, pitfalls 2, 8, 9, 10, 11)
- `.planning/workstreams/feed/research/ARCHITECTURE.md` — wire types, routes, slug regex, build-time failure policy
- `.planning/workstreams/feed/research/PITFALLS.md` — pitfall 2 (sheet/doc leaks), 9 (OPSEC), 10 (totals), 11 (dates, hyperlink cells)

### Prior backend decisions this phase builds on
- `.planning/phases/14-volunteer-submission-route/14-CONTEXT.md` — D-01 (TDD), D-05 (storage config), D-11 (error bodies)
- `.planning/phases/15-open-positions-api/15-CONTEXT.md` — D-01 to D-20 (sheet path, header matching, skip-and-warn, 503 policy, CORS, cache headers)

### Drive API (sibling repo)
- `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api/README.md` — sheet JSON (`/file.xlsx/{sheet}`), `.docx` → `{ name, markdown }`, hidden columns exposed, `w:vanish` caveat, auth and caching
- `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api/src/content/docx-read.ts` — Markdown output shape (GFM tables, image links)
- `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api/src/content/xlsx-read.ts` — cell typing (dates as ISO UTC strings, booleans, hyperlink cells as display text)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `backend/src/positions.ts`: `parsePositions` (header map, required columns, skip-and-warn, duplicate handling) and `registerPositions` (CORS mode, cache headers, 503). The template for `activities.ts` and `campaigns.ts`.
- `backend/src/services/storage.ts`: `readSheet(storage, path)`; add a sibling for reading a `.docx` (and distinguishing 404 from other failures, D-07/D-08).
- `backend/src/allowedOriginCors.ts`: `applyAllowedOriginCors(request, reply, allowed, mode)` with `reflect-if-allowed` / `require-allowed`. Today it takes a `ReadonlySet<string>`; D-10 to D-12 change it to a shared origin check that also matches the preview pattern.
- `backend/src/config.ts`: frozen config object; `storage.positionsPath`, `http.allowedOrigins` with `EXTRA_ALLOWED_ORIGINS`.
- `backend/src/positions.test.ts`, `backend/src/app.test.ts`, `backend/src/fixtures/`: `inject` test and fixture patterns.

### Established Patterns
- Routes registered in `buildApp` (`backend/src/app.ts`) with injected readers (e.g. `readPositions`), so tests stub storage.
- Wire shape is camelCase with a wrapper object; dates `YYYY-MM-DD` or `null`.
- `volunteer.ts` `originGuard` uses the same allowed set for the POST; D-12 keeps that one check.

### Integration Points
- `backend/src/app.ts`: register the three new routes; build the shared origin check once.
- `backend/src/config.ts`: workbook path, activities folder path, preview suffix env vars.
- Drive API deployment config (manual): mount grant for the workbook and folder; noted in phase docs.

</code_context>

<specifics>
## Specific Ideas

- The Run for Ukraine 2026 campaign is the first real row in `Campaigns` (its page is phase 21; seed values come from `eventDetails.postEvent.finalStats`).
- Preview verification for v1.3 uses the branch alias `https://ziohimself-feed.european-resolve.pages.dev`, but per-deploy hash URLs must also work (D-10).

</specifics>

<deferred>
## Deferred Ideas

- Images in bodies and on cards, with metadata stripping and a `photo_cleared` gate: v1.4 (IMG-01 to IMG-04).
- A publish button for editors without GitHub access: future (FEED-F2).

### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention.md`: volunteer data retention, belongs to v1.2 Phase 17.
- `drive-api-sheets-tracer-first.md`: drive API sheet reads, already shipped for v1.2 Phase 15.
- `work-404-router-spike.md`: belongs to Phase 20 (tagged `resolves_phase: 20`).

</deferred>

---

*Phase: 18-activities-and-campaigns-api*
*Context gathered: 2026-12-07*
