---
phase: 13-backend-service-docker-image-and-ci-split
verified: 2026-11-30T06:30:00Z
status: human_needed
score: 12/14 must-haves verified
covered_files:
  - ".github/workflows/backend.yml"
  - ".github/workflows/ci.yml"
  - ".planning/phases/13-backend-service-docker-image-and-ci-split/13-01-PLAN.md"
  - ".planning/phases/13-backend-service-docker-image-and-ci-split/13-01-SUMMARY.md"
  - ".planning/phases/13-backend-service-docker-image-and-ci-split/13-02-PLAN.md"
  - ".planning/phases/13-backend-service-docker-image-and-ci-split/13-02-SUMMARY.md"
  - ".planning/phases/13-backend-service-docker-image-and-ci-split/13-03-PLAN.md"
  - ".planning/phases/13-backend-service-docker-image-and-ci-split/13-03-SUMMARY.md"
  - "backend/.dockerignore"
  - "backend/Dockerfile"
  - "backend/package.json"
  - "backend/src/app.test.ts"
  - "backend/src/app.ts"
  - "backend/src/server.ts"
covered_digest: "v4:sha256:cb7f043cf437859a95a0b52b0828962bf51f55d509fd5ec0fa1958f1f8f44de4"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "CI-02 and OPS-01 live negative: on the first later push to main that changes only files under backend/, run `gh run list --workflow ci.yml --commit THAT_SHA` and `gh run list --workflow backend.yml --commit THAT_SHA`; look at the Cloudflare Pages deployment list for that sha."
    expected: "ci.yml has no run for that sha; backend.yml has a run; Cloudflare Pages shows the build skipped."
    why_human: "No push in this phase touched only backend/**. The merge push changed ci.yml and .planning/, so it correctly started site CI. A negative (absence of a run) cannot be observed on a branch or from static YAML. The plan tagged this verification: backstop."
  - test: "OPS-01 Cloudflare Pages build watch paths: in the Cloudflare dashboard (Pages project, Settings, Builds, Build watch paths) confirm include `*` and exclude `backend/*`."
    expected: "Exclude entry `backend/*` is present."
    why_human: "Dashboard-only setting, not in the repo. The only repo evidence is the todo moved to .planning/todos/completed/ and the executor's note that the human set it. Production returns 200 on /, /about and /privacy, which says nothing about the watch paths."
  - test: "ghcr package visibility decision: in GitHub org Packages, european-resolve-backend, confirm that public is intended."
    expected: "Owner confirms public (image holds only public repo source and no secrets), or makes it private and plans `docker login ghcr.io` with a read:packages token on the host."
    why_human: "Policy decision. Verifier confirmed the package is currently anonymously pullable (OCI index returned with an empty DOCKER_CONFIG, exit 0)."
audit_acknowledged:
  milestone: v1.1
  at: 2026-11-30
  status: human_needed
---

# Phase 13: Backend service, Docker image and CI split Verification Report

**Phase Goal:** `backend/` runs as a self-hosted TypeScript (Fastify) service built into a Docker image on ghcr.io by a new `backend.yml` workflow (paths `backend/**`, tests, then buildx push on `main`), while `ci.yml` ignores `backend/**` and the existing email scripts still run from the same image.
**Verified:** 2026-11-30
**Status:** human_needed
**Re-verification:** No, initial verification

