# Phase 14: Volunteer submission route - Research

**Researched:** 2026-11-30
**Domain:** Fastify 5 public write route (validation, CORS, rate limit, honeypot) proxying to an internal REST storage API
**Confidence:** HIGH (every Fastify behaviour below was probed against the installed `fastify@5.12.8` this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Method
- **D-01:** Build test-first (TDD). Each behaviour starts as a failing Fastify `inject` test with the storage API stubbed, then the implementation. The existing `backend/src/app.test.ts` pattern is the model.

#### Public hosting
- **D-02:** Browsers reach the backend at `https://api.european-resolve.org`. CORS allows only `https://european-resolve.org` (BACK-03).
- **D-03:** DNS is proxied through Cloudflare. The backend reads the real client IP via Fastify `trustProxy`, configured by env and off by default, using `CF-Connecting-IP` / `X-Forwarded-For`.
- **D-04:** Phase 14 is code only: tested code and the ghcr image. Server, DNS and running the image are manual steps, noted in the phase docs, not built here.

#### Storage API link
- **D-05:** Config from env: `STORAGE_API_URL` and `STORAGE_API_KEY` (internal network only). The exact auth header comes from the drive API README (`mailbox-org-drive-rest-api`); the researcher confirms it. Config follows the `backend/src/config.ts` frozen-object style.
- **D-06:** Collection name is `volunteer-applications`.
- **D-07:** If the storage API is down or errors, return `503` with a generic retry message and log the cause. Nothing is queued or held outside the sheet.
- **D-08:** Success is `201 {"id": ...}`, mirroring the storage API's minimal response. Submitted data is never echoed.

#### Abuse handling (BACK-04)
- **D-09:** A filled honeypot field returns a fake `201` and stores nothing. A test asserts no storage call.
- **D-10:** Rate limit is 10 requests per hour per IP, in memory per instance (resets on restart). Over the limit returns `429` and stores nothing.
- **D-11:** Error bodies are `{ "error": "<stable_code>", "fields"?: { "<field>": "<message>" } }`, so Phase 16 can show inline messages. No stack traces or storage details.

#### Payload shape (BACK-01)
- **D-12:** Fields: `name` (1-100), `email` (valid, up to 254), `phone` (optional, up to 30), `cityCountry` (up to 100), `languages` (1-5 of `en`/`fr`/`nl`/`de`/`uk`), `helpAreas` (subset of `events`/`translation`/`design`/`outreach`/`other`), `helpNote` (optional, up to 1000), `availability` (up to 500), `position` (required non-empty string, 1-200), `consent` (must be `true`), plus the honeypot field. Body limit 8 KB; non-JSON content type is rejected before parsing.
- **D-13:** The `position` is only checked as a non-empty string in this phase. Phase 15 adds the check against the open list.
- **D-14:** The schema lives in `backend/` only. The page does its own light client checks; no shared package, so the build separation from Phase 13 holds.

### Claude's Discretion
- Validation library (Fastify's built-in JSON Schema via ajv is the default, no new dependency unless needed) and rate-limit plugin vs a small in-memory implementation.
- Route path and file layout inside `backend/src/`.
- Exact stable error code names and message wording.

### Deferred Ideas (OUT OF SCOPE)
- Self-hosted ALTCHA with a replay store (out of milestone scope)
- Persistent or shared rate-limit store (only if more than one instance runs)
- Deploy config, compose file and hosting runbook (manual step for now)

#### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention` - belongs to Phase 17
- `drive-api-sheets-tracer-first` - blocks Phase 15, not this phase
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BACK-01 | Public route accepts volunteer submissions and validates payload size, content type and schema itself | Route-level `bodyLimit: 8192` (413), remove the default `text/plain` parser (415 for every non-JSON type), ajv schema with `coerceTypes: false` + `removeAdditional: false` (strict 400). All probed. See Patterns 1-3. |
| BACK-02 | Browser never reaches the storage API; backend holds the key, calls over internal network | `createRecord()` POSTs `${STORAGE_API_URL}/v1/volunteer-applications` with `Authorization: Bearer <key>` (drive API README:174). Drive collection uses `create: apiKey`. Key only in env, never in responses or logs. See Pattern 5 + Manual Steps. |
| BACK-03 | CORS only from european-resolve.org | Hand-rolled exact-match origin guard on `onRequest` + `OPTIONS` preflight route; wrong or missing `Origin` gets 403 with no `Access-Control-Allow-Origin`. See Pattern 4. |
| BACK-04 | Own rate limit and honeypot before storing | In-memory fixed-window limiter (10/h per `request.ip`) on `onRequest`; honeypot checked in `preValidation` returns a fake 201. Both before any storage call. See Patterns 6-7. |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Work goes through GSD commands; no direct repo edits outside a workflow.
- TypeScript strict; Prettier defaults; double quotes; semicolons; arrow functions; named exports.
- `import type { ... }` for types; no barrel files.
- Error handling: graceful degradation, `AbortController`/timeouts on network calls.
- GDPR: data minimisation, explicit consent.
- No payment processing (not relevant here).
- Every push to `main` deploys the site; STATE.md says Phases 14 and 15 are backend-only and may merge to `main` as they finish.
- User-facing copy: no em dash. Applies to any message text this phase returns (error codes are machine codes, so keep messages out of the response; see D-11 mapping below).
- Backend specifics (from the code, not CLAUDE.md): `backend/` uses `"module": "NodeNext"`, so relative imports need the `.js` suffix (`import { buildApp } from "./app.js"`). `tsconfig.json` excludes `src/**/*.test.ts` from `tsc`. [VERIFIED: backend/tsconfig.json, backend/src/app.test.ts:2]

## Summary

Phase 13 left a minimal Fastify app: `buildApp(opts: { logger?: boolean })` serving only `GET /health`, a frozen env `config` for SMTP/IMAP/DMARC, `server.ts` with signal handling, vitest 4 tests using `app.inject`, and a Docker image that copies `src/` and runs `tsx`. [VERIFIED: backend/src/app.ts:1-7, backend/src/server.ts:1-18, backend/Dockerfile:1-12] This phase adds one route to that app and one small storage client. No new dependency is needed.

Everything BACK-01 asks for is native Fastify: a route `bodyLimit` gives 413 before parsing, removing the built-in `text/plain` parser makes every non-JSON type a 415 before parsing, and the bundled ajv (with `ajv-formats` auto-loaded, so `format: "email"` works) validates the schema. Two Fastify defaults must be overridden: `coerceTypes: "array"` (would turn `"true"` into `true` and `"en"` into `["en"]`) and `removeAdditional: true` (silently drops unknown keys instead of rejecting). The Fastify team keeps `allErrors: false` deliberately ("When set to `true`, a DoS attack is possible"), so the `fields` map carries the first failing field only. [VERIFIED: node_modules/@fastify/ajv-compiler/lib/default-ajv-options.js]

The two optional plugins (`@fastify/cors`, `@fastify/rate-limit`) both get a `SUS` (too-new) legitimacy verdict, which would cost a human checkpoint like `fastify` did in Phase 13. One exact origin on one route and one fixed 10/h window are each about 15 lines, so hand-roll both inside the route module, following the drive API's own `originGuard` design. A key finding for D-03: **Fastify 5.12 treats a numeric `trustProxy` (hop count) as "trust nothing"**. `TRUST_PROXY` must be an IP/CIDR string. [VERIFIED: node_modules/fastify/lib/request.js:53-57]

**Primary recommendation:** Add `src/volunteer.ts` (schema, CORS guard, limiter, honeypot, handler) and `src/services/storage.ts` (`createRecord`), and wire them in `buildApp` with an injectable `storeVolunteer` function so tests stub storage without `vi.mock` or env tricks. No new packages.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| CORS / origin allow-list | API / Backend (`onRequest`) | CDN (Cloudflare proxy, passes through) | Browser enforces, server must grant; server also refuses so simple requests cannot write |
| Client IP for rate limit | API / Backend (`trustProxy` -> `request.ip`) | CDN (Cloudflare appends to XFF) | Only the backend knows which hops it trusts |
| Rate limit + honeypot | API / Backend | — | Must run before storage; in-memory per instance (D-10) |
| Size / type / schema validation | API / Backend | Database/Storage (drive API validates again) | Backend is the public trust boundary now |
| Persistence | Database / Storage (drive API -> MongoDB + xlsx mirror) | — | Backend never holds data (D-07) |
| Inline field errors | Browser (Phase 16) | API (`fields` map) | Backend returns stable codes; page localises them |

## Standard Stack

### Core (all already installed; nothing to add)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| fastify | 5.12.8 (pinned) | HTTP server, routing, body limit, content-type parsing, schema validation | Already the backend framework [VERIFIED: backend/package.json, node_modules/fastify/package.json] |
| ajv (via @fastify/ajv-compiler 4.0.8) | 8.20.0 | JSON Schema validation of the body | Built into Fastify [VERIFIED: node_modules] |
| ajv-formats | 3.0.1 | `format: "email"` | Auto-registered by @fastify/ajv-compiler unless a formats plugin is passed [VERIFIED: node_modules/@fastify/ajv-compiler/lib/validator-compiler.js:31-33] |
| Node global `fetch` + `AbortSignal.timeout` | Node 26 | Call the drive API with a timeout | Platform; no HTTP client dependency [VERIFIED: `node --version` v26.0.0, Dockerfile `node:26-slim`] |
| vitest | 4.1.11 installed (^4.1.5) | Tests | Existing test runner [VERIFIED: `npx vitest --version`] |
| light-my-request (via fastify) | 6.8.1 | `app.inject`, supports `remoteAddress` | Existing test pattern [VERIFIED: node_modules/light-my-request/README.md:157] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-rolled origin guard + preflight | `@fastify/cors` 11.4.3 | Official plugin, used by the drive API. Verdict `SUS` (too-new, published 2026-11-13) so it needs a human checkpoint; adds config surface for a one-origin case. |
| Hand-rolled fixed-window limiter | `@fastify/rate-limit` 11.3.0 | Official, bounded LRU store, sets `Retry-After`, used by the drive API. Verdict `SUS` (too-new, published 2026-11-20). Worth it only if limits multiply or a shared store arrives (deferred). |
| Fastify JSON Schema | zod / typebox | New dependency for one schema; D-14 keeps the schema backend-only, so no sharing benefit. |

**Installation:** none.

## Package Legitimacy Audit

No package is installed by this phase. The two candidates were checked and are not recommended.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| @fastify/rate-limit | npm | 11.3.0 published 2026-11-20 | 5.1M/wk | github.com/fastify/fastify-rate-limit | [SUS] too-new | Not used (hand-rolled instead) |
| @fastify/cors | npm | 11.4.3 published 2026-11-13 | 10.4M/wk | github.com/fastify/fastify-cors | [SUS] too-new | Not used (hand-rolled instead) |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** the two above; if the planner chooses them anyway, add `checkpoint:human-verify` before install (same as Phase 13 did for fastify). Neither has a postinstall script. [VERIFIED: gsd-tools package-legitimacy check, `npm view <pkg> scripts.postinstall`]

## Architecture Patterns

### System Architecture Diagram

```
Browser on https://european-resolve.org (Phase 16)
   │  OPTIONS preflight, then POST application/json
   ▼
Cloudflare proxy (appends client IP to X-Forwarded-For)
   ▼
[reverse proxy / tunnel, manual D-04]
   ▼
Fastify  POST /volunteer-applications
   │ onRequest  1. origin guard ── Origin != allowed ──► 403 origin_not_allowed (no ACAO)
   │            (sets ACAO + Vary on allowed origin, so error bodies stay readable)
   │ onRequest  2. rate limit by request.ip ── >10/h ──► 429 rate_limited + Retry-After
   │ parse      3. content-type ── not application/json ──► 415 unsupported_media_type
   │            4. body size ── > 8192 B ──► 413 payload_too_large
   │            5. JSON.parse ── bad / __proto__ ──► 400 invalid_json
   │ preValidation 6. honeypot filled ──► 201 {id: randomUUID()}  (no storage call)
   │ validation 7. ajv schema ── fails ──► 400 validation_failed {fields}
   │ handler    8. strip honeypot, storeVolunteer(record)
   │                 ── throws / non-201 / timeout ──► 503 storage_unavailable (log status)
   ▼
drive API (internal network)  POST /v1/volunteer-applications
   Authorization: Bearer <STORAGE_API_KEY>, no Origin header
   ▼  201 {..., id, createdAt, updatedAt}
Fastify ──► 201 {"id": "<uuid>"}  (only id, never the record)
```

### Recommended Project Structure
```
backend/src/
├── app.ts                 # buildApp: ajv options, drop text/plain parser, error handler, register volunteer route
├── app.test.ts            # existing health tests (keep)
├── config.ts              # + storage { url, apiKey }, http { trustProxy }
├── server.ts              # pass trustProxy; fail fast if storage env missing
├── volunteer.ts           # schema, origin guard, preflight, limiter, honeypot, handler
├── volunteer.test.ts      # inject tests for BACK-01..04
└── services/
    ├── storage.ts         # createRecord(storage, collection, record) -> id
    └── storage.test.ts    # fetch stubbed with vi.stubGlobal
```
Route path: `POST /volunteer-applications` (same name as the collection, D-06). Phase 15 adds `GET /positions` next to it.

### Pattern 1: buildApp wiring (strict ajv, JSON only, D-11 errors)
```typescript
// backend/src/app.ts  [shape verified by probe against fastify 5.12.8]
import Fastify from "fastify";
import { createRecord } from "./services/storage.js";
import { config } from "./config.js";
import { registerVolunteer, type StoreVolunteer } from "./volunteer.js";

const CODES: Record<string, string> = {
  FST_ERR_CTP_INVALID_MEDIA_TYPE: "unsupported_media_type",
  FST_ERR_CTP_BODY_TOO_LARGE: "payload_too_large",
  FST_ERR_CTP_INVALID_JSON_BODY: "invalid_json",
  FST_ERR_CTP_EMPTY_JSON_BODY: "invalid_json",
};

export const buildApp = (
  opts: { logger?: boolean; trustProxy?: string | false; storeVolunteer?: StoreVolunteer } = {},
) => {
  const app = Fastify({
    logger: opts.logger ?? false,
    trustProxy: opts.trustProxy ?? false,
    // Fastify defaults coerce "true" -> true and silently drop unknown keys; the public route must reject both.
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });
  app.removeContentTypeParser("text/plain"); // only JSON is parsed; everything else is 415 before parsing
  app.setErrorHandler((err, request, reply) => {
    if (err.validation) {
      const e = err.validation[0];
      const field = e?.instancePath.split("/")[1] || (e?.params as { missingProperty?: string })?.missingProperty;
      return reply.code(400).send({ error: "validation_failed", ...(field && { fields: { [field]: e!.keyword } }) });
    }
    const status = err.statusCode ?? 500;
    if (status >= 500) request.log.error(err);
    return reply.code(status).send({ error: CODES[err.code] ?? (status < 500 ? "bad_request" : "internal_error") });
  });
  app.get("/health", async () => ({ status: "ok" }));
  registerVolunteer(app, opts.storeVolunteer ?? ((r) => createRecord(config.storage, "volunteer-applications", r)));
  return app;
};
```
Note: an `additionalProperties` error has `instancePath: ""` and no `missingProperty`, so it gets no `fields` entry, which also avoids echoing an attacker-chosen key. [VERIFIED: probe output `{"instancePath":"","keyword":"additionalProperties","params":{"additionalProperty":"zzz"}}`]

### Pattern 2: Schema (D-12)
```typescript
// backend/src/volunteer.ts
const text = (max: number) => ({ type: "string", minLength: 1, maxLength: max, pattern: "\\S" }); // \S: reject whitespace-only
export const volunteerBody = {
  type: "object",
  additionalProperties: false,
  required: ["name", "email", "cityCountry", "languages", "helpAreas", "availability", "position", "consent"],
  properties: {
    name: text(100),
    email: { type: "string", format: "email", maxLength: 254 },
    phone: { type: "string", maxLength: 30 },
    cityCountry: text(100),
    languages: { type: "array", minItems: 1, maxItems: 5, uniqueItems: true, items: { enum: ["en", "fr", "nl", "de", "uk"] } },
    helpAreas: { type: "array", maxItems: 5, uniqueItems: true, items: { enum: ["events", "translation", "design", "outreach", "other"] } },
    helpNote: { type: "string", maxLength: 1000 },
    availability: text(500),
    position: text(200), // Phase 15 adds membership in the open list
    consent: { type: "boolean", const: true },
    website: { const: "" }, // honeypot; a filled one never reaches validation (Pattern 6)
  },
} as const;
```
`required` for `cityCountry`, `availability`, `helpAreas` and `minItems` on `helpAreas` are interpretations of D-12; see Assumptions A1-A2.

### Pattern 3: Route registration and hook order
```typescript
export type StoreVolunteer = (record: Record<string, unknown>) => Promise<string>;

export const registerVolunteer = (app: FastifyInstance, store: StoreVolunteer) => {
  const limit = rateLimiter(10, 60 * 60 * 1000); // per buildApp call, so tests never share counters
  app.options("/volunteer-applications", { onRequest: originGuard }, async (_req, reply) =>
    reply.code(204).headers({
      "access-control-allow-methods": "POST",
      "access-control-allow-headers": "content-type",
      "access-control-max-age": "600",
    }).send());
  app.post("/volunteer-applications", {
    bodyLimit: 8192,
    schema: { body: volunteerBody },
    onRequest: [originGuard, limit],
    preValidation: honeypot,
  }, async (request, reply) => {
    const { website: _hp, ...record } = request.body as Record<string, unknown>;
    try {
      return reply.code(201).send({ id: await store(record) });
    } catch (err) {
      request.log.error({ err }, "volunteer store failed");
      return reply.code(503).send({ error: "storage_unavailable" });
    }
  });
};
```
Fastify order: `onRequest` (guard, limiter) -> content-type/size/JSON parse -> `preValidation` (honeypot) -> schema -> handler. So a rejected origin or an over-limit IP costs no body parsing, and nothing invalid reaches `store`. Preflights do not count against the limit because the limiter is only on POST. [VERIFIED: probe; 413/415 fire before `preValidation`, filled honeypot with an otherwise invalid body still got 201]

### Pattern 4: Origin guard (BACK-03)
```typescript
const ALLOWED_ORIGIN = "https://european-resolve.org";
const originGuard = async (request: FastifyRequest, reply: FastifyReply) => {
  if (request.headers.origin !== ALLOWED_ORIGIN) return reply.code(403).send({ error: "origin_not_allowed" });
  reply.header("access-control-allow-origin", ALLOWED_ORIGIN).header("vary", "Origin");
};
```
- Set ACAO in `onRequest`, not in the handler: headers set there survive into 400/413/415/429/503 replies, so the page can read error bodies. [VERIFIED: probe2 showed ACAO + `Vary: Origin` on 413, 415, 400 and 500 replies after `setErrorHandler`]
- Missing `Origin` is rejected too (browsers always send it on this cross-origin POST; it stops header-less scripted posts, though any client can forge it). The drive API lets a missing Origin through because servers call it; our route only serves browsers. [VERIFIED: drive API src/collections/hardening.ts:5-17 for the reference design]
- Fastify 5 does not answer `OPTIONS` on its own (probe: `OPTIONS` -> 404), so the preflight route is required.
- No `access-control-allow-credentials`: the form sends no cookies.

### Pattern 5: Storage client (BACK-02)
```typescript
// backend/src/services/storage.ts
export const createRecord = async (
  storage: { url: string; apiKey: string },
  collection: string,
  record: Record<string, unknown>,
): Promise<string> => {
  const res = await fetch(`${storage.url}/v1/${collection}`, {
    method: "POST",
    headers: { authorization: `Bearer ${storage.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(record),
    signal: AbortSignal.timeout(5000),
  });
  if (res.status !== 201) throw new Error(`storage create returned ${res.status}`); // status only; never log the body
  const { id } = (await res.json()) as { id?: unknown };
  if (typeof id !== "string") throw new Error("storage create returned no id");
  return id;
};
```
Facts from the drive API (read this session):
- Auth: "Callers send `Authorization: Bearer <key>`." Grants are exact `<collection>:<operation>` pairs. [VERIFIED: mailbox-org-drive-rest-api/README.md:174]
- Create route: "`create` | `POST /v1/{name}` | `201`, `ETag`". [VERIFIED: README.md:111]
- An `apiKey` create returns the **full record** (`{ ...data, id, createdAt, updatedAt }`), only anonymous creates return `{ id, createdAt }`. So the backend must pick `id`, never pass the body through (D-08). [VERIFIED: drive API src/collections/routes.ts:43-51, 83-93]
- "No Origin header (a server, curl) passes" the drive API origin guard; Node `fetch` sends none. [VERIFIED: hardening.ts:6-7]
- Errors are `application/problem+json` with fixed text; `400` = schema mismatch, `401/403` = key/grant, `413`, `415`, `429` (anonymous only). [VERIFIED: README.md:120-135]

### Pattern 6: Honeypot (D-09)
```typescript
const honeypot = async (request: FastifyRequest, reply: FastifyReply) => {
  const hp = (request.body as { website?: unknown } | null)?.website;
  if (hp !== undefined && hp !== "") return reply.code(201).send({ id: randomUUID() }); // same shape as a real 201
};
```
Runs after parsing and before validation, so a bot with a filled honeypot and junk elsewhere still sees 201, never a 400 that tells it what to fix. Field name `website` matches the drive API's example. [VERIFIED: README.md:84,164] Phase 16 must render it hidden (`display:none` or off-screen, `autocomplete="off"`, `tabindex="-1"`, `aria-hidden`).

### Pattern 7: In-memory fixed-window limiter (D-10)
```typescript
const rateLimiter = (max: number, windowMs: number) => {
  const hits = new Map<string, { n: number; reset: number }>();
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const now = Date.now();
    let h = hits.get(request.ip);
    if (!h || h.reset <= now) {
      hits.delete(request.ip);
      // shortcut: bounded by evicting the oldest key; IPv6 per-address keys let one host rotate. Upgrade to /64 keys or Cloudflare rate rules if abused.
      if (hits.size >= 10_000) hits.delete(hits.keys().next().value!);
      h = { n: 0, reset: now + windowMs };
      hits.set(request.ip, h);
    }
    if (++h.n > max) {
      return reply.code(429).header("retry-after", String(Math.ceil((h.reset - now) / 1000))).send({ error: "rate_limited" });
    }
  };
};
```
Map insertion order makes `keys().next()` the oldest window, so memory stays bounded without a timer. Every POST counts, including invalid and honeypot ones, which is what D-10 wants ("stores nothing" beyond the limit).

### Pattern 8: Config and server
```typescript
// config.ts additions, same frozen style
storage: {
  url: process.env.STORAGE_API_URL ?? "",
  apiKey: process.env.STORAGE_API_KEY ?? "",
},
http: {
  // IP/CIDR list of the hops in front of us. A number is ignored by Fastify 5.12 (trusts nothing).
  trustProxy: process.env.TRUST_PROXY || (false as const),
},
```
```typescript
// server.ts
if (!config.storage.url || !config.storage.apiKey) throw new Error("STORAGE_API_URL and STORAGE_API_KEY are required");
const app = buildApp({ logger: true, trustProxy: config.http.trustProxy });
```
The fail-fast lives in `server.ts`, not `config.ts`, because the same image runs the DMARC/email scripts, which import `config` and do not need storage. [VERIFIED: backend/package.json scripts, .planning/notes/forms-backend-architecture.md "One package"]

### Anti-Patterns to Avoid
- **Module-level limiter Map:** counters leak between tests and between `buildApp` instances. Create it inside `registerVolunteer`.
- **`TRUST_PROXY=1` or `true`:** a number silently trusts nothing (every visitor shares the proxy's IP, so 10 submissions per hour site-wide); `true` trusts the leftmost, client-forged XFF entry (limit bypass). Use the proxy's IP/CIDR.
- **Setting CORS headers in the handler:** error replies then lack ACAO and the browser hides their bodies from Phase 16.
- **Passing the storage response through:** the apiKey create returns every submitted field.
- **Logging `request.body` or the storage response:** personal data in logs.
- **Echoing submitted values in `fields`:** return the ajv keyword only.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Body size limit | Stream byte counting | Route `bodyLimit: 8192` | Fastify returns 413 before parsing [VERIFIED: probe] |
| Content-type check | Header parsing hook | `app.removeContentTypeParser("text/plain")` | Unknown types become 415 in Fastify's own pipeline [VERIFIED: probe for text/plain, x-www-form-urlencoded, no content-type with body] |
| JSON parsing / prototype pollution | Custom parser | Fastify default JSON parser | `__proto__` payload -> 400 `FST_ERR_CTP_INVALID_JSON_BODY` [VERIFIED: probe] |
| Schema validation, email format | Manual checks | Route `schema.body` (ajv + ajv-formats) | Already bundled |
| Client IP behind proxies | Reading XFF by hand | Fastify `trustProxy` + `request.ip` | proxy-addr walks the chain correctly |
| HTTP client / timeout | axios, retries | `fetch` + `AbortSignal.timeout` | Platform built-in |

Hand-rolled on purpose (small, fully tested): one-origin CORS and a 10/h fixed window. See Alternatives.

## Common Pitfalls

### Pitfall 1: Numeric `trustProxy` fails closed in Fastify 5.12
**What goes wrong:** `trustProxy: 1` makes `request.ip` the proxy address for everyone; one shared bucket blocks the whole site after 10 posts.
**Why:** "Hop-count-only trust cannot validate the immediate peer. Fail closed" (`if (typeof tp === 'number') return function () { return false }`). [VERIFIED: node_modules/fastify/lib/request.js:53-57; docs/Reference/Server.md:642-645]
**How to avoid:** pass the env string through; Fastify splits comma-separated IP/CIDR. Test: `buildApp({ trustProxy: "127.0.0.1" })` + header `x-forwarded-for: "6.6.6.6, 9.9.9.9"` -> `request.ip === "9.9.9.9"`; same header from `remoteAddress: "5.5.5.5"` -> `"5.5.5.5"`. [VERIFIED: probe]

### Pitfall 2: Fastify's default ajv coerces and strips
**What goes wrong:** `consent: "true"` passes; `languages: "en"` becomes `["en"]`; misspelled optional keys from Phase 16 vanish silently.
**How to avoid:** `ajv.customOptions: { coerceTypes: false, removeAdditional: false }` + `additionalProperties: false`. These are app-wide, so Phase 15 querystring numbers (if any) will not be coerced either. [VERIFIED: default-ajv-options.js; probe returned 400 for `consent: "true"` and for an extra key]

### Pitfall 3: `text/plain` is parsed by default
**What goes wrong:** `text/plain` is a CORS "simple" type (no preflight) and Fastify parses it, giving a 400 schema error instead of 415.
**How to avoid:** remove the parser. [VERIFIED: node_modules/fastify/lib/content-type-parser.js:37-39; probe 415 after removal]

### Pitfall 4: Cloudflare and the real client IP
**What goes wrong:** trusting only the local reverse proxy when Cloudflare connects through it leaves `request.ip` = a Cloudflare edge IP (many visitors share it).
**Why:** "Cloudflare will append the IP address of the HTTP proxy connecting to Cloudflare to the header"; with no XFF it sets it to `CF-Connecting-IP`. [CITED: developers.cloudflare.com/fundamentals/reference/http-headers/]
**How to avoid:** `TRUST_PROXY` must list every hop between Cloudflare's client-facing edge and the app: the local proxy/tunnel address, plus Cloudflare's published ranges if the local proxy appends the edge IP. This depends on the manual hosting choice (D-04); document the value in the phase docs. Fastify does not read `CF-Connecting-IP`; reading it instead is a one-line keyGenerator change but is forgeable unless the origin only accepts Cloudflare traffic. See Open Question 2.

### Pitfall 5: Storage timeout after a successful write
**What goes wrong:** drive API stores, then the 5 s timeout fires; visitor sees 503, retries, two rows.
**How to avoid:** accept for v1.2 (a duplicate row is harmless, staff dedupe by email). The drive API supports `Idempotency-Key` if it matters later. [VERIFIED: README.md:150-152]

### Pitfall 6: Schema drift with the drive API collection
**What goes wrong:** drive collection schema differs (e.g. contains `website`, or lacks `helpNote`) -> drive answers 400 -> every submission is 503.
**How to avoid:** the drive config must accept exactly the stored fields (all D-12 fields except `website`, honeypot "must not appear in the schema" there). Log the drive status code so a 400 is distinguishable from a 5xx. Manual UAT step.

### Pitfall 7: Fake timers breaking `inject`
**What goes wrong:** `vi.useFakeTimers()` fakes `setImmediate`/`nextTick`, and `inject` can hang.
**How to avoid:** `vi.useFakeTimers({ toFake: ["Date"] })` then `vi.setSystemTime(...)` for the window-reset test. [ASSUMED]

### Pitfall 8: IPs in request logs
**What goes wrong:** `logger: true` logs `remoteAddress` for each request; that is personal data.
**How to avoid:** no code change here; Phase 17 privacy text mentions server logs. Never add body or email to log lines. [ASSUMED: default pino req serializer fields]

## Code Examples

### Test skeleton (D-01)
```typescript
// backend/src/volunteer.test.ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.js";

