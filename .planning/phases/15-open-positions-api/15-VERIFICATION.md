---
phase: 15-open-positions-api
verified: 2026-11-30T15:00:00Z
status: passed
score: 18/18 must-haves verified
covered_files: [
  ".planning/phases/15-open-positions-api/15-01-PLAN.md",
  ".planning/phases/15-open-positions-api/15-01-SUMMARY.md",
  ".planning/phases/15-open-positions-api/15-02-PLAN.md",
  ".planning/phases/15-open-positions-api/15-02-SUMMARY.md",
  "backend/.env.example",
  "backend/src/app.ts",
  "backend/src/config.ts",
  "backend/src/positions.test.ts",
  "backend/src/positions.ts",
  "backend/src/server.ts",
  "backend/src/services/storage.ts",
  "backend/src/volunteer.test.ts",
  "backend/src/volunteer.ts"
]
covered_digest: "v4:sha256:3e780dbce3f31b52617cf77a10a54c44ebeb5b7ebe1ff388eec17a9b1018a498"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 15: Open positions API Verification Report

**Phase Goal:** The backend serves the currently open positions from `positions.xlsx`, and only a submission that names exactly one of them is accepted.

**Verified:** 2026-11-30T15:00:00Z

**Status:** passed

**Re-verification:** No (initial verification)

## Goal Achievement

### Roadmap success criteria

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | `GET /positions` returns title, description, time commitment, location, optional deadline; sheet row changes affect the next response | ✓ VERIFIED | `positions.test.ts` POS-01 e2e + `reads the sheet again on every request`; `parsePositions` unit tests D-04–D-08 |
| 2 | Submission naming exactly one listed position is stored with that position | ✓ VERIFIED | `volunteer.test.ts` `stores a submission naming a listed position`; default-wiring e2e with dual `fetch` |
| 3 | Unknown, multi, empty, removed, or wrong-case positions rejected; nothing stored | ✓ VERIFIED | `position check edges (POS-02)` cases; `rejects an unlisted position` asserts no echo in body |

### Plan 15-01 must-haves (POS-01)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | GET 200 body shape; drive read with Bearer + 5 s timeout (D-01–D-03) | ✓ VERIFIED | `readSheet` in `storage.ts`; `serves the sheet rows` + fetch stub in `positions.test.ts` |
| 2 | Every GET re-reads sheet (D-13) | ✓ VERIFIED | `reads the sheet again on every request` (3 injects, `readPositions` called 3×) |
| 3 | Header normalisation; missing required column → unreadable (D-04) | ✓ VERIFIED | `parsePositions` tests `matches headers ignoring case and spaces`; throws on missing Title/Description/Time commitment/Location |
| 4 | Row skip warnings; blank rows; duplicate title (D-05, D-07, D-08) | ✓ VERIFIED | `parsePositions` skip/duplicate/warning tests |
| 5 | Deadline mapping; past deadlines served (D-06) | ✓ VERIFIED | Deadline format tests incl. `2020-01-01` |
| 6 | Unreadable → 503 `positions_unavailable` + `no-store`; valid empty → 200 `[]` (D-14) | ✓ VERIFIED | HTTP surface tests; `empty valid sheet` |
| 7 | 200 → `Cache-Control: public, max-age=60` (D-18); 15 GETs no rate limit (D-19) | ✓ VERIFIED | cache header assertions; `no rate limit` loop (15×200) |
| 8 | GET never 403; selective ACAO; `Vary: Origin` on all responses (D-17, D-20) | ✓ VERIFIED | `no Origin`, `other origin is served without CORS`, `503 keeps CORS` |
| 9 | `allowedOrigins` = site + trimmed `EXTRA_ALLOWED_ORIGINS` (D-20) | ✓ VERIFIED | `parses EXTRA_ALLOWED_ORIGINS` in `positions.test.ts`; `config.ts` |

### Plan 15-02 must-haves (POS-02)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Listed title → 201 stored with exact title (SC2, D-09, D-11) | ✓ VERIFIED | POS-02 store test; `store` called with trimmed `valid` |
| 2 | Unlisted/removed/multi/case → 400 `fields.position: enum`, no store, no echo (SC3, D-10, D-12) | ✓ VERIFIED | Edge cases + `res.body).not.toContain` |
| 3 | Schema-invalid position never reads sheet; empty sheet → all 400 enum | ✓ VERIFIED | `schema failure` + `empty sheet rejects every position` |
| 4 | Exact trim equality; stored title trimmed (D-10) | ✓ VERIFIED | `trims the submitted position` |
| 5 | Sheet failure on POST → 503, no store (D-15) | ✓ VERIFIED | `sheet unreadable on submit`, `invalid sheet on submit` |
| 6 | Honeypot/origin/rate/schema skip sheet; past deadline OK (D-16, D-06) | ✓ VERIFIED | D-16 guard tests in `position check edges` |
| 7 | Default wiring: GET sheet then POST collection (D-01, D-02, D-13) | ✓ VERIFIED | `stores a valid submission through the drive API` (`fetchMock` 2 calls, URLs/auth) |
| 8 | POST/OPTIONS share allowed Set with GET; 403 otherwise (D-20) | ✓ VERIFIED | `allowed origins (D-20)` + `one list serves both routes` |
| 9 | Server requires `POSITIONS_SHEET_PATH`; `.env.example` docs | ✓ VERIFIED | `server.ts` throws if `!config.storage.positionsPath`; `.env.example` lines for path, extras, grant |

