# Phase 15: Open positions API - Research

**Researched:** 2026-11-30
**Domain:** Fastify 5 backend route + drive API read-only sheet endpoint (no new packages)
**Confidence:** HIGH (every external contract was read from the drive API source this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Carried forward from Phase 14
- TDD with Fastify `inject` and a stubbed storage call (P14 D-01).
- Storage API reached at `STORAGE_API_URL` with `Authorization: Bearer STORAGE_API_KEY` (P14 D-05).
- Error bodies are `{ error, fields? }` (P14 D-11); `position` is already a required string of 1-200 chars in the schema (P14 D-12/D-13).

#### Sheet layout
- **D-01:** The sheet's drive API path is env-configured (e.g. `POSITIONS_SHEET_PATH=/v1/<mount>/<folder>/positions.xlsx/<sheet>`), appended to `STORAGE_API_URL`. Added to `backend/src/config.ts` in the existing frozen-object style.
- **D-02:** The backend reads the sheet with the existing `STORAGE_API_KEY`. The drive API config gets the `<mount>:read` grant on that key, and the mount uses `policy: apiKey` (manual config step in the drive API deployment, noted in phase docs).
- **D-03:** The sheet is in one language. Its text is returned as-is for every page locale; there is no `?lang=` and there are no per-locale columns.
- **D-04:** Headers are fixed English names: `Title`, `Description`, `Time commitment`, `Location`, `Deadline`. They are matched ignoring case and surrounding/repeated spaces. If a required column (all except `Deadline`) is missing, the sheet is invalid and treated as unreadable (D-13/D-14).

#### What counts as open
- **D-05:** Every listed row is open. Staff close a position by deleting its row. No status column.
- **D-06:** `Deadline` is display-only. It is served but never enforced; a past deadline does not hide the row or block a submission.
- **D-07:** A row missing any of title, description, time commitment or location, or whose `Deadline` is neither a date nor empty (e.g. "rolling"), is skipped and logged as a warning (row number and reason, no other cell contents needed). Other rows still serve. Fully blank rows are ignored silently.
- **D-08:** Duplicate titles: the first row wins, later duplicates are skipped with a warning, so a title names exactly one position.

#### Position identity
- **D-09:** A submission names its position by **title**. No id column.
- **D-10:** Match is exact, after trimming (titles are trimmed when read from the sheet; the submitted value is trimmed before comparing).
- **D-11:** The stored record keeps `position` as the title only, same record shape as Phase 14. No snapshot of the other columns.
- **D-12:** An unknown or since-removed position returns the existing validation error: `400 { "error": "validation_failed", "fields": { "position": "<message>" } }`, same path as other schema errors, and nothing is stored. (The user picked "422 with field error"; recorded as "same status and shape as existing validation errors", which is 400 in Phase 14's `app.ts`.)

#### Freshness and failure
- **D-13:** No cache in the backend. Every `GET /positions` and every submission reads the sheet through the drive API, which already caches it (5 min TTL by default, ETag-keyed, stale-while-Drive-unreachable). A removed row stops being accepted within the drive API TTL.
- **D-14:** If the sheet can't be read (drive API down or error, timeout, invalid sheet per D-04), `GET /positions` returns `503 { "error": "positions_unavailable" }` and logs the cause. It never answers an empty list for a failure, so Phase 16 keeps its build-time list instead of showing "no open positions" by mistake. An empty valid sheet returns `200` with an empty list.
- **D-15:** If the sheet can't be read during a submission, return `503` and store nothing (like P14 D-07). Submissions are never accepted unchecked.
- **D-16:** Order of checks on POST: the existing origin, body, schema, honeypot and rate-limit checks run first; the position lookup runs only for a request that would otherwise be stored. A honeypot hit still gets its fake `201` without a sheet read.

#### HTTP surface of GET /positions
- **D-17:** `GET /positions` never returns 403 for a missing or other Origin: it is public read data, and Phase 16's build-time fetch sends no Origin. `Access-Control-Allow-Origin` (with `Vary: Origin`) is set only for an allowed origin, so other sites' browsers can't read it.
- **D-18:** `Cache-Control: public, max-age=60` on a `200`. Failures are not cacheable.
- **D-19:** No rate limit on `GET /positions`. The 10/h per-IP limit (P14 D-10) stays on POST only.
- **D-20:** Allowed origins become `https://european-resolve.org` plus an optional comma-separated env list (e.g. `EXTRA_ALLOWED_ORIGINS`), empty by default in production. Both the POST guard and GET CORS use it, so a Cloudflare preview origin (`https://<hash>.european-resolve.pages.dev`) can be allowed while testing Phase 16. Exact origin strings only, no wildcards.

### Claude's Discretion
- Response shape of `GET /positions`; suggested default `{ "positions": [{ "title", "description", "timeCommitment", "location", "deadline" }] }` in sheet order, with `deadline` as `YYYY-MM-DD` or `null`.
- Env var names, route file layout (e.g. `backend/src/positions.ts` next to `volunteer.ts`) and the sheet-read helper in `backend/src/services/storage.ts`.
- How the position check plugs into `registerVolunteer` (e.g. an injected `listPositions` dependency in `buildApp` options, like `storeVolunteer`).
- Exact warning log wording and the field error message text.

### Deferred Ideas (OUT OF SCOPE)
- Per-locale position text (columns per language or a language column): not needed now, one language as-is (D-03).
- Status/Open column and automatic hiding after the deadline: rejected for now (D-05, D-06).

#### Reviewed Todos (not folded)
- `drive-api-sheets-tracer-first`: already satisfied, since drive API Phase 4 is complete; can be moved to completed.
- `drive-api-erasure-for-retention`: belongs to Phase 17.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| POS-01 | `GET /positions` serves title, description, time commitment, location and optional deadline from `positions.xlsx` | Drive API sheet contract (below), `readSheet` helper mirroring `createRecord`, `parsePositions` (header normalization, row skipping, deadline reduction), `GET /positions` route with CORS/Cache-Control |
| POS-02 | A submission must name exactly one currently listed position; any other is rejected | Position check in the POST handler after all existing hooks (D-16), exact trimmed match, `400 validation_failed` with `fields.position`, `503 positions_unavailable` when the sheet can't be read |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- TypeScript strict, double quotes, semicolons, arrow functions, named exports, no barrel files.
- `import type { ... }` for types; relative imports with `.js` suffix in `backend/` (NodeNext; see `app.ts:2-4`).
- Error handling: graceful degradation, `AbortSignal.timeout` for network calls (backend already uses `AbortSignal.timeout(5000)`).
- GDPR / data minimization: logs carry row number and reason only (D-07); never echo submitted values in error bodies (Phase 14 test `res.body).not.toContain("olena@example.org")` sets the precedent).
- No em dash in user-facing copy (applies to any message strings; error codes are not prose).
- GSD workflow: edits happen through `/gsd-execute-phase`.
- Backend-only phase; may merge to `main` when done (STATE.md: "Phases 14 and 15 are backend-only and may merge to `main` as they finish").

## Summary

No new dependency is needed. The phase is three small pieces in the existing Fastify app: a `readSheet` fetch helper next to `createRecord`, a pure `parsePositions(rows, log)` that turns the drive API's sheet rows into positions, and a `GET /positions` route plus a membership check at the top of the existing POST handler. Both routes call the same injected reader on every request (D-13), so tests stub one function the same way they stub `storeVolunteer` today.

The drive API contract is simpler than CONTEXT.md expected on dates: a date-only Excel cell already arrives as `"YYYY-MM-DD"` (the drive API formats it from the UTC fields of ExcelJS's Date, which encodes the Excel serial as UTC midnight, so no day shift). A cell whose number format carries a time arrives as a full `toISOString()` instant, whose first 10 characters are still the sheet's wall-clock date. So the backend reduces a deadline with a regex test plus `slice(0, 10)`, and must never run it through `new Date()` + local formatting. A text-typed cell arrives as a plain string (possibly `""` or whitespace), an empty cell as `null`, and every header key is present on every row.

The biggest planning risk is not the new code but the existing tests: `buildApp` is called without a positions reader in `setup()` and in five client-IP tests, the end-to-end POST test mocks `fetch` with a single response, and the "every field at its maximum" test posts `position: "p".repeat(200)`. Once the POST handler reads the sheet, all of those must get a reader stub (or a routed fetch mock) in the same commit that turns the check on, or ~30 existing tests go red for the wrong reason.

**Primary recommendation:** Inject a raw `readPositions: () => Promise<unknown[]>` into `buildApp` (default: `readSheet(config.storage, config.storage.positionsPath)`), parse with `parsePositions(rows, request.log)` inside both routes, and update `setup()` to stub it with a row whose `Title` is `valid.position`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Read `positions.xlsx` and cache it | Drive API (external) | — | Drive API owns Drive access, ETag cache, TTL, stale-while-unreachable (D-13) |
| Fetch the sheet JSON with Bearer key | API / Backend (`services/storage.ts`) | — | Same pattern and secret as `createRecord` |
| Turn rows into positions (headers, skipping, deadline) | API / Backend (`positions.ts`) | — | Business rules D-04..D-08 live in this repo |
| Serve `GET /positions` + CORS + Cache-Control | API / Backend | CDN (browser cache only, `max-age=60`) | Public read data, Phase 16 consumes at build and in browser |
| Reject unlisted position on POST | API / Backend (`volunteer.ts` handler) | — | Trust boundary; client list is never trusted |
| Show positions / "none open" | Browser / static page | — | Phase 16, out of scope |

## Standard Stack

### Core (already installed; nothing to add)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| fastify | 5.12.8 [VERIFIED: backend/node_modules/fastify/package.json] | Routes, hooks, `inject` tests | Already the app framework |
| vitest | 4.1.11 [VERIFIED: backend/node_modules/vitest/package.json] | Tests | Already the test runner |
| Node global `fetch` + `AbortSignal.timeout` | Node v26.0.0 [VERIFIED: `node --version`; Dockerfile `FROM node:26-slim`] | Sheet read | Same as `createRecord` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-written CORS hook | `@fastify/cors` | Not installed; the existing code already hand-sets two headers for POST. Adding a plugin for one GET route is more config than code. Stay with the hook. |
| Backend in-memory cache | — | Rejected by D-13. |

**Installation:** none.

## Package Legitimacy Audit

No external packages are installed in this phase. **Packages removed:** none. **Packages flagged:** none.

## Drive API Sheet Contract (external repo, read this session)

`GET {STORAGE_API_URL}/v1/{mount}/{folder…}/positions.xlsx/{sheet}` with `Authorization: Bearer <key>`.

**Success `200`** body [VERIFIED: mailbox-org-drive-rest-api/src/content/routes.ts:303-308]:
```ts
	const body = {
		name: sheet.name,
		rowCount: sheet.rowCount,
		items: sheet.items,
		nextCursor: null,
	};
```
`items` is one object per sheet row from row 2 to the last row with data; interior blank rows are included (as all-`null` objects), trailing blank rows are dropped [VERIFIED: src/content/xlsx-read.ts:106-123: `for (let r = sheet.rowCount; r >= 2; r--) { if (rowHasData(...)) { lastDataRow = r; break; } }` then `for (let r = 2; r <= lastDataRow; r++) { ... rows.push(flat); }`]. So **sheet row number = item index + 2**. Array-join only touches sheets whose first headers are `id`, `index` [VERIFIED: src/content/array-join.ts:8-10 `return sheet.keys[0] === "id" && sheet.keys[1] === "index";`], so a `Title`-first sheet is untouched.

**Header keys** [VERIFIED: src/content/headers.ts:14-41]: `String(cell).trim()`; an empty header becomes its column letter (`columnLetter(c + 1)`); a repeated header gets `_2`, `_3`. Internal repeated spaces and case are **not** normalized, so `"Time  commitment"` and `"time commitment"` arrive as-is. The backend normalizes with `key.trim().replace(/\s+/g, " ").toLowerCase()` (D-04). A header containing `.` is treated as a nested path and an empty segment or a path conflict makes the sheet an error (headers.ts:48-73).

**Cell values** [VERIFIED: src/content/xlsx-read.ts:11-71]:
| Cell | Arrives as |
|------|-----------|
| Empty | `null` |
| Text (incl. a text cell containing `"2026-12-15"`, `"rolling"`, `""` or `"  "`) | `string`, not trimmed (`case ExcelJS.ValueType.String: ... return String(value);`) |
| Number / boolean | `number` / `boolean` |
| Date with a date-only number format | `"YYYY-MM-DD"` built from `getUTCFullYear/Month/Date` (lines 20-25) |
| Date whose number format has hours (`/\bh{1,2}[:_\s]|h{1,2}:m|am\/pm/i`) | `value.toISOString()` e.g. `"2026-01-02T10:30:00.000Z"` |
| Formula | its cached result (date formatted as above) |
| Rich text / hyperlink | plain text |

Drive API unit test proving the date forms [VERIFIED: test/unit/content-xlsx.test.ts:76-90]: a cell `new Date("2026-01-02T00:00:00.000Z")` with `numFmt = "yyyy-mm-dd"` reads as `"2026-01-02"`; `new Date("2026-01-02T10:30:00.000Z")` with `"yyyy-mm-dd hh:mm:ss"` reads as `"2026-01-02T10:30:00.000Z"`.

**Date conclusion:** ExcelJS converts the timezone-less Excel serial to a Date at UTC, and the drive API reads UTC fields, so there is no local-midnight day shift. The backend keeps the first 10 characters of a string matching `/^\d{4}-\d{2}-\d{2}(T|$)/` and must not reformat via `new Date()` / `toLocaleDateString()` (that is what would shift the day). [VERIFIED: code + test above] The note in drive API 04-CONTEXT D-12 ("Dates become ISO 8601 UTC strings") predates plan 04-05, which added the date-only form (commit `71a074f feat(04-05): parse workbook headers and native cell types`).

**Error statuses** (backend treats every non-200 as "unreadable"):
| Status | Cause | Source |
|--------|-------|--------|
| 401 | missing/invalid key | [VERIFIED: src/auth/api-keys.ts:87-90] |
| 403 | key lacks `{mount}:read` (`if (!key.grants.has(\`${collection}:${operation}\`))`) | [VERIFIED: src/auth/api-keys.ts:92-93] |
| 404 | bad path, sheet name not found, or that sheet has an error (`if (sheet === undefined \|\| sheet.error !== undefined) return reject(reply, 404)`) | [VERIFIED: src/content/routes.ts:299-302] |
| 500 | workbook parse failed, **or any sheet in the workbook has an error** (`const failed = items.some((item) => "error" in item)`) | [VERIFIED: routes.ts:271-277, xlsx-read.ts:171] |
| 502 / 503 | Drive error / Drive unavailable with no stale copy | [VERIFIED: src/content/problem.ts] |
| 304 | only if `If-None-Match` is sent; the backend never sends it | [VERIFIED: routes.ts:72-74] |

**Origin:** the drive API content `originGuard` lets a request with no `Origin` header through [VERIFIED: src/collections/hardening.ts:10-16 `if (origin === undefined || allowed.has(origin)) return;`]. Node 26 `fetch` sends no `Origin` on GET or POST [VERIFIED: probe in this session printed `GET has origin: false` / `POST has origin: false` on v26.0.0].

**Auth guard:** `policy === "apiKey" ? requireGrant(keyStore, name, "read") : anonymousRateLimit(...)` [VERIFIED: src/content/routes.ts:345-348], so an `apiKey` mount has no per-IP rate limit on the backend's calls. Grant string is `<mount>:read` (README: `policy: anonymous   # or apiKey (needs grant content:read)`).

## Existing Code: exact seams

`buildApp` options today [VERIFIED: backend/src/app.ts:13-17]:
```ts
export const buildApp = (opts: {
  logger?: boolean;
  storeVolunteer?: StoreVolunteer;
  trustProxy?: string | false;
} = {}) => {
```
and wiring [app.ts:54-59]: `registerVolunteer(app, opts.storeVolunteer ?? ((record) => createRecord(config.storage, "volunteer-applications", record)));`

POST route [VERIFIED: backend/src/volunteer.ts:133-154]: `onRequest: [originGuard, limit]`, `preValidation: honeypot`, `schema: { body: volunteerBody }`, then the handler strips `website` and calls `store(record)`; a throw gives `503 { error: "storage_unavailable" }`. **The position check goes in the handler, before `store`.** That placement satisfies D-16 by construction: origin (403), rate limit (429), body parse (400/413/415), honeypot (fake 201, in preValidation so before schema) and schema (400) have all already run.

Origin guard today is a constant [VERIFIED: volunteer.ts:8 `const ALLOWED_ORIGIN = "https://european-resolve.org";` and lines 14-18 send 403 `{ error: "origin_not_allowed" }`, else set `access-control-allow-origin` and `vary: Origin`]. It becomes a factory over a `Set` of allowed origins.

Validation error body today [VERIFIED: app.ts:34-40]: `{ error: "validation_failed", fields: { [field]: e.keyword } }` with status 400. Field values are AJV keyword names (`"required"`, `"minLength"`, `"pattern"`, `"enum"`, ...). Use `fields: { position: "enum" }` for an unlisted position: same vocabulary a client already gets for a bad `languages` item.

Config style [VERIFIED: backend/src/config.ts:24-31]:
```ts
  storage: {
    url: process.env.STORAGE_API_URL ?? "",
    apiKey: process.env.STORAGE_API_KEY ?? "",
  },
  http: {
    trustProxy: process.env.TRUST_PROXY || (false as const),
  },
```
Startup check [VERIFIED: backend/src/server.ts:5-7]: `if (!config.storage.url || !config.storage.apiKey) { throw new Error("STORAGE_API_URL and STORAGE_API_KEY are required"); }`. Extend it to `POSITIONS_SHEET_PATH` (without it every POST would 503).

## Architecture Patterns

### Data flow
```
GET /positions ──► corsRead hook (ACAO only for allowed origin, Vary: Origin) ──► handler
                                                                                  │
POST /volunteer-applications ──► originGuard ─► rateLimit ─► body parse ─► honeypot ─► schema ─► handler
                                   (403)        (429)        (400/413/415) (fake 201)  (400)       │
                                                                                                   ▼
                                       readPositions() ── fetch Bearer, 5 s timeout ──► drive API sheet JSON
                                            │ throw / non-200 / bad shape                    (cached 5 min)
                                            ▼
                                  parsePositions(items, log) ── missing required column ─► throw
                                            │ warn+skip bad rows, silent skip blank rows, dedupe titles
                                            ▼
                     GET: 200 { positions } + Cache-Control public, max-age=60   | failure: 503 positions_unavailable, no-store
                     POST: trimmed position ∈ titles ? store({...record, position: title}) → 201
                                                     : 400 { validation_failed, fields: { position: "enum" } }
                           sheet failure: 503 positions_unavailable, nothing stored
```

### File layout
```
backend/src/
├── services/storage.ts   # + readSheet(storage, path): Promise<unknown[]>
├── positions.ts          # NEW: Position type, parsePositions, registerPositions (GET route + CORS hook)
├── volunteer.ts          # originGuard(allowed), handler gains the position check
├── app.ts                # buildApp opts: readPositions?, allowedOrigins?
├── config.ts             # storage.positionsPath, http.allowedOrigins
└── server.ts             # require POSITIONS_SHEET_PATH
```
Tests: `services/storage.test.ts` (+readSheet), `positions.test.ts` (NEW: parse unit tests + GET route), `volunteer.test.ts` (position check, fixture updates).

### Pattern 1: `readSheet` mirrors `createRecord`
```ts
// Source: backend/src/services/storage.ts createRecord pattern
export const readSheet = async (
  storage: { url: string; apiKey: string },
  path: string,
): Promise<unknown[]> => {
  const res = await fetch(`${storage.url}${path}`, {
    headers: { authorization: `Bearer ${storage.apiKey}` },
    signal: AbortSignal.timeout(5000),
  });
  if (res.status !== 200) {
    throw new Error(`sheet read returned ${res.status}`);
  }
  const body = (await res.json()) as { items?: unknown };
  if (!Array.isArray(body.items)) {
    throw new Error("sheet read returned no items");
  }
  return body.items;
};
```

### Pattern 2: `parsePositions` (pure, logger passed in)
```ts
export type Position = {
  title: string;
  description: string;
  timeCommitment: string;
  location: string;
  deadline: string | null;
};

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
const text = (v: unknown) => String(v ?? "").trim();
const COLUMNS = { title: "title", description: "description", timeCommitment: "time commitment", location: "location" } as const;

export const parsePositions = (
  rows: unknown[],
  log: { warn: (msg: string) => void },
): Position[] => {
  // throw for a missing required column only when there are rows to read headers from
  ...
};
```
Rules, in this order per row (row number = index + 2):
1. Row is not a plain object → throw (bad response shape, treat as unreadable).
2. Every value `null` or whitespace-only string → skip silently (D-07 blank row).
3. Any required text column empty after `text()` → `log.warn("positions row N skipped: missing <column>")`, skip.
4. Deadline: `null` or whitespace string → `null`; string matching `/^\d{4}-\d{2}-\d{2}(T|$)/` → `slice(0, 10)`; anything else (number, boolean, other text) → warn "invalid deadline", skip.
5. Title already seen → warn "duplicate title", skip (D-08).

Header lookup: build `Map<normalizedKey, rawKey>` from `Object.keys(rows[0])` (every key is on every row per drive API D-12); missing required column → throw. With zero rows, headers can't be checked: return `[]` (empty valid sheet, D-14). The warn signature `(msg: string) => void` is satisfied by `request.log.warn` (pino accepts a string first arg); with `logger: false` in tests it's a no-op, so unit-test the warnings with a `vi.fn()` passed directly.

### Pattern 3: GET route with read-only CORS
```ts
export const registerPositions = (
  app: FastifyInstance,
  listPositions: (log: FastifyBaseLogger) => Promise<Position[]>,
  allowed: ReadonlySet<string>,
): void => {
  app.get(
    "/positions",
    {
      onRequest: async (request, reply) => {
        reply.header("vary", "Origin");
        const origin = request.headers.origin;
        if (origin !== undefined && allowed.has(origin)) {
          reply.header("access-control-allow-origin", origin);
        }
      },
    },
    async (request, reply) => {
      try {
        const positions = await listPositions(request.log);
        return reply.header("cache-control", "public, max-age=60").send({ positions });
      } catch (err) {
        request.log.error({ err }, "positions read failed");
        return reply.code(503).header("cache-control", "no-store").send({ error: "positions_unavailable" });
      }
    },
  );
};
```
`Vary: Origin` is set on every response, not only allowed ones (see Pitfall 4). No OPTIONS route: a plain `fetch(url)` GET is a CORS simple request and never preflights.

### Pattern 4: POST check (in the existing handler)
```ts
const { website: _website, ...record } = body;
let titles: Set<string>;
try {
  titles = new Set((await listPositions(request.log)).map((p) => p.title));
} catch (err) {
  request.log.error({ err }, "positions read failed");
  return reply.code(503).send({ error: "positions_unavailable" });
}
const position = (record.position as string).trim();
if (!titles.has(position)) {
  return reply.code(400).send({ error: "validation_failed", fields: { position: "enum" } });
}
try {
  const id = await store({ ...record, position });
  ...
```
Store the trimmed title (D-10/D-11); for an already-trimmed submission the stored record is unchanged, so existing `toHaveBeenCalledWith(valid)` assertions hold.

### Pattern 5: allowed origins
`config.http.allowedOrigins = ["https://european-resolve.org", ...(process.env.EXTRA_ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean)]`. `buildApp` takes `allowedOrigins?: string[]` (default `config.http.allowedOrigins`), builds one `Set`, passes it to `registerVolunteer` (factory `originGuard(allowed)`, which echoes the request origin instead of the constant) and to `registerPositions`. Tests inject `allowedOrigins` directly; one config test uses the existing `vi.stubEnv` + `vi.resetModules()` + dynamic import pattern (volunteer.test.ts:90-108).

### Anti-Patterns to Avoid
- **Converting the deadline through `Date`:** `new Date("2026-12-15").toLocaleDateString()` or local getters can shift a day. Keep the string.
- **Returning `{ positions: [] }` on failure:** violates D-14; Phase 16 would show "no open positions".
- **Checking the position in a hook or schema:** a hook before the honeypot breaks D-16 (honeypot must not read the sheet); a dynamic schema `enum` can't change per request.
- **Building a regex from sheet titles:** exact `Set.has` only.
- **Logging cell contents or the submitted position:** D-07 wants row number and reason only.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Sheet caching / freshness | backend memory cache, ETag handling | drive API cache (D-13) | Already ETag-keyed with stale-while-unreachable |
| xlsx parsing | any xlsx library in the backend | drive API sheet JSON | Single parse site lives in the drive API |
| Validation error rendering | a new error shape | `{ error: "validation_failed", fields }` as in `app.ts` | Same contract the form will map |

## Common Pitfalls

### Pitfall 1: Existing tests break when the POST handler starts reading the sheet
**What goes wrong:** `setup()` (volunteer.test.ts:18-23), five `buildApp({ storeVolunteer, trustProxy })` calls (lines 803-911), and the end-to-end test at lines 90-125 have no reader; the default reader hits `fetch` with `POSITIONS_SHEET_PATH` unset, so the POST returns 503.
**How to avoid:** In the same task that wires the check, give `setup()` a default `readPositions` stub returning rows titled `valid.position` and `"p".repeat(200)` (the "accepts every field at its maximum" test at line 419 posts `position: repeat("p", 200)`), pass it in the five client-IP tests, and change the end-to-end test to stub `POSITIONS_SHEET_PATH` and route `fetchMock` by method/URL (GET sheet returns `{ name, rowCount, items, nextCursor: null }`, POST returns the record), expecting 2 calls and `Bearer test-key` on both. That test is also the only proof the default wiring uses the config path and key (D-01, D-02).
**Warning signs:** baseline is 97 passing tests (run this session); any drop other than intended RED tests means a fixture was missed.

### Pitfall 2: One broken sheet breaks the whole workbook
**What goes wrong:** the drive API returns 500 for every sheet when any sheet of `positions.xlsx` has a header error (`failed = items.some(...)`), and 404 for a misspelled sheet name.
**How to avoid:** runbook note: keep `positions.xlsx` to one sheet, headers in row 1, no `.` in headers, and set `POSITIONS_SHEET_PATH` to that sheet's exact name (percent-encode spaces, `#` or `?`).

### Pitfall 3: Text cells are not trimmed and may be whitespace
**What goes wrong:** a cell with `"  "` arrives as `"  "`, not `null`; a title `" Event volunteer"` would never match.
**How to avoid:** `String(v ?? "").trim()` on every text column; treat whitespace-only as empty for both "missing" and "blank row".

### Pitfall 4: Public cache without `Vary: Origin` on every response
**What goes wrong:** with `Cache-Control: public, max-age=60`, a browser that first loaded `/positions` without `Origin` (direct visit) may reuse that response (no ACAO) for the page's CORS fetch, which then fails.
**How to avoid:** set `Vary: Origin` on every `GET /positions` response; set ACAO only for an allowed origin (D-17 unchanged).

### Pitfall 5: Trailing slash in `STORAGE_API_URL`
Phase 14 review WR-02 (open) [VERIFIED: 14-REVIEW.md:54-64]: `${storage.url}/v1/...` makes `//v1`. `readSheet` concatenates the same base. Optional one-line fix `storage.url.replace(/\/+$/, "")` in both helpers; not required by this phase.

### Pitfall 6: Header check with zero data rows
With only the header row, `items` is `[]` and the column names are invisible. Returning `[]` is correct (D-14 empty valid sheet). Do not invent a second request to check headers.

## Runtime / Deployment State (manual steps, not code)

| Item | Action |
|------|--------|
| Drive API `config.yaml` | Mount for the positions folder with `mode: read`, `policy: apiKey`; add `<mount>:read` to the backend key's `grants` (D-02). Human step in the drive API deployment. |
| Backend env | `POSITIONS_SHEET_PATH=/v1/<mount>/<folder>/positions.xlsx/<sheet>`; optional `EXTRA_ALLOWED_ORIGINS` (empty in production). |
| `backend/.env.example` | Add both vars; its comment `# Grant volunteer-applications:create only` [VERIFIED: backend/.env.example:26] must also mention `<mount>:read`. |
| `positions.xlsx` on Drive | Exists with headers `Title`, `Description`, `Time commitment`, `Location`, `Deadline` in row 1. |

## Code Examples
See Patterns 1-5. All values in them come from files read this session (quoted above) except the new names `readSheet`, `parsePositions`, `registerPositions`, `readPositions`, `POSITIONS_SHEET_PATH`, `EXTRA_ALLOWED_ORIGINS`, `positions_unavailable` (from CONTEXT D-14) and the field value `"enum"`, which are proposals.

## State of the Art
| Old | Current | Impact |
|-----|---------|--------|
| Drive API 04-CONTEXT D-12: dates as ISO 8601 UTC | Plan 04-05 code: date-only cells as `YYYY-MM-DD`, time-bearing as ISO instant | Backend must accept both; `slice(0, 10)` is correct for both |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `fields.position` value `"enum"` is an acceptable message (CONTEXT left wording open) | Pattern 4 | Cosmetic; Phase 16 maps it |
| A2 | POST sheet failure uses `positions_unavailable` (D-15 fixes only the 503) | Pattern 4 | Cosmetic; client treats any 503 alike |
| A3 | `Vary: Origin` on every GET response is within D-17's intent | Pitfall 4 | If rejected, minor browser-cache CORS flake for 60 s |
| A4 | Staff enter deadlines as real Excel dates; a text `"2026-12-15"` is also accepted, a text `"15/12/2026"` is skipped with a warning | Pattern 2 | A staff-typed text date in another format silently drops a row (logged) |
| A5 | Accepting any `YYYY-MM-DD`-shaped text without calendar validation is fine (`2026-02-30` text would pass) | Pattern 2 | Display-only field (D-06); low |

## Open Questions (RESOLVED)
None blocking. A1-A3 are discretion items the planner can lock.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | backend tests | yes | v26.0.0 | — |
| backend `node_modules` | tests | yes | fastify 5.12.8, vitest 4.1.11 | — |
| Drive API (live) | manual smoke only | not probed | — | All automated tests stub `fetch` / the reader |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.11, `environment: "node"`, include `src/**/*.test.ts` [VERIFIED: backend/vitest.config.ts] |
| Quick run | `npm --prefix backend test -- src/positions.test.ts src/volunteer.test.ts src/services/storage.test.ts` |
| Full suite | `npm --prefix backend run typecheck && npm --prefix backend test` |
| Baseline | 7 files, 97 tests passing, typecheck clean (run 2026-11-30) |

### Phase Requirements → Test Map
| Req / Decision | Behavior | Type | Command | File |
|---|---|---|---|---|
| POS-01, D-01, D-02 | `readSheet` GETs `${url}${path}` with `Bearer`, AbortSignal, returns `items`; throws on each of 401/403/404/500/502/503, on non-JSON, on missing `items` | unit | `npm --prefix backend test -- src/services/storage.test.ts` | ❌ add to existing file |
| POS-01, D-04 | headers matched case/space-insensitively (`" time  COMMITMENT "`); missing `Location` throws; missing `Deadline` gives `deadline: null`; extra columns ignored | unit | `npm --prefix backend test -- src/positions.test.ts` | ❌ Wave 0 new file |
| D-07 | blank/whitespace row skipped silently (warn not called); missing title/description/time/location skipped with warn naming row N; `"rolling"`, number, boolean deadline skipped with warn; `"2026-12-15"` and `"2026-12-15T10:30:00.000Z"` both give `"2026-12-15"`; whitespace deadline gives `null`; warn text contains no cell content | unit | same | ❌ |
| D-08 | duplicate title (after trim): first row kept, warn on later | unit | same | ❌ |
| POS-01, D-13 | `GET /positions` returns `{ positions }` in sheet order; reader stub changing between two calls changes the response (add/remove row); reader called once per request | integration (inject) | same | ❌ |
| D-14 | reader throws / header missing → 503 `{ error: "positions_unavailable" }`, `cache-control: no-store`; zero rows → 200 `{ positions: [] }` | integration | same | ❌ |
| D-17, D-20 | no Origin → 200 no ACAO; other origin → 200 no ACAO; allowed origin and an injected extra origin → ACAO echoes it; `Vary: Origin` present | integration | same | ❌ |
| D-18, D-19 | 200 has `cache-control: public, max-age=60`; 15 GETs from one IP all 200 | integration | same | ❌ |
| POS-02 | listed title stored once with `position` = title; `" Event volunteer "` stored as `"Event volunteer"` | integration | `npm --prefix backend test -- src/volunteer.test.ts` | ❌ add |
| POS-02, SC3 | unknown title, title removed between two calls, `"A, B"`, wrong case → 400 `{ error: "validation_failed", fields: { position: "enum" } }`, store not called, body does not echo the value; array/missing position still 400 via schema | integration | same | ❌ |
| D-15 | reader throws on POST → 503 `positions_unavailable`, store not called | integration | same | ❌ |
| D-16 | honeypot hit, schema-invalid body, 403 origin, 429 → reader not called | integration | same | ❌ |
| D-20 | POST from injected extra origin passes guard; config parses `EXTRA_ALLOWED_ORIGINS=" https://a.pages.dev, ,https://b.pages.dev"` into the base origin plus two | integration / config | same | ❌ |
| D-01, D-02 end-to-end | default wiring: env `STORAGE_API_URL`, `STORAGE_API_KEY`, `POSITIONS_SHEET_PATH`; fetchMock routed by method; 2 calls, sheet URL = url + path, both Bearer | integration | same (rewrite of test at lines 90-125) | ✅ update |

### Sampling Rate
- Per task commit: quick run command above.
- Per wave merge / phase gate: full suite (typecheck + all tests) green before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `backend/src/positions.test.ts` (new): parse unit tests + GET route tests.
- [ ] `volunteer.test.ts` fixture update (Pitfall 1) lands in the same commit as the GREEN that enables the POST check, otherwise the RED commit for POS-02 also reds ~30 unrelated tests. Recommended order: first commit adds the `readPositions` option and the `setup()` stub (all 97 still green), then RED/GREEN for the check.
- No framework install needed.

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes (service-to-service) | Existing Bearer `STORAGE_API_KEY`, least privilege: add only `<mount>:read` |
| V4 Access Control | yes | Exact-match origin `Set` for POST guard and GET ACAO; no wildcards (D-20) |
| V5 Input Validation | yes | Schema first, then exact trimmed `Set.has` against server-read titles; drive API response shape checked (`items` array, rows are objects) |
| V7 Logging | yes | Warnings carry row number + reason only; errors log the cause, never the submitted body |
| V6 Cryptography | no | — |

| Threat | STRIDE | Mitigation |
|---|---|---|
| Submitting an invented position (bypass the list) | Tampering | Server-side membership check on every POST |
| Accepting submissions while the list is unknown | Tampering | 503, nothing stored (D-15) |
| Other sites reading positions in browsers | Information disclosure | ACAO only for allowed origins (data is public anyway) |
| Hammering `GET /positions` to load the drive API | DoS | Accepted (D-19); drive API answers from its cache within TTL, browser caches 60 s |
| SSRF via path | Tampering | Path is env-only, never request-derived |

## Sources

### Primary (HIGH)
- `~/dev/github/ziohimself/mailbox-org-drive-rest-api/src/content/xlsx-read.ts`, `headers.ts`, `routes.ts`, `problem.ts`, `array-join.ts`, `address.ts`, `src/collections/hardening.ts`, `src/auth/api-keys.ts`, `test/unit/content-xlsx.test.ts`, `README.md`, `.planning/phases/04-read-only-content/04-CONTEXT.md` (read this session)
- `backend/src/app.ts`, `volunteer.ts`, `config.ts`, `server.ts`, `services/storage.ts`, their tests, `.env.example`, `vitest.config.ts`, `Dockerfile` (read this session)
- `.planning/phases/14-volunteer-submission-route/14-REVIEW.md`, `14-VERIFICATION.md`, `14-VALIDATION.md`
- Node fetch Origin probe (scratchpad script, output quoted above)

No web or Context7 lookups: the phase adds no library and every contract is in source code read this session.

## Metadata
**Confidence breakdown:**
- Standard stack: HIGH (no changes, versions read from node_modules)
- Drive API contract: HIGH (source + unit test read)
- Architecture: HIGH (seams read; design is the smallest that meets D-01..D-20)
- Pitfalls: HIGH for test-fixture breakage (traced line by line), MEDIUM for Vary/cache behavior

**Research date:** 2026-11-30
**Valid until:** 2026-12-30, or until the drive API changes `src/content/xlsx-read.ts` / `routes.ts`