const ORIGIN = "https://european-resolve.org";
const valid = {
  name: "Olena", email: "olena@example.org", cityCountry: "Brussels, Belgium",
  languages: ["uk", "en"], helpAreas: ["events"], availability: "Weekends",
  position: "Event volunteer", consent: true,
};
const setup = (store = vi.fn().mockResolvedValue("rec-1")) => ({ app: buildApp({ storeVolunteer: store }), store });
const post = (app: ReturnType<typeof buildApp>, payload: unknown, headers: Record<string, string> = {}, remoteAddress?: string) =>
  app.inject({ method: "POST", url: "/volunteer-applications", payload: payload as object, headers: { origin: ORIGIN, ...headers }, remoteAddress });

describe("POST /volunteer-applications", () => {
  it("stores a valid submission once and returns only the id", async () => {
    const { app, store } = setup();
    const res = await post(app, valid);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: "rec-1" });
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(valid);
    await app.close();
  });
  // ... see Phase Requirements -> Test Map for the rest
});
```
`payload` as an object makes inject send `application/json`; for the 415 case pass a string plus an explicit `content-type`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `trustProxy: <hop count>` | IP/CIDR string, array or function only | fastify 5.12.x (installed 5.12.8) | Numeric env value silently disables proxy trust |
| `res.json()` pass-through of storage reply | Pick `id` | drive API apiKey create returns full record | Prevents echoing PII |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `cityCountry` and `availability` are required (D-12 gives only max lengths; FORM-01 lists them without "optional") | Pattern 2 | Valid submissions rejected, or empty fields stored |
| A2 | `helpAreas` is required but may be empty (`minItems` 0), because D-12 says "subset" | Pattern 2 | If at least one area is wanted, add `minItems: 1` |
| A3 | Whitespace-only text should be rejected (`pattern: "\\S"`) | Pattern 2 | Minor; drop the pattern if unwanted |
| A4 | Missing `Origin` should be 403, not allowed | Pattern 4 | Non-browser tooling (curl smoke tests) must send the header |
| A5 | Route path `POST /volunteer-applications` | Structure | Phase 16 fetch URL; cheap to rename before Phase 16 |
| A6 | Honeypot field name `website` | Pattern 6 | Password managers may autofill a field named `website`; Phase 16 hides it with `autocomplete="off"` |
| A7 | `fields` values are ajv keywords (`required`, `format`, `maxLength`, `const`, `enum`, ...), localised by Phase 16 | Pattern 1 | Phase 16 needs a keyword -> message table |
| A8 | `vi.useFakeTimers({ toFake: ["Date"] })` keeps `inject` working | Pitfall 7 | Alternative: inject a `now` function into `rateLimiter` |
| A9 | 5 s storage timeout | Pattern 5 | Too short for a slow WebDAV-backed write would yield 503s; drive API answers after MongoDB insert, mirror is async [ASSUMED] |
| A10 | Fastify's default request log includes `remoteAddress` | Pitfall 8 | Only affects Phase 17 privacy wording |

## Open Questions (RESOLVED)

1. **Does `https://www.european-resolve.org` serve the site?**
   - What we know: D-02 allows only the apex origin.
   - Unclear: whether a `www` host exists or redirects. If it serves pages, its form posts get 403.
   - Recommendation: keep one origin; confirm in Phase 16 UAT.
   - **RESOLVED:** `www` is not allowed. Plan 14-03 Task 1 allows only `https://european-resolve.org` (D-02) and has a test that `https://www.european-resolve.org` gets 403. Phase 16 UAT confirms no page is served from `www`; adding a second origin is a Phase 16 change if it is.
