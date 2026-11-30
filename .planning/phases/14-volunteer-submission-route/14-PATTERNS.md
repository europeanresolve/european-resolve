# Phase 14: Volunteer submission route - Pattern Map

**Mapped:** 2026-11-30
**Files analyzed:** 7
**Analogs found:** 6 / 7

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `backend/src/app.ts` (modify) | app factory | request-response | itself | exact |
| `backend/src/config.ts` (modify) | config | n/a | itself | exact |
| `backend/src/server.ts` (modify) | entry point | n/a | itself | exact |
| `backend/src/volunteer.ts` (new) | route/plugin | request-response | `backend/src/app.ts` | role-match (thin) |
| `backend/src/volunteer.test.ts` (new) | test | request-response | `backend/src/app.test.ts` | exact |
| `backend/src/services/storage.ts` (new) | service | outbound HTTP | `backend/src/services/email.ts` | role-match |
| `backend/src/services/storage.test.ts` (new) | test | outbound HTTP (stubbed) | none (no existing `vi.stubGlobal` / fetch test) | no analog |

## Pattern Assignments

### `backend/src/app.ts` (modify)

Current file, lines 1-7:
```typescript
import Fastify from "fastify";

export const buildApp = (opts: { logger?: boolean } = {}) => {
  const app = Fastify({ logger: opts.logger ?? false });
  app.get("/health", async () => ({ status: "ok" }));
  return app;
};
```
Extend the `opts` object (add `trustProxy?`, injectable `storage` client for tests) rather than adding a new factory. Keep arrow-function named export. Keep `/health`. Register the volunteer route here (`registerVolunteer(app, ...)`), per RESEARCH "Recommended Project Structure".

### `backend/src/config.ts` (modify)

Lines 1-24: single `Object.freeze({...})` with one nested object per concern, `process.env.X ?? ""` for strings, `Number(process.env.X) || default` for numbers, `=== "true"` for booleans. Add:
```typescript
  storage: {
    url: process.env.STORAGE_API_URL ?? "",
    apiKey: process.env.STORAGE_API_KEY ?? "",
  },
  http: {
    trustProxy: process.env.TRUST_PROXY || (false as const),
  },
```
Do NOT throw in config.ts (DMARC/email scripts import it without storage env). Fail fast in `server.ts`.

### `backend/src/server.ts` (modify)

Lines 1-18. Keep signal handlers (8-16) and `listen` (18) untouched. Change line 3 only, plus fail-fast guard before it:
```typescript
import { config } from "./config.js";
if (!config.storage.url || !config.storage.apiKey) throw new Error("STORAGE_API_URL and STORAGE_API_KEY are required");
const app = buildApp({ logger: true, trustProxy: config.http.trustProxy });
```
Note comment style: one-line "why" comments (lines 5, 8).

### `backend/src/volunteer.ts` (new)

**Analog:** `backend/src/app.ts` (only Fastify code in repo). No existing validation/CORS/rate-limit code; use RESEARCH.md code example at line ~217 for schema, origin guard, preflight, limiter, honeypot.
Conventions to copy:
- Relative imports with `.js` suffix (`NodeNext`): `import { createRecord } from "./services/storage.js";`
- `import type { FastifyInstance } from "fastify";`
- Limiter `Map` created inside `registerVolunteer` (not module level, RESEARCH anti-pattern).
- Errors: `{ error: "<code>", fields?: {...} }`, never echo body (D-08, D-11).

### `backend/src/volunteer.test.ts` (new)

**Analog:** `backend/src/app.test.ts` lines 1-19:
```typescript
import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

describe("buildApp", () => {
  it("GET /health returns 200 ok", async () => {
    const app = buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
    await app.close();
  });
```
Pattern: fresh `buildApp()` per test, `app.inject`, assert `statusCode` + `res.json()`, `await app.close()`. Pass a stub storage client via `buildApp` opts (e.g. `vi.fn()`) to assert "no storage call" for honeypot/429/400 cases. Use `remoteAddress` in inject for per-IP limiter tests.

### `backend/src/services/storage.ts` (new)

**Analog:** `backend/src/services/email.ts`
Imports (lines 1-2):
```typescript
import { config } from "../config.js";
```
Exported async function, throws on misconfig/failure (lines 46-53):
```typescript
export async function sendDeploymentUpdateEmail(...): Promise<void> {
  const transport = getTransporter();
  if (!transport) {
    throw new Error("SMTP not configured");
  }
```
Differences: prefer passing `{ url, apiKey }` as a parameter (testable, no module-level singleton like `transporter` at line 10). Use global `fetch` + `AbortSignal.timeout`; throw on non-2xx so the route maps it to 503 (D-07). Auth header per RESEARCH.md (line ~285 example).

## Shared Patterns

- **Imports:** `.js` suffix on relative imports; `import type` for types.
- **Config:** read via frozen `config` from `./config.js`; never `process.env` in route/service code (except server.ts PORT/HOST which already does).
- **Errors to client:** stable code JSON, log cause with `request.log.error`, no stack/storage details.
- **Tests:** vitest `describe/it/expect`, co-located `*.test.ts`, `app.inject`.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `backend/src/services/storage.test.ts` | test | outbound HTTP | No existing fetch-stubbing test; use `vi.stubGlobal("fetch", vi.fn())` + `vi.unstubAllGlobals()` per RESEARCH.md |

## Metadata

**Analog search scope:** `backend/src/` (all tracked files)
**Files scanned:** 6
**Pattern extraction date:** 2026-11-30
