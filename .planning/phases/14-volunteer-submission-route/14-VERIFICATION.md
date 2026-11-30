---
phase: 14-volunteer-submission-route
verified: 2026-11-30T13:06:00Z
status: passed
score: 22/22 must-haves verified
covered_files: [".planning/phases/14-volunteer-submission-route/14-01-PLAN.md", ".planning/phases/14-volunteer-submission-route/14-01-SUMMARY.md", ".planning/phases/14-volunteer-submission-route/14-02-PLAN.md", ".planning/phases/14-volunteer-submission-route/14-02-SUMMARY.md", ".planning/phases/14-volunteer-submission-route/14-03-PLAN.md", ".planning/phases/14-volunteer-submission-route/14-03-SUMMARY.md", "backend/.env.example", "backend/src/app.ts", "backend/src/config.ts", "backend/src/server.ts", "backend/src/services/storage.test.ts", "backend/src/services/storage.ts", "backend/src/volunteer.test.ts", "backend/src/volunteer.ts"]
covered_digest: "v4:sha256:e09be4cab3821298811f43ba29bbc56f89ce9ec7fec31c256611e756edd4796a"
behavior_unverified: 0
overrides_applied: 0
re_verification: false
---

# Phase 14: Volunteer submission route Verification Report

**Phase Goal:** A public backend route accepts volunteer submissions, validates them at its own trust boundary and stores them in a dedicated volunteer collection through the internal drive API; browsers never reach the storage API. The position field is schema-checked here; membership in the open list is enforced in Phase 15.

**Verified:** 2026-11-30T13:06:00Z  
**Status:** passed  
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|--------|--------|----------|
| R1 | Valid JSON POST with `Origin: https://european-resolve.org` is stored once and returns `201 { id }` only | ✓ VERIFIED | `volunteer.test.ts` e2e fetch stub + injected store; `createRecord` Bearer + `/v1/volunteer-applications` |
| R2 | Wrong content type, oversized body, or schema failure → 4xx, store not called | ✓ VERIFIED | `describe("payload size, content type and JSON")`, `describe("schema (D-12)")` + `store.not.toHaveBeenCalled()` |
| R3 | Disallowed/missing origin → 403, no store; allowed origin gets CORS without credentials | ✓ VERIFIED | `describe("CORS (BACK-03)")`; backend holds key in `config.storage`, client calls `buildApp` default store only |
| R4 | Filled honeypot or rate limit burst stores nothing | ✓ VERIFIED | `describe("abuse handling (BACK-04)")` including concurrent burst and fake timers |
| P1 | Storage failure → single 503 `storage_unavailable`, no PII in body | ✓ VERIFIED | Handler + test asserts body and `toHaveBeenCalledTimes(1)` |
| P2 | `createRecord` errors expose status only (no key/PII) | ✓ VERIFIED | `storage.test.ts` `it.each` status codes |
| P3 | `server.ts` exit non-zero without `STORAGE_API_*` | ✓ VERIFIED | `throw` in `server.ts`; spawn: empty env → exit 1 with required message |
| P4 | No new backend packages | ✓ VERIFIED | No diff on `backend/package.json` / lock since plan 14-01 base |
| P5 | JSON-only, 8 KB limit, D-11/D-12 errors | ✓ VERIFIED | `app.ts` parsers + `volunteerBody`; tests |
| P6 | `website` honeypot stripped / fake 201 when filled | ✓ VERIFIED | `preValidation` honeypot + tests |
| P7 | Rate limit 10/h/IP, Retry-After, OPTIONS exempt, 10k eviction | ✓ VERIFIED | `rateLimiter` + abuse tests incl. fake timers |
| P8 | `TRUST_PROXY` wired to Fastify `trustProxy` | ✓ VERIFIED | `config.http.trustProxy`, `server.ts`, `describe("client IP (D-03)")` |

**Score:** 22/22 truths verified (0 present, behavior-unverified)

**TDD RED-before-GREEN:** All 14 documented task pairs have `test(14-0x)` commits immediately before matching `feat(14-0x)` commits (`826e1e7`→`441dd82`, `74adb55`→`5067548`, `2d4c027`→`1872c44`, `fd5cdf5`→`5f45a63`, `12094b9`→`218b8a1`, `88b715e`→`ae8346d`, `8a995a7`→`d60cab6`); all commit objects exist on disk.

