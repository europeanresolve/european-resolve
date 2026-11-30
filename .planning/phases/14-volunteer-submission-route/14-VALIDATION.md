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
| 14-xx-xx | xx | x | BACK-01 | T-14-xx | non-JSON → 415, >8 KB → 413, schema fail → 400; store not called | unit (inject) | `cd backend && npx vitest run src/volunteer.test.ts` | ❌ W0 | ⬜ pending |
| 14-xx-xx | xx | x | BACK-02 | T-14-xx | Bearer key sent only to drive API; only `id` returned; failures → 503 without leaking | unit (fetch stub) | `cd backend && npx vitest run src/services/storage.test.ts` | ❌ W0 | ⬜ pending |
| 14-xx-xx | xx | x | BACK-03 | T-14-xx | ACAO only for `https://european-resolve.org`; other/missing origin → 403 | unit (inject) | `cd backend && npx vitest run src/volunteer.test.ts` | ❌ W0 | ⬜ pending |
| 14-xx-xx | xx | x | BACK-04 | T-14-xx | honeypot → fake 201, nothing stored; 11th POST/IP/hour → 429 | unit (inject) | `cd backend && npx vitest run src/volunteer.test.ts` | ❌ W0 | ⬜ pending |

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