2. **Hosting topology for `TRUST_PROXY` (D-03, D-04).**
   - Unclear: Cloudflare -> host directly, via a local reverse proxy, or via `cloudflared` tunnel. Each needs a different trust list.
   - Recommendation: code takes the string as-is; phase docs list the value per topology. Default off.
   - **RESOLVED (user-confirmed 2026-11-30, D-03 amendment):** `X-Forwarded-For` through `trustProxy` only; `CF-Connecting-IP` is not read. One value covers all three topologies: `TRUST_PROXY` = Cloudflare's published IPv4 and IPv6 ranges (https://www.cloudflare.com/ips/) plus the local hop (`127.0.0.1` or the Docker bridge). Plan 14-03 Task 3 tests a Cloudflare-edge peer and a Cloudflare -> local proxy chain, documents the value in `backend/.env.example` and `user_setup`, and keeps the warning against a number or `true`. Default off. [VERIFIED: probe against fastify 5.12.8, full range list parses; `trustProxy: "127.0.0.1"` alone with XFF `"<client>, 173.245.48.1"` gives the edge IP, with the Cloudflare range added it gives `<client>`]
3. **Phase 16 local development / preview origin.**
   - `ALLOWED_ORIGIN` is a constant. Phase 16 may need `http://localhost:3000` or a Pages preview URL; add an env override then, not now.
   - **RESOLVED:** no override in Phase 14; `ALLOWED_ORIGIN` stays a constant (14-03 Task 1). Phase 16 decides whether it needs an env override for local or preview origins.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | tests, runtime | yes | v26.0.0 (Docker `node:26-slim`) | — |
