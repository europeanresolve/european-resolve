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
| 13-01-01 | 13-01 | 1 | (T-13-SC) | T-13-SC | fastify installed only after human approval | checkpoint (blocking-human) | n/a (human reply `fastify_ok=VERSION`) | n/a | ⬜ pending |
| 13-01-02 | 13-01 | 1 | BE-01 | T-13-03 | `/health` body is exactly `{"status":"ok"}` | unit (`app.inject`), TDD | `npm --prefix backend test -- src/app.test.ts` | ❌ W0 (created RED in this task) | ⬜ pending |
| 13-01-02 | 13-01 | 1 | BE-01 | — | N/A | unit (full suite, 16 tests) | `npm --prefix backend test` and `npm --prefix backend run typecheck` | ✅ | ⬜ pending |
| 13-01-02 | 13-01 | 1 | BE-02 | — | N/A | smoke (docker) | build, run with `-p 13999:3000`, curl `/health`, `docker stop`, exit code 0 | n/a | ⬜ pending |
| 13-01-03 | 13-01 | 1 | BE-03 | T-13-01, T-13-02 | runs as `node`, no `.env*` in `/app` or build context | smoke (docker) | preview to `output/p.html`, DMARC dry run to credentials error, `id -un; ls -a /app`, canary context build | n/a | ⬜ pending |
| 13-02-01 | 13-02 | 2 | CI-01, CI-02 | T-13-05, T-13-06 | main-only login/push, `packages: write` only on image job | structural (js-yaml assert) | `node -e '…js-yaml… workflows ok'` (see 13-02 Task 1) | n/a | ⬜ pending |
| 13-02-03 | 13-02 | 2 | CI-01 | T-13-05 | branch run builds without login or push | CI run (gh) | `gh run list --branch BRANCH --commit SHA` → Backend run: test/image success, `login=skipped` | n/a | ⬜ pending |
| 13-02-02 | 13-02 | 2 | OPS-01 | — | N/A | checkpoint (human-action) | n/a (dashboard; reply `cf_watch_paths=set`) | n/a | ⬜ pending |
| 13-03-02 | 13-03 | 3 | CI-01 | T-13-09 | image pushed only from main after tests | CI run (gh) | `gh run list --workflow backend.yml --branch main --commit SHA` + image job log shows `:main` and `:sha-<short>` | n/a | ⬜ pending |
| 13-03-02 | 13-03 | 3 | CI-02 | — | N/A | CI run (gh) positive control + UAT human-check | `gh run list --workflow ci.yml --branch main --commit SHA` passes; live backend-only negative deferred to UAT | n/a | ⬜ pending |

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
