---
phase: "15"
slug: "open-positions-api"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: true
wave_0_complete: false
created: "2026-11-30"
---

# Phase 15 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.11 (`environment: "node"`) |
| **Config file** | `backend/vitest.config.ts` |
| **Quick run command** | `npm --prefix backend test -- src/positions.test.ts src/volunteer.test.ts src/services/storage.test.ts` |
| **Full suite command** | `npm --prefix backend run typecheck && npm --prefix backend test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm --prefix backend test -- src/positions.test.ts src/volunteer.test.ts src/services/storage.test.ts`
- **After every plan wave:** Run `npm --prefix backend run typecheck && npm --prefix backend test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

Filled in by the planner from `15-RESEARCH.md` § Validation Architecture (Phase Requirements → Test Map). `readSheet` is tested through the route (stubbed `fetch` with the real reader) in `positions.test.ts`, so `services/storage.test.ts` is unchanged.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 15-01-01 | 01 | 1 | POS-01 | T-15-02 | `GET /positions` reads `STORAGE_API_URL + POSITIONS_SHEET_PATH` with Bearer and timeout, re-read per request | e2e (inject, stubbed fetch) | `npm --prefix backend test -- src/positions.test.ts` | ❌ W0 (created by this task) | ⬜ pending |
| 15-01-02 | 01 | 1 | POS-01 | T-15-04, T-15-06 | headers/rows parsed per D-04, D-07, D-08; warnings carry row number and reason only | unit | `npm --prefix backend test -- src/positions.test.ts -t "parsePositions"` | ✅ after 15-01-01 | ⬜ pending |
| 15-01-03 | 01 | 1 | POS-01 | T-15-01, T-15-03, T-15-05, T-15-06, T-15-SC | 503 `positions_unavailable` (no-store) never an empty list; ACAO only for allowed origins; never 403 | integration | `npm --prefix backend test -- src/positions.test.ts` | ✅ after 15-01-01 | ⬜ pending |
| 15-02-01 | 02 | 2 | POS-02 | T-15-07 | unlisted position → 400 `fields.position: "enum"`, nothing stored; default wiring reads the sheet before the POST | integration | `npm --prefix backend test -- src/volunteer.test.ts` | ✅ | ⬜ pending |
| 15-02-02 | 02 | 2 | POS-02 | T-15-08, T-15-09, T-15-11 | sheet unreadable → 503, nothing stored; trimmed exact match; no sheet read on 403/429/honeypot/schema failure | integration | `npm --prefix backend test -- src/volunteer.test.ts -t "position check edges"` | ✅ | ⬜ pending |
| 15-02-03 | 02 | 2 | POS-01, POS-02 | T-15-10, T-15-12, T-15-SC | POST guard and GET CORS share one exact-match origin Set; startup requires `POSITIONS_SHEET_PATH` | integration | `npm --prefix backend test -- src/volunteer.test.ts -t "allowed origins \(D-20\)"` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `backend/src/positions.test.ts` — new file: parse unit tests + `GET /positions` route tests (created by task 15-01-01)
- [ ] `backend/src/volunteer.test.ts` — fixtures (`setup()`, client-IP tests, end-to-end POST, max-length test) gain a `readPositions` stub in the RED commit of task 15-02-01, before the GREEN that enables the POST check

*No framework install needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Adding/removing a row in the real `positions.xlsx` changes `GET /positions` | POS-01 | Needs the deployed drive API with `<mount>:read` grant and `policy: apiKey` mount | Set `POSITIONS_SHEET_PATH`, edit the sheet, wait for drive API TTL, `curl /positions` |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