The code, workflows and published image all exist and work. No truth failed. Two items the plans recorded as pending live checks (the backend-only push negative for CI-02 and OPS-01, and the ghcr visibility decision) are reported as human_needed, plus the Cloudflare dashboard setting, which cannot be seen from the repo.

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
| -- | ----- | ------ | -------- |
| 1 | `GET /health` returns 200 `{"status":"ok"}`; tests use `app.inject` without a port (BE-01) | VERIFIED | `backend/src/app.ts` registers the route; `backend/src/app.test.ts` has 2 inject tests (200 body, 404). Ran `npm test` in `backend/`: 5 files, 16 tests pass. `npm run typecheck` clean. |
| 2 | Server listens on `0.0.0.0`, `PORT` default 3000, exits cleanly on SIGTERM (BE-02) | VERIFIED | `server.ts` reads `PORT` (default 3000) and `HOST` (default `0.0.0.0`), registers SIGTERM/SIGINT handlers that `app.close()` then `process.exit(0)`. Behavior run by the verifier: started with `PORT=38123`, curl returned `{"status":"ok"}`, SIGTERM gave `exit=0`. Dockerfile CMD is exec form so node is PID 1. |
| 3 | Image default command is the server (BE-03) | VERIFIED | `Dockerfile` `CMD ["node","--import","tsx","src/server.ts"]`; `package.json` `start` matches. |
| 4 | Both email scripts still run from the image (BE-03) | VERIFIED | Pulled the published `ghcr.io/europeanresolve/european-resolve-backend:main` (linux/amd64): `npm run send-deployment-update -- --preview --out output/p.html` printed `Preview written to output/p.html` (needs a recipients TSV, which is existing script behavior, supplied via `DEPLOYMENT_RECIPIENTS_TSV`); `npm run process-dmarc-reports -- --dry-run` stopped at `IMAP_USER and IMAP_PASS must be set`. No module errors, no `npm notice`. |
| 5 | No secrets in the image; runs as `node` (BE-03) | VERIFIED | Published image: `id -un` is `node`, `/app` holds `node_modules output package-lock.json package.json src tsconfig.json`, no `.env*`. `.dockerignore` excludes `node_modules`, `.env*`, `output`, preview HTML. |
| 6 | Only fastify (plus tsx moved to dependencies) added; name and typescript, @types/*, vitest unchanged (T-13-SC) | VERIFIED | `git diff e9daf27d..HEAD -- backend/package.json`: adds `fastify`, moves `tsx` to dependencies, adds `start` and `typecheck` scripts. Nothing else. No tsc build, no dist, single-stage Dockerfile. |
| 7 | `backend.yml` triggers on push for `backend/**` and itself, runs typecheck and tests on Node 26, then the `image` job (CI-01) | VERIFIED | File read: `on.push.paths`, job `test` (`npm ci`, `npm run typecheck`, `npm test`, working-directory `backend`), job `image` with `needs: test`, `context: backend`. No `pull_request` trigger. |
| 8 | Login and push happen only for a push to `refs/heads/main`; permissions least-privilege (CI-01) | VERIFIED | `docker/login-action` `if:` and `push:` both gated on `push` event and `refs/heads/main`. Workflow `contents: read`; `packages: write` only on the `image` job. Confirmed live with `gh`: branch run 46323320373 login `skipped`, main run 46356930909 login `success`. |
| 9 | Branch run green with push skipped (CI-01) | VERIFIED | `gh run view 46323320373`: test success, image success, login skipped, head sha `48a86e8`. |
| 10 | `ci.yml` keeps `branches: [main]`, quality steps unchanged, adds `paths-ignore` for `backend/**` and `backend.yml` (CI-02, static) | VERIFIED | File read: `on.push.branches: [main]`, `paths-ignore: ["backend/**", ".github/workflows/backend.yml"]`, seven quality steps. |
| 11 | Image on ghcr.io after tests pass on `main`, tags `main` and `sha-<short>` (CI-01) | VERIFIED | Run 46356930909 on main sha `085c464`: test success then image success with login success. Anonymous `docker manifest inspect ...:main` returns an OCI image index (exit 0), so the image exists on ghcr.io. `git ls-remote origin refs/heads/main` returns `085c464`. |
| 12 | Site CI still runs for non-backend changes; production unaffected (CI-02 positive control) | VERIFIED | `gh run list`: CI run 46356930987 for `085c464` concluded success; `pages-build-deployment` success. `https://european-resolve.org/`, `/about`, `/privacy` all returned 200 when checked. |
| 13 | Cloudflare Pages build watch paths exclude `backend/*` (OPS-01) | UNCERTAIN (human) | Dashboard setting; not verifiable from the repo. Todo `cloudflare-watch-paths-exclude-backend.md` is in `.planning/todos/completed/` and absent from `pending/`. See human item 2. |
| 14 | A backend-only push to `main` starts no site CI and Cloudflare skips the build (CI-02, OPS-01 live negative) | UNCERTAIN (human) | Plan-tagged backstop; not observed yet. Static `paths-ignore` is correct, but the live skip is unproven. See human item 1. |

**Score:** 12/14 truths verified (0 present, behavior-unverified; 2 routed to human verification)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `backend/src/app.ts` | `buildApp()` with `GET /health` | VERIFIED | 7 lines, real route, imported by `server.ts` and tests |
| `backend/src/server.ts` | listen + signal handling | VERIFIED | Wired to `buildApp`, started by Dockerfile CMD and `npm start` |
| `backend/src/app.test.ts` | inject tests | VERIFIED | 2 tests, passing |
| `backend/Dockerfile` | single-stage node:26-slim, CMD server | VERIFIED | Built by CI; published image works |
| `backend/.dockerignore` | exclude secrets/output | VERIFIED | Present, 4 entries |
| `.github/workflows/backend.yml` | test then image | VERIFIED | Ran green on branch and main |
| `.github/workflows/ci.yml` | paths-ignore backend | VERIFIED | Present |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `server.ts` | `app.ts` | `import { buildApp } from "./app.js"` | WIRED |
| `Dockerfile` | `server.ts` | `CMD ["node","--import","tsx","src/server.ts"]` | WIRED |
| `package.json` | `server.ts` | `scripts.start` | WIRED |
| `backend.yml` | `backend/package.json` | `npm run typecheck` / `npm test` in `backend` | WIRED |
| `backend.yml` | `backend/Dockerfile` | `context: backend` | WIRED |

### Data-Flow Trace (Level 4)

Not applicable: `/health` returns a constant by design; no dynamic data rendered.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Backend tests | `npm test` in `backend/` | 16/16 pass | PASS |
| Typecheck | `npm run typecheck` | clean | PASS |
| Local server health + SIGTERM | `PORT=38123 node --import tsx src/server.ts`, curl, `kill -TERM` | `{"status":"ok"}`, exit 0 | PASS |
| Published image, preview script | `docker run ...:main npm run send-deployment-update -- --preview --out output/p.html` | `Preview written to output/p.html` | PASS |
| Published image, dmarc script | `docker run ...:main npm run process-dmarc-reports -- --dry-run` | `IMAP_USER and IMAP_PASS must be set` | PASS |
| Anonymous pull | `docker manifest inspect ...:main` (empty DOCKER_CONFIG) | OCI index, exit 0 | PASS |

### Probe Execution

SKIPPED: no `scripts/*/tests/probe-*.sh` declared or present.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| BE-01 | 13-01 | Fastify app, `/health`, inject tests | SATISFIED | Truth 1 |
| BE-02 | 13-01 | listen 0.0.0.0:PORT, SIGTERM clean | SATISFIED | Truth 2 |
| BE-03 | 13-01 | Dockerfile, scripts run, no secrets | SATISFIED | Truths 3-5 |
| CI-01 | 13-02, 13-03 | backend.yml tests then buildx, push only on main | SATISFIED | Truths 7-9, 11 |
| CI-02 | 13-02, 13-03 | ci.yml does not run for backend-only pushes | SATISFIED statically; live negative pending | Truths 10, 12; human item 1 |
| OPS-01 | 13-02 | Cloudflare watch paths exclude backend | NEEDS HUMAN | Truths 13-14; human items 1, 2 |

All six phase IDs appear in plan frontmatter and in REQUIREMENTS.md (marked `[x]` and "Complete" in the traceability table). No orphaned requirements mapped to Phase 13. Note: REQUIREMENTS.md marks CI-02 and OPS-01 complete, but the live negative is still unobserved; those checkboxes are ahead of the evidence.

### Anti-Patterns Found

None. No TBD/FIXME/XXX/TODO markers in the phase's modified files; no stubs.

### Human Verification Required

#### 1. Backend-only push negative (CI-02, OPS-01)

**Test:** On the first later push to `main` that changes only `backend/**`, run `gh run list --workflow ci.yml --commit THAT_SHA` and `gh run list --workflow backend.yml --commit THAT_SHA`, and check Cloudflare Pages for that sha.
**Expected:** No `ci.yml` run; a `backend.yml` run; Cloudflare build skipped.
**Why human:** Absence of a run only shows on a real backend-only push to main (every main push deploys, so it must not be forced for testing).

#### 2. Cloudflare Pages build watch paths (OPS-01)

**Test:** Cloudflare dashboard, Pages project, Settings, Builds, Build watch paths.
**Expected:** include `*`, exclude `backend/*`.
**Why human:** Dashboard-only setting.

#### 3. ghcr package visibility decision

**Test:** GitHub org Packages, `european-resolve-backend`, visibility.
**Expected:** Owner confirms public is intended, or makes it private and plans a host `docker login ghcr.io` with a `read:packages` token.
**Why human:** Policy decision. Currently public (anonymously pullable).

### Gaps Summary

No gaps. All code, workflow and image truths hold against the actual codebase, the live GitHub runs and the published image. The phase is held at `human_needed` only for the two recorded pending live checks and the Cloudflare dashboard confirmation.

---

_Verified: 2026-11-30_
_Verifier: Claude (gsd-verifier)_
