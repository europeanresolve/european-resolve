# Phase 18: Activities and campaigns API - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 15 (new + modified)
**Analogs found:** 14 / 15

All paths are relative to repo root; all analogs are git-tracked under `backend/src/`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `backend/src/sheetRows.ts` (new) | utility | transform | `backend/src/positions.ts` lines 19-99 (moved verbatim) | exact (extraction) |
| `backend/src/positions.ts` (modify) | route + parser | request-response | itself: import helpers from `sheetRows.ts` | exact |
| `backend/src/campaigns.ts` (new) | route + parser | request-response, transform | `backend/src/positions.ts` | exact |
| `backend/src/activities.ts` (new) | route + parser (list + `:slug` detail) | request-response, transform | `backend/src/positions.ts` | exact (list), role-match (detail + body) |
| `backend/src/allowedOriginCors.ts` (modify) | middleware | request-response | itself + `backend/src/volunteer.ts` lines 3-14 | exact |
| `backend/src/volunteer.ts` (modify) | route guard | request-response | itself lines 11-14, 119-126 | exact |
| `backend/src/services/storage.ts` (modify: `readSheet` nextCursor assert, new `readDocument`) | service | file-I/O over HTTP | `readSheet` lines 27-47 | exact |
| `backend/src/config.ts` (modify) | config | n/a | `storage` / `http` blocks lines 24-39 | exact |
| `backend/src/app.ts` (modify) | composition root | n/a | lines 14-20, 58-71 | exact |
| `backend/src/fixtures/work.ts` (new) | test fixture | n/a | inline row constants in `backend/src/positions.test.ts` lines 7-23 | role-match (no TS fixture file exists yet) |
| `backend/src/campaigns.test.ts` (new) | test | request-response | `backend/src/positions.test.ts` | exact |
| `backend/src/activities.test.ts` (new) | test | request-response | `backend/src/positions.test.ts` | exact |
| `backend/src/allowedOriginCors.test.ts` (new) | test | unit | `backend/src/positions.test.ts` lines 408-496 (CORS block) | role-match |
| `backend/src/services/storage.test.ts` (modify) | test | unit | itself lines 1-45 | exact |
| `backend/.env.example` (modify) | config doc | n/a | lines 25-40 | exact |
| `backend/docs/work-content-guide.md` (new) | doc | n/a | `backend/docs/dmarc-reports.md` (location only) | none for content |

## Pattern Assignments

### `backend/src/sheetRows.ts` (utility, transform)

**Analog:** `backend/src/positions.ts` lines 19-99. Move these, export them, do not rewrite:
- `normalizeHeader` (19-20), `isPlainObject` (22-23), `isBlankRow` (25-28), `isValidDateOnly` (30-44), `readRequiredString` (46-62), `readOptionalString` (64-83), `buildHeaderMap` (85-99).
- `buildHeaderMap` currently throws `"positions sheet invalid row"`; take a sheet name param (or a generic message) so campaigns/activities log the right tab.
- Lift the deadline block (`positions.ts` 175-194) into `readCalendarDate(row, key)` returning `{ok, value: string|null}`; that is the SRC-07 "slice first 10 chars + isValidDateOnly" pattern:
```ts
} else if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}(T|$)/.test(raw)) {
  const dateOnly = raw.slice(0, 10);
  if (!isValidDateOnly(dateOnly)) { /* skip row */ }
```
- New small helpers named in RESEARCH (`isValidSlug`, `isHttpUrl`, checkbox reader for D-04: `true` or `"yes"`) belong here too.

Existing `positions.test.ts` must still pass unchanged after the move (regression check).

---

### `backend/src/campaigns.ts` / `backend/src/activities.ts` (route + parser)

**Analog:** `backend/src/positions.ts`

**Imports** (lines 1-7):
```ts
import type { FastifyBaseLogger, FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { applyAllowedOriginCors } from "./allowedOriginCors.js";
```
(`.js` suffix on relative imports; add `from "./sheetRows.js"`.)

**Types + injected reader** (lines 9-17): exported display type with `string | null` optionals, and `export type ReadPositions = () => Promise<unknown[]>;`. New: `ReadWorkSheet = (tab: string) => Promise<unknown[]>`, `ReadActivityBody = (slug: string) => Promise<string | null>` (null = 404, D-07; throw = D-08 503).

