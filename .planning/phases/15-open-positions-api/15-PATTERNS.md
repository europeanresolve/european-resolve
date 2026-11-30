# Phase 15: Open positions API - Pattern Map

**Mapped:** 2026-11-30
**Files analyzed:** 9 (2 new, 7 modified)
**Analogs found:** 9 / 9

All analogs are git-tracked files in `backend/src/` (Fastify 5, ESM `.js` import suffixes, vitest).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `backend/src/services/storage.ts` (+`readSheet`) | service | request-response (HTTP GET to drive API) | `createRecord` in same file, lines 1-25 | exact |
| `backend/src/positions.ts` (NEW) | route + transform | request-response | `backend/src/volunteer.ts` | exact |
| `backend/src/volunteer.ts` (position check, `originGuard` reuse) | route | request-response | itself, lines 133-154 | exact |
| `backend/src/app.ts` (`readPositions?`, wiring) | config/composition | - | itself, lines 13-60 | exact |
| `backend/src/config.ts` (`storage.positionsPath`) | config | - | itself, lines 24-27 | exact |
| `backend/src/server.ts` (require `POSITIONS_SHEET_PATH`) | entry | - | itself, lines 4-7 | exact |
| `backend/src/services/storage.test.ts` (+readSheet) | test | - | itself, lines 1-50 | exact |
| `backend/src/positions.test.ts` (NEW) | test | - | `backend/src/volunteer.test.ts` | exact |
| `backend/src/volunteer.test.ts` (position check, fixture) | test | - | itself, lines 1-23 | exact |

## Pattern Assignments

### `backend/src/services/storage.ts` - add `readSheet`

**Analog:** `createRecord`, `backend/src/services/storage.ts` lines 1-25. Copy shape: same `storage: { url; apiKey }` first arg, Bearer header, `AbortSignal.timeout(5000)`, throw `Error` with status only (no body), validate response shape before returning.
```typescript
const res = await fetch(`${storage.url}/v1/${collection}`, {
  method: "POST",
  headers: {
    authorization: `Bearer ${storage.apiKey}`,
    "content-type": "application/json",
  },
  body: JSON.stringify(record),
  signal: AbortSignal.timeout(5000),
});
if (res.status !== 201) {
  throw new Error(`storage create returned ${res.status}`);
}
const body = (await res.json()) as { id?: unknown };
if (typeof body.id !== "string") {
  throw new Error("storage create returned no id");
}
```
For `readSheet(storage, path)`: GET `${storage.url}${path}` (path already starts with `/v1/...` per D-01), expect 200, throw unless body is an array.

---

### `backend/src/positions.ts` (NEW)

**Analog:** `backend/src/volunteer.ts`

**Imports** (lines 1-2):
```typescript
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
```
**Injected dependency type** (lines 4-6) - copy as `export type ReadPositions = () => Promise<unknown[]>;`:
```typescript
export type StoreVolunteer = (record: Record<string, unknown>) => Promise<string>;
```
**Register function** (lines 114-117, 133-154): `export const registerX = (app: FastifyInstance, dep) => { app.get(...) }`. Error branch to copy for D-14:
```typescript
try {
  const id = await store(record);
  return reply.code(201).send({ id });
} catch (err) {
  request.log.error({ err }, "volunteer store failed");
  return reply.code(503).send({ error: "storage_unavailable" });
}
```
-> `request.log.error({ err }, "positions read failed"); reply.code(503).send({ error: "positions_unavailable" })`.
Skipped rows (D-07, D-08) log via `request.log.warn({ row }, "...")`.

**CORS:** `originGuard` (lines 10-19) sets `access-control-allow-origin` + `vary: Origin`. Export it from `volunteer.ts` and reuse as `onRequest` for `GET /positions`; do not duplicate it. A GET with no custom headers is a CORS simple request, so no `app.options` route is needed. Decide in the plan whether a missing Origin (direct fetch) should be 403 for GET; RESEARCH recommends a CORS hook.

**Parsing:** keep `parsePositions(rows: unknown[], log)` a pure exported function (like `volunteerBody` is exported for tests), so unit tests need no Fastify.

---

### `backend/src/volunteer.ts` - position check (D-09..D-15)

**Analog:** handler lines 141-153. Insert before `store(record)`:
- read positions; on throw -> `503` (copy the catch above, D-15, store nothing).
- trimmed title not found -> `reply.code(400).send({ error: "validation_failed", fields: { position: "<keyword>" } })`, same shape as `app.ts` lines 34-40.
- `registerVolunteer(app, store, readPositions)` gains a third argument.

---

### `backend/src/app.ts`

**Analog:** lines 13-17 and 54-59. Add `readPositions?: ReadPositions` to opts and default it the same way `storeVolunteer` defaults:
```typescript
registerVolunteer(
  app,
  opts.storeVolunteer ??
    ((record) => createRecord(config.storage, "volunteer-applications", record)),
);
```
-> `const readPositions = opts.readPositions ?? (() => readSheet(config.storage, config.storage.positionsPath));` passed to both `registerPositions` and `registerVolunteer`.

### `backend/src/config.ts`

Lines 24-27: add `positionsPath: process.env.POSITIONS_SHEET_PATH ?? ""` inside `storage`.

### `backend/src/server.ts`

Lines 4-7: extend the existing guard:
```typescript
if (!config.storage.url || !config.storage.apiKey) {
  throw new Error("STORAGE_API_URL and STORAGE_API_KEY are required");
}
```

---

### `backend/src/services/storage.test.ts` (+readSheet)

Lines 1-50: `vi.stubGlobal("fetch", vi.fn(async () => new Response(...)))`, `afterEach(vi.unstubAllGlobals)`, assert URL, `authorization: Bearer test-key`, `init.signal instanceof AbortSignal`, and `it.each([...statuses])` throws with status only.

### `backend/src/positions.test.ts` (NEW) and `volunteer.test.ts`

`volunteer.test.ts` lines 1-23: exported `ORIGIN`, `valid`, `setup()` building `buildApp({ storeVolunteer: store })`; requests via `app.inject({...})` (line 58). Extend `setup` to also inject `readPositions: vi.fn().mockResolvedValue([{ Title: "Event volunteer", ... }])` so `valid.position` ("Event volunteer") stays valid and existing tests keep passing. `positions.test.ts` imports `ORIGIN`/`setup` from `./volunteer.test.js` or builds its own app the same way.

## Shared Patterns

- **Error envelope:** `{ error: "<snake_code>" }`, 400 adds `fields`. Source `app.ts` 28-51.
- **Upstream failure:** log `{ err }` at error, reply 503 with a specific code, never leak upstream body. Source `volunteer.ts` 146-152, `storage.ts` 16-18.
- **Dependency injection over module mocks:** functions passed into `buildApp` opts; tests pass `vi.fn()`.
- **Imports:** relative with `.js` suffix, `import type` for types.

## No Analog Found

None. Header normalisation and date check (D-04, D-07) are new logic with no existing helper; follow RESEARCH.md.

## Metadata

**Analog search scope:** `backend/src/`
**Files scanned:** 8