| npm + backend deps | tests | yes | installed; 16 tests pass, `tsc --noEmit` clean | — |
| drive API (live) | manual UAT only | not probed | — | tests stub storage |
| Docker | image build | CI builds it (backend.yml) | — | — |

**Missing dependencies with no fallback:** none for code and tests.

## Manual Steps (D-04, not built in this phase; list in phase docs)

1. Drive API config: add collection `volunteer-applications` with `operations: { create: apiKey }` (no anonymous ops, no `cors`), schema matching D-12 minus `website`, `bodyLimit` >= 8192, mirror per its README.
2. `pnpm keygen` (or `node dist/keygen.js`) -> key to backend env `STORAGE_API_KEY`, hash into `apiKeys` with grants `["volunteer-applications:create"]`. [VERIFIED: README.md:166-174]
3. Backend env: `STORAGE_API_URL` (internal address), `STORAGE_API_KEY`, `TRUST_PROXY` (IP/CIDR).
4. DNS `api.european-resolve.org` proxied through Cloudflare.
5. Verify success criterion 3: `curl -i -X POST https://storage.european-resolve.org/v1/volunteer-applications -H 'content-type: application/json' -d '{}'` must not return 201 (expect 401, or 404 if not routed publicly).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.11 (`^4.1.5`), `environment: "node"`, include `src/**/*.test.ts` |
| Config file | `backend/vitest.config.ts` |
| In-process HTTP | `app.inject()` (light-my-request 6.8.1); `remoteAddress` option sets the peer IP |
| Storage stub | `buildApp({ storeVolunteer: vi.fn() })` for route tests; `vi.stubGlobal("fetch", vi.fn())` for `createRecord` tests |
| Quick run command | `cd backend && npx vitest run src/volunteer.test.ts src/services/storage.test.ts` |
| Full suite command | `cd backend && npm run typecheck && npm test` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BACK-01 | valid JSON -> 201 `{id}` only, store called once with record minus `website` | unit (inject) | `cd backend && npx vitest run src/volunteer.test.ts` | Wave 0 |
| BACK-01 | `text/plain` and form-urlencoded -> 415 `unsupported_media_type`, store not called | unit | same | Wave 0 |
| BACK-01 | body > 8192 B -> 413 `payload_too_large`, store not called | unit | same | Wave 0 |
| BACK-01 | malformed JSON -> 400 `invalid_json` | unit | same | Wave 0 |
| BACK-01 | each schema rule (missing field, bad email, `consent:false`, `consent:"true"`, unknown key, language not in list, too long) -> 400 `validation_failed`, expected `fields` key, store not called | unit (`it.each`) | same | Wave 0 |
| BACK-01 | error body has only `error`/`fields`, no stack or message | unit | same | Wave 0 |
| BACK-02 | `createRecord` POSTs `${url}/v1/volunteer-applications` with `Authorization: Bearer <key>` and JSON body; returns `id` from full record | unit (fetch stub) | `cd backend && npx vitest run src/services/storage.test.ts` | Wave 0 |
| BACK-02 | non-201, missing id, rejected fetch -> throws; route maps to 503 `storage_unavailable` without echoing data or key | unit | both files | Wave 0 |
| BACK-02 | no anonymous create on storage.european-resolve.org | manual | curl in Manual Steps 5 | manual-only |
| BACK-03 | allowed origin -> ACAO = origin, `Vary: Origin` (also on 400/415/503) | unit | volunteer.test.ts | Wave 0 |
| BACK-03 | other origin and missing origin -> 403 `origin_not_allowed`, no ACAO, store not called | unit | same | Wave 0 |
| BACK-03 | `OPTIONS` from allowed origin -> 204 with allow-methods POST / allow-headers content-type; from other origin -> 403 | unit | same | Wave 0 |
| BACK-04 | honeypot `website:"x"` (even with an invalid rest) -> 201 `{id}`, store not called | unit | same | Wave 0 |
| BACK-04 | 11th POST from one `remoteAddress` in an hour -> 429 `rate_limited` + `Retry-After`; store called at most 10 times; another IP still 201 | unit | same | Wave 0 |
| BACK-04 | window resets after 1 h (`vi.setSystemTime`) | unit | same | Wave 0 |
| BACK-04 | with `trustProxy: "127.0.0.1"`, limit keys on the XFF client IP; spoofed XFF from an untrusted peer is ignored | unit | same | Wave 0 |
| — | existing `/health` and 404 tests still pass | unit | `cd backend && npm test` | exists |

