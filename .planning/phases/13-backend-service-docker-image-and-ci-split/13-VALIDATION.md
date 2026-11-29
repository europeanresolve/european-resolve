---
phase: "13"
slug: "backend-service-docker-image-and-ci-split"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^4.1.5, `environment: "node"` |
| **Config file** | `backend/vitest.config.ts` (no change needed) |
| **Quick run command** | `cd backend && npx vitest run src/app.test.ts` |
| **Full suite command** | `cd backend && npm run typecheck && npm test` |
| **Estimated runtime** | ~10 seconds (docker smoke adds ~60 seconds) |

---

## Sampling Rate

- **After every task commit:** Run `cd backend && npm test`
- **After every plan wave:** Run `cd backend && npm run typecheck && npm test` plus the docker smoke commands (BE-02, BE-03)
- **Before `/gsd-verify-work`:** Full suite must be green and a branch push shows `backend.yml` green (test + build-only image)
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

Task IDs are filled in by the planner; requirement rows come from 13-RESEARCH.md § Validation Architecture.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD | TBD | TBD | BE-01 | — | N/A | unit (`app.inject`) | `cd backend && npx vitest run src/app.test.ts` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | BE-01 | — | N/A | unit | `cd backend && npm test` | ✅ | ⬜ pending |
| TBD | TBD | TBD | BE-02 | — | N/A | smoke (docker) | docker build + run + `/health` fetch + `docker stop` exit code 0 | n/a | ⬜ pending |
| TBD | TBD | TBD | BE-03 | — | image contains no `.env` | smoke (docker) | `docker run --rm er-backend sh -c 'ls -a /app'` | n/a | ⬜ pending |
| TBD | TBD | TBD | CI-01 | — | `packages: write` only on image job | manual-ish | `gh run list --workflow backend.yml -L 1` | n/a | ⬜ pending |
| TBD | TBD | TBD | CI-02 | — | N/A | manual | `gh run list --workflow ci.yml` after backend-only push | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `backend/src/app.test.ts` — RED tests for BE-01
- [ ] `typecheck` script in `backend/package.json` (needed by backend.yml)
- Framework install: none (vitest present)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| `backend.yml` runs tests then builds; pushes only on `main` | CI-01 | Needs a real GitHub Actions run | Push branch, `gh run list --workflow backend.yml -L 1`; after merge check ghcr tags `main`, `sha-…` |
| `ci.yml` skipped for backend-only pushes | CI-02 | Needs a real push to `main` | After a backend-only push: `gh run list --workflow ci.yml` shows no new run |
| Cloudflare build watch paths exclude `backend/**` | OPS-01 | Cloudflare dashboard setting | Human checkpoint in the Cloudflare Pages dashboard |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
