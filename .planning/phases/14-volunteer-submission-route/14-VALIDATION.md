---
phase: "14"
slug: "volunteer-submission-route"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-30"
---

# Phase 14 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.x (`environment: "node"`, include `src/**/*.test.ts`) |
| **Config file** | `backend/vitest.config.ts` |
| **Quick run command** | `cd backend && npx vitest run src/volunteer.test.ts src/services/storage.test.ts` |
| **Full suite command** | `cd backend && npm run typecheck && npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd backend && npx vitest run src/volunteer.test.ts src/services/storage.test.ts`
- **After every plan wave:** Run `cd backend && npm run typecheck && npm test`
- **Before `/gsd-verify-work`:** Full suite must be green and the Docker image builds in `backend.yml`
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

Filled in by the planner from 14-RESEARCH.md `## Validation Architecture` → Phase Requirements Test Map.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 14-01-01 | 01 | 1 | BACK-01, BACK-02 | T-14-02 | tracer: valid JSON → one drive POST with `Authorization: Bearer` → 201 `{id}` only, even when the drive returns the full record | e2e (inject + fetch stub) | `npm --prefix backend test -- src/volunteer.test.ts` | ❌ W0 | ⬜ pending |
| 14-01-02 | 01 | 1 | BACK-02 | T-14-01, T-14-03, T-14-05 | createRecord throws status-only errors (no key, no data); route → 503 `storage_unavailable` after one attempt | unit (fetch stub) | `npm --prefix backend test -- src/services/storage.test.ts src/volunteer.test.ts` | ❌ W0 | ⬜ pending |
| 14-01-03 | 01 | 1 | BACK-02 | T-14-01, T-14-SC | server refuses to start without `STORAGE_API_URL`/`STORAGE_API_KEY`; no dependency added | smoke (spawn) | `npm --prefix backend run typecheck` (+ spawn check in 14-01 Task 3) | n/a | ⬜ pending |
| 14-02-01 | 02 | 2 | BACK-01 | T-14-09, T-14-10, T-14-11 | non-JSON → 415, 8192 B ok / 8193 B → 413, bad JSON → 400 `invalid_json`; store not called | unit (inject) | `npm --prefix backend test -- src/volunteer.test.ts -t "payload size, content type and JSON"` | ❌ W0 | ⬜ pending |
| 14-02-02 | 02 | 2 | BACK-01 | T-14-07, T-14-08, T-14-12 | D-12 schema → 400 `validation_failed` + `fields`; no coercion, no unknown keys; max lengths pass; `website` never stored | unit (inject) | `npm --prefix backend test -- src/volunteer.test.ts -t "schema \(D-12\)"` | ❌ W0 | ⬜ pending |
| 14-03-01 | 03 | 3 | BACK-03 | T-14-14, T-14-15 | ACAO only for `https://european-resolve.org` (also on errors); other/missing origin → 403; preflight 204 | unit (inject) | `npm --prefix backend test -- src/volunteer.test.ts -t "CORS \(BACK-03\)"` | ❌ W0 | ⬜ pending |
| 14-03-02 | 03 | 3 | BACK-04 | T-14-16, T-14-18 | honeypot → fake 201, nothing stored; 11th POST/IP/hour → 429 + `Retry-After`; window reset; Map capped at 10 000 | unit (inject) | `npm --prefix backend test -- src/volunteer.test.ts -t "abuse handling \(BACK-04\)"` | ❌ W0 | ⬜ pending |
| 14-03-03 | 03 | 3 | BACK-04 | T-14-17, T-14-19 | limit keys on XFF client only behind a trusted hop; forged XFF ignored; off by default | unit (inject) | `npm --prefix backend test -- src/volunteer.test.ts -t "client IP \(D-03\)"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `backend/src/volunteer.test.ts` — covers BACK-01, BACK-03, BACK-04
- [ ] `backend/src/services/storage.test.ts` — covers BACK-02

*No framework install or config change needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| No anonymous create on `storage.european-resolve.org` | BACK-02 | Depends on live drive API collection config, not in this repo | `curl -i -X POST https://storage.european-resolve.org/v1/volunteer-applications -H 'Content-Type: application/json' -d '{}'` returns 401/403/404, never 201 |
| `TRUST_PROXY` matches the real hosting topology | BACK-04 | Depends on manual hosting choice (Cloudflare direct / reverse proxy / tunnel) | Two POSTs from different public IPs are counted separately in server logs |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