**Parser skeleton** (lines 100-211):
```ts
export const parsePositions = (rows: unknown[], log: Pick<FastifyBaseLogger, "warn">): Position[] => {
  if (rows.length === 0) return [];
  const headerMap = buildHeaderMap(rows);
  const required = ["title", "description", "location"] as const;
  for (const name of required) {
    if (!headerMap.has(name)) throw new Error(`positions sheet missing column ${name}`);
  }
  const seenTitles = new Set<string>();
  for (let index = 0; index < rows.length; index++) {
    const rowNum = index + 2;
    const row = rows[index];
    if (!isPlainObject(row)) throw new Error("positions sheet invalid row");
    if (isBlankRow(row)) continue;
    const titleRead = readRequiredString(row, headerMap.get("title")!);
    if (!titleRead.ok) {
      log.warn(`positions row ${rowNum} skipped: ${titleRead.reason === "missing" ? "missing title" : "invalid title type"}`);
      continue;
    }
    ...
    if (seenTitles.has(title)) { log.warn(`positions row ${rowNum} skipped: duplicate title`); continue; }
    seenTitles.add(title);
    positions.push({ title, description, timeCommitment, location, deadline }); // explicit fields, never spread the row
  }
```
Apply: missing column = throw (-> 503); bad row = `log.warn("<tab> row N skipped: <reason>")` + `continue`; dedupe on slug, first wins. Activities add: category outside the four (D-22) skip, empty `opsec_checked` skip on every activity (SRC-06, D-25), unknown/unpublished campaign skip (D-05); only the nine D-24 columns are read, and `published`/`opsec_checked` are never in output (D-04). Campaign stats: skip rows with unknown/unpublished campaign slug (D-02).

**Route + error handling** (lines 213-242), copy per route (`/campaigns`, `/activities`, `/activities/:slug`):
```ts
app.get("/positions", {
  onRequest: async (request, reply) => {
    applyAllowedOriginCors(request, reply, allowed, "reflect-if-allowed");
  },
}, async (request, reply) => {
  try {
    const rows = await readPositions();
    const positions = parsePositions(rows, request.log);
    return reply.header("cache-control", "public, max-age=60").send({ positions });
  } catch (err) {
    request.log.error({ err }, "positions read failed");
    return reply.header("cache-control", "no-store").code(503).send({ error: "positions_unavailable" });
  }
});
```
Detail route: unknown slug -> `404 { error: "activity_not_found" }` with `no-store`; validate `:slug` with the shared slug helper before any storage call (never build a path from unchecked input). `allowed` param becomes the shared origin predicate (see below).

---

### `backend/src/allowedOriginCors.ts` + `backend/src/volunteer.ts` (middleware)

**Analog:** `backend/src/allowedOriginCors.ts` lines 6-24 (whole file). Change `allowed: ReadonlySet<string>` to a predicate `(origin: string) => boolean` and replace `allowed.has(origin)` in both branches (lines 15, 21). Add `makeOriginCheck(exact: readonly string[], previewSuffix: string)` per RESEARCH Pattern 6: exact set OR `https://<one DNS label>.<suffix>`; empty suffix = off (D-10/D-11).

Volunteer guard caller (`volunteer.ts` lines 11-14) keeps its shape:
```ts
(allowed: ReadonlySet<string>) => ...
  if (!applyAllowedOriginCors(request, reply, allowed, "require-allowed")) {
    return reply.code(403).send({ error: "origin_not_allowed" });
```
Only the `allowed` type changes (lines 11, 123). Same object passed to every route from `app.ts` (D-12).

---

### `backend/src/services/storage.ts` (service, file-I/O)

**Analog:** `readSheet` lines 27-47:
```ts
export const readSheet = async (storage: { url: string; apiKey: string }, path: string): Promise<unknown[]> => {
  const res = await fetch(`${storage.url}${path}`, {
    headers: { authorization: `Bearer ${storage.apiKey}` },
    signal: AbortSignal.timeout(5000),
  });
  if (res.status !== 200) throw new Error(`sheet read returned ${res.status}`);
  const body = (await res.json()) as { items?: unknown };
  if (!Array.isArray(body.items)) throw new Error("sheet read returned no items");
  return body.items;
};
```
- `readSheet`: add a throw when `nextCursor` is non-null (RESEARCH: never serve a silently truncated list).
- `readDocument(storage, path)`: same fetch/auth/timeout; `404 -> null`, other non-200 -> throw, 200 -> Markdown string (shape per RESEARCH Pattern 4). Tab names must be `encodeURIComponent`-ed (`Campaign stats` has a space).

---

### `backend/src/config.ts` (config)

**Analog:** lines 24-39. Add to `storage`: `workPath: process.env.WORK_SHEET_PATH ?? ""`, `activitiesDocsPath: process.env.ACTIVITY_DOCS_PATH ?? ""` (names at discretion). Add to `http`: `previewOriginSuffix: process.env.PREVIEW_ORIGIN_SUFFIX ?? ""`. Keep `Object.freeze`, `?? ""` defaults, the split/trim/filter idiom for lists.

---

### `backend/src/app.ts` (composition root)

