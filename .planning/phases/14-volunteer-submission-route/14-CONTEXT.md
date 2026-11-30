# Phase 14: Volunteer submission route - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

A public backend route accepts volunteer submissions, validates them at the backend's own trust boundary, and stores them in the `volunteer-applications` collection through the internal drive API. Browsers never reach the storage API. Requirements: BACK-01..04. Membership of the position in the open list is Phase 15; the page is Phase 16; `/privacy` and retention are Phase 17.

</domain>

<decisions>
## Implementation Decisions

### Method
- **D-01:** Build test-first (TDD). Each behaviour starts as a failing Fastify `inject` test with the storage API stubbed, then the implementation. The existing `backend/src/app.test.ts` pattern is the model.

### Public hosting
- **D-02:** Browsers reach the backend at `https://api.european-resolve.org`. CORS allows only `https://european-resolve.org` (BACK-03).
- **D-03:** DNS is proxied through Cloudflare. The backend reads the real client IP via Fastify `trustProxy`, configured by env and off by default, using `CF-Connecting-IP` / `X-Forwarded-For`.
  - **Amendment (2026-11-30, user-confirmed):** the client IP is resolved from `X-Forwarded-For` through Fastify `trustProxy` only. `CF-Connecting-IP` is not read, because any direct peer can forge it. It must still work behind the Cloudflare proxy: Cloudflare appends the real client IP to `X-Forwarded-For`, so `TRUST_PROXY` lists Cloudflare's published edge ranges (https://www.cloudflare.com/ips/, IPv4 and IPv6) plus any local reverse-proxy hop (e.g. `127.0.0.1` or the Docker bridge) as a comma-separated IP/CIDR string.
- **D-04:** Phase 14 is code only: tested code and the ghcr image. Server, DNS and running the image are manual steps, noted in the phase docs, not built here.

### Storage API link
- **D-05:** Config from env: `STORAGE_API_URL` and `STORAGE_API_KEY` (internal network only). The exact auth header comes from the drive API README (`mailbox-org-drive-rest-api`); the researcher confirms it. Config follows the `backend/src/config.ts` frozen-object style.
- **D-06:** Collection name is `volunteer-applications`.
- **D-07:** If the storage API is down or errors, return `503` with a generic retry message and log the cause. Nothing is queued or held outside the sheet.
- **D-08:** Success is `201 {"id": ...}`, mirroring the storage API's minimal response. Submitted data is never echoed.

### Abuse handling (BACK-04)
- **D-09:** A filled honeypot field returns a fake `201` and stores nothing. A test asserts no storage call.
- **D-10:** Rate limit is 10 requests per hour per IP, in memory per instance (resets on restart). Over the limit returns `429` and stores nothing.
- **D-11:** Error bodies are `{ "error": "<stable_code>", "fields"?: { "<field>": "<message>" } }`, so Phase 16 can show inline messages. No stack traces or storage details.

### Payload shape (BACK-01)
- **D-12:** Fields: `name` (1-100), `email` (valid, up to 254), `phone` (optional, up to 30), `cityCountry` (up to 100), `languages` (1-5 of `en`/`fr`/`nl`/`de`/`uk`), `helpAreas` (subset of `events`/`translation`/`design`/`outreach`/`other`), `helpNote` (optional, up to 1000), `availability` (up to 500), `position` (required non-empty string, 1-200), `consent` (must be `true`), plus the honeypot field. Body limit 8 KB; non-JSON content type is rejected before parsing.
- **D-13:** The `position` is only checked as a non-empty string in this phase. Phase 15 adds the check against the open list.
- **D-14:** The schema lives in `backend/` only. The page does its own light client checks; no shared package, so the build separation from Phase 13 holds.

### Claude's Discretion
- Validation library (Fastify's built-in JSON Schema via ajv is the default, no new dependency unless needed) and rate-limit plugin vs a small in-memory implementation.
- Route path and file layout inside `backend/src/`.
- Exact stable error code names and message wording.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/notes/forms-backend-architecture.md` - all architecture decisions, storage API hardening, open questions
- `.planning/seeds/SEED-261129-aox-forms-backend-milestone.md` - milestone seed
- `.planning/REQUIREMENTS.md` - BACK-01..04
- `.planning/ROADMAP.md` - Phase 14 goal and success criteria
- `backend/src/app.ts`, `backend/src/app.test.ts`, `backend/src/config.ts`, `backend/src/server.ts` - existing Fastify tracer and conventions
- `.planning/codebase/CONVENTIONS.md`, `.planning/codebase/ARCHITECTURE.md`
- Drive API README and `src/collections/hardening.ts` in `mailbox-org-drive-rest-api` (external repo; not read in this discussion) - auth header, collection schema, create endpoint

</canonical_refs>

<code_context>
## Existing Code Insights

- `backend/` is the `@european-resolve/email-ops` package with Fastify 5, vitest and tsx. `buildApp()` only serves `GET /health`; it takes `{ logger }` options, which suits injecting a stub storage client.
- `config.ts` holds env-driven frozen config for SMTP/IMAP/DMARC; storage settings should be added in the same style.
- No existing validation, CORS or rate-limit code.

</code_context>

<specifics>
## Specific Ideas

- The storage API already has JSON Schema validation, payload limits, a CORS allow-list, a honeypot and a per-IP rate limit. The backend still enforces its own, because it is the public surface now.

</specifics>

<deferred>
## Deferred Ideas

- Self-hosted ALTCHA with a replay store (out of milestone scope)
- Persistent or shared rate-limit store (only if more than one instance runs)
- Deploy config, compose file and hosting runbook (manual step for now)

### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention` - belongs to Phase 17
- `drive-api-sheets-tracer-first` - blocks Phase 15, not this phase

</deferred>

---

*Phase: 14-volunteer-submission-route*
*Context gathered: 2026-11-30*
