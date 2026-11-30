---
phase: 13-backend-service-docker-image-and-ci-split
plan: 03
subsystem: infra
tags: [github-actions, ghcr, docker, ci-split, publish]
status: complete

requires:
  - phase: 13-02
    provides: backend.yml (main-only ghcr login and push), ci.yml paths-ignore
provides:
  - Published image ghcr.io/europeanresolve/european-resolve-backend tags main and sha-085c464
  - Proof that backend.yml pushes only after tests on main (CI-01)
  - Positive control that site CI still runs for non-backend changes (CI-02)
affects: [host deployment of the backend container, later backend-only pushes]

actuals:
  tokens: 0
  tasks: 2
  commits: 0
plan_head_before: 085c4642b267fcb3bd67fb6efe466870183ca629
plan_head_after: 085c4642b267fcb3bd67fb6efe466870183ca629
commits: 0

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified: []

key-decisions:
  - "Merge style was fast-forward (no merge commit); verification compares backend/ and .github/ trees, not branch ancestry"

requirements-completed: [CI-01, CI-02]

duration: 15min
completed: 2026-11-30
---

# Phase 13 Plan 03: Publish and prove the image push Summary

The human fast-forwarded the phase branch into `main`; `backend.yml` ran tests then pushed `ghcr.io/europeanresolve/european-resolve-backend` with tags `main` and `sha-085c464`, site CI ran and passed for the same push, and production still answers 200. No source files changed in this plan (`commits: 0` is legitimate: no code changes).

## Task 1: merge (human-action, resolved)

The user approved the merge through the orchestrator, which ran two non-force pushes:

- branch `ZioHimself/volunteer-form`: 48a86e8..085c464
- `main`: 78f48c6..085c464

`git ls-remote origin refs/heads/main` returns `merged_sha=085c4642b267fcb3bd67fb6efe466870183ca629`, equal to local HEAD. The agent ran no push, merge or revert (T-13-09).

## Task 2: verification results

Verify 1, tree comparison against the green branch sha `48a86e87a674ba35cda3c41b2fd5cc83328294c0` (the 4 commits on top of it are docs-only):

```
main carries the verified backend and workflows
```

Verify 2, Backend run https://github.com/europeanresolve/european-resolve/actions/runs/46356930909

```
conclusion=success event=push
job test=success
job image=success
login=success
pushing manifest for ghcr.io/europeanresolve/european-resolve-backend:main@sha256:14453acf031d33d6a1b9255279c9036258716a89f92505a2048f599a33ab133f
pushing manifest for ghcr.io/europeanresolve/european-resolve-backend:sha-085c464@sha256:14453acf031d33d6a1b9255279c9036258716a89f92505a2048f599a33ab133f
pushed ghcr.io/europeanresolve/european-resolve-backend:main and ghcr.io/europeanresolve/european-resolve-backend:sha-085c464
```

The login step ran (not skipped), the test job passed first, and both tags point at one digest.

Verify 3, `ci.yml` run https://github.com/europeanresolve/european-resolve/actions/runs/46356930987 for the merge sha: `completed success`. The merge changes `ci.yml` and `.planning/`, so the site gate runs as designed (CI-02 positive control).

Verify 4, production after the merge:

```
200 /
200 /about
200 /privacy
```

Cloudflare Pages itself was not inspected (no dashboard access); the 200s are the only evidence the site build is unaffected.

Step 2, package visibility, anonymous `docker manifest inspect ghcr.io/europeanresolve/european-resolve-backend:main` with an empty `DOCKER_CONFIG`: exit 0, returned an OCI image index.

`visibility=public`

## Deviations from Plan

None - plan executed exactly as written. (One command was rerun because zsh read `$IMG:main` as a variable modifier; no effect on results.)

## Pending UAT items (human-check)

1. CI-02 and OPS-01 live negative: on the first later push to `main` that changes only files under `backend/`, `gh run list --workflow ci.yml --commit THAT_SHA` must show no run and Cloudflare Pages must show the build skipped, while `gh run list --workflow backend.yml --commit THAT_SHA` shows a run. Not observed in this phase. Cloudflare watch paths were set by the human in 13-02 but the skip has not been seen live.
2. Package visibility decision: the package is currently public. Confirm in GitHub org Packages, european-resolve-backend, that this is intended (the image holds only public repo source and no secrets per 13-01), or make it private and plan a `docker login ghcr.io` with a `read:packages` token on the host.

## Known Stubs

None.

## Threat Flags

None. T-13-08 (image contents) and T-13-09 (agent push) mitigations held; visibility is recorded for the human decision.

## Self-Check: PASSED

- origin/main equals 085c4642b267fcb3bd67fb6efe466870183ca629 (git ls-remote)
- Backend run 46356930909 and CI run 46356930987 both concluded success
- No files created or modified by tasks; no task commits expected