**Analog:** lines 14-20 (opts) and 58-71 (wiring):
```ts
const readPositions = opts.readPositions ?? (() => readSheet(config.storage, config.storage.positionsPath));
const allowed = new Set(opts.allowedOrigins ?? config.http.allowedOrigins);
registerPositions(app, readPositions, allowed);
```
Add optional `readWorkSheet?`, `readActivityBody?`, `previewOriginSuffix?` to opts; default them to `readSheet(config.storage, \`${workPath}/${encodeURIComponent(tab)}\`)` and `readDocument(...)`. Build `allowed` once via `makeOriginCheck` and pass to positions, campaigns, activities, volunteer. Pitfall 5: no startup guard that throws on empty work paths (would break volunteer form).

---

### Tests: `campaigns.test.ts`, `activities.test.ts`, `allowedOriginCors.test.ts`

**Analog:** `backend/src/positions.test.ts`
- Imports (lines 1-5): `vitest` `{ afterEach, describe, expect, it, vi }`, `buildApp` from `./app.js`, parser from module.
- Parser unit tests with a warn spy (lines 128-138, 184-187):
```ts
const warn = vi.fn();
expect(parsePositions([ROW_EVENT, bad], { warn })).toEqual([expectedEvent]);
expect(String(warn.mock.calls[0]![0])).toContain("...");
```
- Route tests with injected reader (lines 329-337):
```ts
const readPositions = vi.fn().mockRejectedValue(new Error("sheet read returned 500"));
const app = buildApp({ readPositions });
const res = await app.inject({ method: "GET", url: "/positions" });
expect(res.statusCode).toBe(503);
expect(res.json()).toEqual({ error: "positions_unavailable" });
expect(res.headers["cache-control"]).toBe("no-store");
await app.close();
```
- CORS cases to mirror (lines 408-496): no Origin, other origin (no ACAO), allowed origin (ACAO echoed, no credentials header), 503 keeps CORS, env parsing. Add preview cases: one-label match, two-label reject, `evil-european-resolve.pages.dev` reject, empty suffix = off, and volunteer POST from preview accepted.
- End-to-end env path (lines 31-50): `vi.stubEnv` + `vi.resetModules()` + `vi.stubGlobal("fetch", ...)` + dynamic `import("./app.js")`; use once per new route to prove the URL built from env (incl. encoded `Campaign%20stats`). `afterEach` unstubs envs and globals (lines 25-29).

### `backend/src/services/storage.test.ts` (extend)

**Analog:** itself lines 1-45: fixed `storage` object, `vi.stubGlobal("fetch", vi.fn(async () => new Response(...)))`, assert URL, `authorization` header, `init.signal instanceof AbortSignal`. Add cases: `readSheet` throws on non-null `nextCursor`; `readDocument` 200 -> text, 404 -> null, 500 -> throws.

### `backend/src/fixtures/work.ts`

No TS fixture file exists; copy the style of `positions.test.ts` lines 7-23 (exported `const ROW_X = { "Header Name": value, ... }` with drive-shaped values: `YYYY-MM-DD` strings, `null` for empty, booleans for checkboxes) into one module exporting rows for the three tabs.

### `backend/.env.example`

**Analog:** lines 25-40 (`STORAGE_API_URL`, `POSITIONS_SHEET_PATH=/v1/<mount>/<folder>/positions.xlsx/<sheet>`, commented `EXTRA_ALLOWED_ORIGINS`). Add the work workbook path (no tab suffix), activity docs folder, `PREVIEW_ORIGIN_SUFFIX` in the same commented style.

## Shared Patterns

- **Error bodies:** `{ error: "<snake_code>" }`, no details; 503 + `no-store` on any read/parse failure (`positions.ts` 233-239). Global handler in `app.ts` 31-54 covers validation/500.
- **Row logging:** `log.warn(\`<tab> row ${rowNum} skipped: <reason>\`)` with `rowNum = index + 2` (`positions.ts` 133-139).
- **Caching:** `public, max-age=60` on 200 only (`positions.ts` 229-231).
- **CORS:** `onRequest` hook calling `applyAllowedOriginCors(..., "reflect-if-allowed")` on every GET (`positions.ts` 220-224).
- **DI for tests:** every storage call is an optional `buildApp` opt with a config-backed default (`app.ts` 58-60).

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `backend/docs/work-content-guide.md` | editor doc | Only `dmarc-reports.md` exists (location precedent only); content comes from CONTEXT D-13 and RESEARCH. Copy must follow CLAUDE.md copy rules (no em dashes; servicewomen-inclusive wording). |
| image stripping in `activities.ts` | transform | No Markdown processing exists; use RESEARCH Pattern 5. |

## Metadata

**Analog search scope:** `backend/src/`, `backend/src/services/`, `backend/src/fixtures/`, `backend/docs/`, `backend/.env.example`
**Files scanned:** 10
**Pattern extraction date:** 2026-12-07
