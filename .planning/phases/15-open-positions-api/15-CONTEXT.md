# Phase 15: Open positions API - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

The backend serves the currently open positions from `positions.xlsx` (read through the drive API's read-only sheet endpoint) at `GET /positions`. The Phase 14 submission route starts rejecting any `position` that is not exactly one of the currently listed titles. Requirements: POS-01, POS-02. The page that pre-renders and refreshes the list, and the "no open positions" notice, are Phase 16 (POS-03, POS-04).

The external dependency is met: drive API Phase 4 (read-only content, including plan `04-01` sheet tracer) is complete in `mailbox-org-drive-rest-api`.

</domain>

<decisions>
## Implementation Decisions

### Carried forward from Phase 14
- TDD with Fastify `inject` and a stubbed storage call (P14 D-01).
- Storage API reached at `STORAGE_API_URL` with `Authorization: Bearer STORAGE_API_KEY` (P14 D-05).
- Error bodies are `{ error, fields? }` (P14 D-11); `position` is already a required string of 1-200 chars in the schema (P14 D-12/D-13).

### Sheet layout
- **D-01:** The sheet's drive API path is env-configured (e.g. `POSITIONS_SHEET_PATH=/v1/<mount>/<folder>/positions.xlsx/<sheet>`), appended to `STORAGE_API_URL`. Added to `backend/src/config.ts` in the existing frozen-object style.
- **D-02:** The backend reads the sheet with the existing `STORAGE_API_KEY`. The drive API config gets the `<mount>:read` grant on that key, and the mount uses `policy: apiKey` (manual config step in the drive API deployment, noted in phase docs).
- **D-03:** The sheet is in one language. Its text is returned as-is for every page locale; there is no `?lang=` and there are no per-locale columns.
- **D-04:** Headers are fixed English names: `Title`, `Description`, `Time commitment`, `Location`, `Deadline`. They are matched ignoring case and surrounding/repeated spaces. If a required column (all except `Deadline`) is missing, the sheet is invalid and treated as unreadable (D-13/D-14).

### What counts as open
- **D-05:** Every listed row is open. Staff close a position by deleting its row. No status column.
- **D-06:** `Deadline` is display-only. It is served but never enforced; a past deadline does not hide the row or block a submission.
- **D-07:** A row missing any of title, description, time commitment or location, or whose `Deadline` is neither a date nor empty (e.g. "rolling"), is skipped and logged as a warning (row number and reason, no other cell contents needed). Other rows still serve. Fully blank rows are ignored silently.
- **D-08:** Duplicate titles: the first row wins, later duplicates are skipped with a warning, so a title names exactly one position.

### Position identity
- **D-09:** A submission names its position by **title**. No id column.
- **D-10:** Match is exact, after trimming (titles are trimmed when read from the sheet; the submitted value is trimmed before comparing).
- **D-11:** The stored record keeps `position` as the title only, same record shape as Phase 14. No snapshot of the other columns.
- **D-12:** An unknown or since-removed position returns the existing validation error: `400 { "error": "validation_failed", "fields": { "position": "<message>" } }`, same path as other schema errors, and nothing is stored. (The user picked "422 with field error"; recorded as "same status and shape as existing validation errors", which is 400 in Phase 14's `app.ts`.)

### Freshness and failure
- **D-13:** No cache in the backend. Every `GET /positions` and every submission reads the sheet through the drive API, which already caches it (5 min TTL by default, ETag-keyed, stale-while-Drive-unreachable). A removed row stops being accepted within the drive API TTL.
- **D-14:** If the sheet can't be read (drive API down or error, timeout, invalid sheet per D-04), `GET /positions` returns `503 { "error": "positions_unavailable" }` and logs the cause. It never answers an empty list for a failure, so Phase 16 keeps its build-time list instead of showing "no open positions" by mistake. An empty valid sheet returns `200` with an empty list.
- **D-15:** If the sheet can't be read during a submission, return `503` and store nothing (like P14 D-07). Submissions are never accepted unchecked.
- **D-16:** Order of checks on POST: the existing origin, body, schema, honeypot and rate-limit checks run first; the position lookup runs only for a request that would otherwise be stored. A honeypot hit still gets its fake `201` without a sheet read.

### HTTP surface of GET /positions
- **D-17:** `GET /positions` never returns 403 for a missing or other Origin: it is public read data, and Phase 16's build-time fetch sends no Origin. `Access-Control-Allow-Origin` (with `Vary: Origin`) is set only for an allowed origin, so other sites' browsers can't read it.
- **D-18:** `Cache-Control: public, max-age=60` on a `200`. Failures are not cacheable.
- **D-19:** No rate limit on `GET /positions`. The 10/h per-IP limit (P14 D-10) stays on POST only.
- **D-20:** Allowed origins become `https://european-resolve.org` plus an optional comma-separated env list (e.g. `EXTRA_ALLOWED_ORIGINS`), empty by default in production. Both the POST guard and GET CORS use it, so a Cloudflare preview origin (`https://<hash>.european-resolve.pages.dev`) can be allowed while testing Phase 16. Exact origin strings only, no wildcards.

### Claude's Discretion
- Response shape of `GET /positions`; suggested default `{ "positions": [{ "title", "description", "timeCommitment", "location", "deadline" }] }` in sheet order, with `deadline` as `YYYY-MM-DD` or `null`.
- Env var names, route file layout (e.g. `backend/src/positions.ts` next to `volunteer.ts`) and the sheet-read helper in `backend/src/services/storage.ts`.
- How the position check plugs into `registerVolunteer` (e.g. an injected `listPositions` dependency in `buildApp` options, like `storeVolunteer`).
- Exact warning log wording and the field error message text.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### This project
- `.planning/ROADMAP.md` - Phase 15 goal and success criteria
- `.planning/REQUIREMENTS.md` - POS-01, POS-02
- `.planning/notes/forms-backend-architecture.md` - open positions decisions (columns, one listed position per submission)
- `.planning/phases/14-volunteer-submission-route/14-CONTEXT.md` - D-01..D-14 this phase builds on
- `backend/src/volunteer.ts` - origin guard (`ALLOWED_ORIGIN`, 403 on mismatch), rate limiter, `volunteerBody` schema, `registerVolunteer`
- `backend/src/app.ts` - `buildApp` options (`storeVolunteer` injection), `400 validation_failed` error handler
- `backend/src/services/storage.ts` - `createRecord`, the fetch/Bearer/timeout pattern to mirror for the sheet read
- `backend/src/config.ts` - env config style

### Drive API (external repo `~/dev/github/ziohimself/mailbox-org-drive-rest-api`)
- `README.md` - content mounts, `GET /v1/{mount}/path/file.xlsx/{sheet}`, `policy: apiKey` with `{mount}:read` grants
- `.planning/phases/04-read-only-content/04-CONTEXT.md` - D-11 (keys are raw trimmed header text), D-12 (native typing: dates become ISO 8601 UTC strings, empty cell `null`, every key on every row), D-13/D-15 (parse failure is a 500 at once; stale only while Drive is unreachable), D-14 (one sheet returns `{ name, rowCount, items, nextCursor: null }`), D-21 (TTL), D-24 (Cache-Control on apiKey mounts)
- `src/content/xlsx-read.ts`, `src/content/routes.ts` - actual sheet parsing and route

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `createRecord` in `backend/src/services/storage.ts`: fetch with Bearer key and `AbortSignal.timeout(5000)`; a `readSheet`/`listPositions` call follows the same pattern.
- `buildApp({ storeVolunteer })` dependency injection: tests stub the storage call; a positions reader can be injected the same way.
- `rateLimiter` and `originGuard` in `volunteer.ts`: the guard needs the allowed-origin list (D-20) and a non-403 variant for GET (D-17).

### Established Patterns
- Stable error codes (`validation_failed`, `origin_not_allowed`, `rate_limited`, `storage_unavailable`) and `{ error, fields? }` bodies.
- Frozen env config object in `config.ts`.

### Integration Points
- `registerVolunteer` gains the position membership check before `store`.
- New `GET /positions` route registered in `buildApp`.

</code_context>

<specifics>
## Specific Ideas

- A date cell in the sheet arrives from the drive API as an ISO 8601 UTC timestamp. The researcher should confirm how a date-only Excel cell is converted (UTC midnight vs local midnight shifting the day) before choosing how to reduce it to `YYYY-MM-DD`.
- A text-typed `Deadline` cell arrives as a string; per D-07 that skips the row unless it is empty.

</specifics>

<deferred>
## Deferred Ideas

- Per-locale position text (columns per language or a language column): not needed now, one language as-is (D-03).
- Status/Open column and automatic hiding after the deadline: rejected for now (D-05, D-06).

### Reviewed Todos (not folded)
- `drive-api-sheets-tracer-first`: already satisfied, since drive API Phase 4 is complete; can be moved to completed.
- `drive-api-erasure-for-retention`: belongs to Phase 17.

</deferred>

---

*Phase: 15-open-positions-api*
*Context gathered: 2026-11-30*