### Sampling Rate
- **Per task commit:** quick run command
- **Per wave merge:** `cd backend && npm run typecheck && npm test`
- **Phase gate:** full suite green and the Docker image builds in `backend.yml` before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `backend/src/volunteer.test.ts` covers BACK-01, BACK-03, BACK-04
- [ ] `backend/src/services/storage.test.ts` covers BACK-02
- No framework install or config change needed.

## Security Domain

### Applicable ASVS Categories (L1)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (public form) | — |
| V3 Session Management | no (no cookies) | — |
| V4 Access Control | yes | Origin allow-list; storage key only server-side; drive grant limited to `volunteer-applications:create` |
| V5 Input Validation | yes | ajv strict schema, 8 KB limit, JSON only, no coercion, no unknown keys |
| V6 Cryptography | no | `randomUUID` for fake ids only |
| V7 Error Handling and Logging | yes | Fixed error codes; log status codes, never bodies or keys |
| V8 Data Protection | yes | Store only D-12 fields; never echo; no IP/user agent in the record |
| V9 Communications | yes (outside code) | Cloudflare TLS to the public; internal network to the drive API |
| V13 API | yes | Content-type enforcement, CORS, rate limit |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Cross-site write from another origin (simple `text/plain` or form post skips preflight) | Spoofing / Tampering | Origin guard 403 + 415 for every non-JSON type |
| CORS misconfiguration (reflecting any Origin, `*`) | Information disclosure | Exact constant match; ACAO only for that origin; no credentials |
| Oversized or deeply nested body | DoS | `bodyLimit: 8192`; `maxItems`/`maxLength`; `allErrors: false` kept |
| Prototype pollution via `__proto__` | Tampering | Fastify default JSON parser rejects (400) |
| Type confusion via coercion | Tampering | `coerceTypes: false` |
| Spam bots | DoS / Repudiation | Honeypot fake 201; 10/h per IP |
| Rate-limit bypass via forged `X-Forwarded-For` | Spoofing | `trustProxy` only for named proxy IPs; never `true` |
| Limiter memory exhaustion (many IPs / IPv6) | DoS | Map capped at 10 000 keys, oldest evicted (documented shortcut) |
| Storage API key leak | Information disclosure | Env only; not in responses, logs or error messages; drive grant is create-only |
| Direct anonymous writes to storage | Elevation of privilege | Drive collection `create: apiKey`; manual curl check |
| Echoing PII (storage pass-through, `fields` values) | Information disclosure | Return `{id}` only; `fields` carries keywords |
| Spreadsheet formula injection (`=`, `+`, `-`, `@`) | Tampering | Drive API writes formula-like text as plain text [CITED: .planning/notes/forms-backend-architecture.md]; no backend action |
| Storage outage leaking internals | Information disclosure | 503 `storage_unavailable`, cause only in logs |

