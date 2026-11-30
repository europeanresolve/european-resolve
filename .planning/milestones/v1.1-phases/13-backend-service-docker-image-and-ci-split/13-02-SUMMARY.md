---
phase: 13-backend-service-docker-image-and-ci-split
plan: 02
subsystem: infra
tags: [github-actions, ghcr, buildx, cloudflare-pages, ci-split]
status: complete

requires:
  - phase: 13-01
    provides: backend/ typecheck script, test suite, Dockerfile
provides:
  - Backend workflow (test job, then image job; ghcr.io login and push only on push to main)
  - ci.yml paths-ignore for backend-only pushes
  - Cloudflare Pages watch paths excluding backend/* (set by the human)
affects: [13-03 merge and first image publish, later backend routes]

actuals:
  tokens: 640
  tasks: 3
  commits: 2
plan_head_before: 919532095a099f86269b583e17930d317d62fdd9
plan_head_after: 41eae37c36cb035ab825ab28cae4f3b48d26d8be
commits: 2

tech-stack:
  added: []
  patterns: [main-only registry login and push guard, job-level packages:write over read-only workflow token]

key-files:
  created:
    - .github/workflows/backend.yml
  modified:
    - .github/workflows/ci.yml
    - .planning/todos/completed/cloudflare-watch-paths-exclude-backend.md

key-decisions:
  - "Image name ghcr.io/europeanresolve/european-resolve-backend (lowercased repo plus -backend suffix); renaming later means updating every pulling host"
  - "backend.yml triggers on push only, no pull_request, so branch pushes do not run twice"

requirements-completed: [CI-01, CI-02, OPS-01]

duration: 20min
completed: 2026-11-30
---

# Phase 13 Plan 02: Backend CI split Summary

`Backend` workflow runs backend tests then a buildx image build that logs in and pushes to ghcr.io only on `main`, while `ci.yml` now ignores backend-only pushes; the branch run is green with the push skipped.

## Accomplishments

- `.github/workflows/backend.yml`: job `test` (Node 26, `npm ci`, `npm run typecheck`, `npm test` in `backend/`), job `image` (`needs: test`, `packages: write` at job level only, workflow default `contents: read`). Login and `push` are both gated on `github.event_name == 'push' && github.ref == 'refs/heads/main'`.
- `.github/workflows/ci.yml`: `paths-ignore` with `backend/**` and `.github/workflows/backend.yml` under `on.push`; diff against `origin/main` is exactly 3 added lines, quality job untouched.
- Task 1 structural assert printed `workflows ok`; the test job's three commands passed locally (16 tests).
- Human pushed the branch (not main) and set Cloudflare Pages build watch paths: include `*`, exclude `backend/*` (`cf_watch_paths=set`). Todo moved to `.planning/todos/completed/`.

## Branch run proof (CI-01, T-13-05)

Remote branch `ZioHimself/volunteer-form` head equals the pushed sha `48a86e87a674ba35cda3c41b2fd5cc83328294c0`.

Run: https://github.com/europeanresolve/european-resolve/actions/runs/46323320373

```
conclusion=success event=push sha=48a86e87a674ba35cda3c41b2fd5cc83328294c0
job test=success
job image=success
login=skipped
```

Image job steps: buildx setup, metadata and `docker/build-push-action@v7` success; `docker/login-action@v4` skipped, so nothing was pushed from a non-main ref.

## Deviations from Plan

None - plan executed exactly as written.

## Auth gates

Task 2 was the planned human-action checkpoint (branch push per ADR-002, Cloudflare dashboard setting). Resolved by the human; not a deviation.

## Known Stubs

None.

## Open items

- CI-02 live negative (a backend-only push to `main` does not start site CI) cannot be observed on a branch; plan 13-03 records it.
- The ghcr.io push itself is proven in 13-03 on `main`.

## Threat Flags

None. The `packages: write` scope is the planned T-13-06 surface, limited to the `image` job.

## Self-Check: PASSED

- FOUND: .github/workflows/backend.yml, .github/workflows/ci.yml, .planning/todos/completed/cloudflare-watch-paths-exclude-backend.md
- FOUND commits: 48a86e8, 41eae37
- Pending todo path absent; remote branch head equals reported sha.