**Operational acceptance (out of repo, not scored):** ROADMAP SC3 also expects anonymous POST to `https://storage.european-resolve.org/v1/volunteer-applications` from the public internet to fail (401/403/404). That is drive API collection config per plan `user_setup`; not provable from this backend tree alone.

**Flagged prohibitions (judgment tier, human review recommended):**

- No submission copy outside drive collection (no retry/queue/log of submitted values): code shows single `createRecord` attempt and structured error log without body echo; no negative test for log content.
- No silent discard of validated submissions except honeypot: honeypot fake 201 is intentional; other rejections are explicit 4xx/429.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | ----------- | ------ | ------- |
| `backend/src/services/storage.ts` | Drive API create client | ✓ VERIFIED | Bearer, 5s timeout, id-only return |
| `backend/src/volunteer.ts` | Route, schema, guards, limiter | ✓ VERIFIED | Wired hooks order documented in PLAN 03 |
| `backend/src/app.ts` | buildApp, ajv, errors, store default | ✓ VERIFIED | `gsd-tools verify.artifacts` all pass |
| `backend/src/config.ts` | storage + trustProxy | ✓ VERIFIED | |
| `backend/src/server.ts` | fail-fast + listen | ✓ VERIFIED | |
| `backend/src/volunteer.test.ts` | Integration coverage | ✓ VERIFIED | 911 lines, 6 top-level describes |
| `backend/src/services/storage.test.ts` | createRecord contract | ✓ VERIFIED | |
| `backend/.env.example` | STORAGE + TRUST_PROXY docs | ✓ VERIFIED | Contains Cloudflare CIDR example |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `app.ts` | `volunteer.ts` | `registerVolunteer` | ✓ WIRED | Multi-line call; pattern probe false negative, import+usage confirmed |
| `app.ts` | `storage.ts` | default `createRecord(config.storage, …)` | ✓ WIRED | gsd-tools verified |
| `server.ts` | `app.ts` | `trustProxy: config.http.trustProxy` | ✓ WIRED | gsd-tools verified |
| `volunteer.ts` | tests | guards before store | ✓ WIRED | `preValidation`, `onRequest` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| POST handler | `record` | parsed JSON body minus `website` | → `store` → `createRecord` fetch | ✓ FLOWING |
| Success response | `id` | storage 201 body | string id only | ✓ FLOWING |
| 503 response | `error` | static literal | N/A | ✓ (intentional) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Full backend suite | `npm --prefix backend test` | 97 passed (7 files) | ✓ PASS |
| Server storage env guard | `STORAGE_API_URL= STORAGE_API_KEY= node --import tsx backend/src/server.ts` | exit 1, required message | ✓ PASS |

### Probe Execution

Step 7c: SKIPPED (no phase-declared `probe-*.sh` scripts).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| BACK-01 | 14-01, 14-02 | Public route validates size, type, schema | ✓ SATISFIED | Validation + error handler + tests |
| BACK-02 | 14-01 | Browser never hits storage; backend holds key | ✓ SATISFIED | `createRecord`, no browser-facing storage URL |
| BACK-03 | 14-03 | CORS/origin only european-resolve.org | ✓ SATISFIED | `originGuard`, OPTIONS, tests |
| BACK-04 | 14-03 | Rate limit + honeypot before store | ✓ SATISFIED | `rateLimiter`, honeypot, tests |

REQUIREMENTS.md marks BACK-01..04 Complete for Phase 14; implementation matches.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No TBD/FIXME/XXX in phase backend files | — | — |

### Human Verification Required

None for in-repo deliverables. Optional before production: run the drive API anonymous-create curl check from plan 14-01 `user_setup`.

### Gaps Summary

No blocking gaps. Phase 14 ROADMAP goal for backend acceptance, validation, storage proxy, origin guard, and abuse controls is achieved in code with broad Vitest coverage and correct TDD commit ordering.

---

_Verified: 2026-11-30T13:06:00Z_  
_Verifier: Claude (gsd-verifier)_