**Score:** 18/18 plan must-haves verified (3/3 roadmap success criteria met)

### Judgment-tier prohibitions (PLAN)

| Prohibition | Disposition | Evidence |
|-------------|-------------|----------|
| 15-01: MUST NOT return 200/partial data when sheet unreadable | Verified (tests) | 503 on drive errors, non-JSON, missing columns; no 200-with-fake-empty on failures |
| 15-02: MUST NOT store without successful sheet read | Verified (tests) | 503 paths never call `store`; D-16 order guards |
| 15-02: MUST NOT fuzzy/case-fold position matching | Verified (tests) | `other letter case is rejected`; `Set.has` on exact trimmed title only |

*Human review recommended for prohibition wording in production deploy checklist; automated suite exercises the behaviors.*

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | ----------- | ------ | ------- |
| `backend/src/services/storage.ts` | `readSheet` | ✓ VERIFIED | 46 lines; Bearer + 5 s timeout; throws on non-200 / no items |
| `backend/src/positions.ts` | route + parsing + CORS | ✓ VERIFIED | 172 lines; `parsePositions`, `registerPositions` |
| `backend/src/positions.test.ts` | POS-01 coverage | ✓ VERIFIED | gsd-tools artifact pass; 43+ cases |
| `backend/src/app.ts` | shared reader + Set | ✓ VERIFIED | `readSheet` default; `registerPositions` + `registerVolunteer(..., readPositions, allowed)` |
| `backend/src/config.ts` | paths + origins | ✓ VERIFIED | `positionsPath`, `allowedOrigins` |
| `backend/src/volunteer.ts` | position check + `originGuard` | ✓ VERIFIED | Handler uses `parsePositions` + `titles.has(position)` |
| `backend/src/volunteer.test.ts` | POS-02 + D-20 | ✓ VERIFIED | 90 tests in file; POS-02 blocks present |
| `backend/src/server.ts` | startup guard | ✓ VERIFIED | Throws before `listen` when path missing |
| `backend/.env.example` | env docs | ✓ VERIFIED | `POSITIONS_SHEET_PATH`, `EXTRA_ALLOWED_ORIGINS` |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `app.ts` | `storage.ts` | default `readSheet(config.storage, config.storage.positionsPath)` | ✓ WIRED | gsd-tools pattern match |
| `app.ts` | `positions.ts` | `registerPositions(app, readPositions, allowed)` | ✓ WIRED | gsd-tools pattern match |
| `app.ts` | `config.ts` | `Set(opts.allowedOrigins ?? config.http.allowedOrigins)` | ✓ WIRED | gsd-tools pattern match |
| `volunteer.ts` | `positions.ts` | `parsePositions(await readPositions(), ...)` | ✓ WIRED | gsd-tools pattern match |
| `app.ts` | `volunteer.ts` | same `readPositions` + `allowed` | ✓ WIRED | `registerVolunteer(app, store, readPositions, allowed)` |
| `server.ts` | `config.ts` | `config.storage.positionsPath` guard | ✓ WIRED | module-load throw |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `GET /positions` | `positions[]` | `readPositions()` → `parsePositions` | Stubbed `fetch` / injected reader in tests; production path `readSheet` | ✓ FLOWING |
| `POST /volunteer-applications` | `position` stored | `readPositions` + title `Set` | Injected reader / dual `fetch` in e2e | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Full backend suite | `npm --prefix backend test` | 161 passed, 8 files | ✓ PASS |
| TypeScript | `npm --prefix backend run typecheck` | exit 0 | ✓ PASS |
| POS-01 e2e | vitest list → `GET /positions (POS-01)` | cases present | ✓ PASS |
| POS-02 edges | vitest list → `position check edges` | 14 cases | ✓ PASS |

### Probe Execution

Step 7c: SKIPPED (no phase-declared probes; not a migration/tooling phase)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| POS-01 | 15-01 | `GET /positions` serves open positions from sheet | ✓ SATISFIED | Route + tests + `readSheet` |
| POS-02 | 15-02 | Submission must name exactly one listed position | ✓ SATISFIED | Handler check + POS-02 test suite |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None | — | Phase files clean (no TBD/FIXME/stub handlers) |

### Human Verification Required

None. Unit/inject tests cover HTTP surface, parsing, CORS, position membership, and default wiring.

### Gaps Summary

No gaps. Phase goal achieved in `backend/`. Live drive API TTL and production `POSITIONS_SHEET_PATH` remain deployment concerns (documented in 15-02 `user_setup`), outside this codebase verification.

---

_Verified: 2026-11-30T15:00:00Z_

_Verifier: Claude (gsd-verifier)_