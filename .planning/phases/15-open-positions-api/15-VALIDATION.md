---
phase: "15"
slug: "open-positions-api"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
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

Filled in by the planner from `15-RESEARCH.md` § Validation Architecture (Phase Requirements → Test Map). Task IDs are assigned once PLAN.md files exist.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 15-xx-xx | — | — | POS-01 | — | `readSheet` sends Bearer, throws on non-200 | unit | `npm --prefix backend test -- src/services/storage.test.ts` | ❌ W0 | ⬜ pending |
| 15-xx-xx | — | — | POS-01 | — | headers/rows parsed per D-04, D-07, D-08 | unit | `npm --prefix backend test -- src/positions.test.ts` | ❌ W0 | ⬜ pending |
| 15-xx-xx | — | — | POS-01 | — | `GET /positions` 200/503, CORS only for allowed origins | integration | `npm --prefix backend test -- src/positions.test.ts` | ❌ W0 | ⬜ pending |
| 15-xx-xx | — | — | POS-02 | — | unlisted position → 400, sheet unreadable → 503, nothing stored | integration | `npm --prefix backend test -- src/volunteer.test.ts` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `backend/src/positions.test.ts` — new file: parse unit tests + `GET /positions` route tests
- [ ] `backend/src/volunteer.test.ts` — fixtures (`setup()`, client-IP tests, end-to-end POST, max-length test) gain a `readPositions` stub before the RED that enables the POST check

*No framework install needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Adding/removing a row in the real `positions.xlsx` changes `GET /positions` | POS-01 | Needs the deployed drive API with `<mount>:read` grant and `policy: apiKey` mount | Set `POSITIONS_SHEET_PATH`, edit the sheet, wait for drive API TTL, `curl /positions` |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
