---
status: complete
phase: 13-backend-service-docker-image-and-ci-split
source: 13-01-SUMMARY.md, 13-02-SUMMARY.md, 13-03-SUMMARY.md
started: 2026-11-30T05:17:43Z
updated: 2026-11-30T08:17:14Z
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

[testing complete]

## Tests

### 1. Cold Start Smoke Test
expected: Kill any running backend server. From backend/, run `npm start` (or the published image). Server boots without errors and GET /health returns 200 {"status":"ok"}; SIGTERM exits cleanly.
result: pass

### 2. Backend-only push skips site CI and Cloudflare build
expected: On a later push to main that changes only backend/**, `gh run list --workflow ci.yml --commit SHA` shows no run, backend.yml has a run, and Cloudflare Pages shows the build skipped.
result: pass

### 3. Cloudflare Pages build watch paths
expected: Cloudflare dashboard, Pages project, Settings, Builds, Build watch paths: include `*`, exclude `backend/*`.
result: pass

### 4. ghcr package visibility
expected: GitHub org Packages, european-resolve-backend: owner confirms public is intended (currently anonymously pullable), or makes it private and plans a host docker login with a read:packages token.
result: pass

## Summary

total: 4
passed: 4
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

[none yet]