## Sources

### Primary (HIGH confidence)
- Installed `backend/node_modules/fastify@5.12.8`: `lib/request.js` (trustProxy), `lib/content-type-parser.js`, `lib/handle-request.js`, `lib/errors.js`, `docs/Reference/Server.md`
- `@fastify/ajv-compiler@4.0.8` `lib/default-ajv-options.js`, `lib/validator-compiler.js`
- Two runtime probes against the installed Fastify (415/413/400 paths, strict ajv, honeypot order, trustProxy, header persistence through the error handler, OPTIONS 404)
- `mailbox-org-drive-rest-api` @ bbcd569 (2026-11-30): `README.md`, `src/collections/hardening.ts`, `src/collections/routes.ts`
- Backend source: `app.ts`, `app.test.ts`, `config.ts`, `server.ts`, `Dockerfile`, `package.json`, `tsconfig.json`, `vitest.config.ts`
- gsd-tools package-legitimacy check, `npm view`

### Secondary (MEDIUM confidence)
- Cloudflare HTTP request headers reference (XFF append behaviour, CF-Connecting-IP)

### Tertiary (LOW confidence)
- Fake-timer interaction with `inject` (A8), default pino request serializer fields (A10)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (nothing new; installed versions read)
- Architecture: HIGH (hook order and every rejection path probed)
- Pitfalls: HIGH for Fastify items, MEDIUM for Cloudflare topology (depends on manual hosting)

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (pinned fastify; re-check if fastify is bumped)
