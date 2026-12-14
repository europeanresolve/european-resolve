---
phase: 19-our-work-feed
plan: 08
subsystem: build-verification
tags: [build-smoke, fixture-backend, fail-closed, next-build]
requires:
  - phase: 19-05
    provides: /work page
  - phase: 19-07
    provides: homepage carousel and fail-closed loaders
provides:
  - "scripts/work-build-smoke.mjs with modes fail, pass, serve"
affects: []
tech-stack:
  added: []
  patterns: ["Node-builtins-only script", "async spawn so a fixture server answers during the build"]
key-files:
  created:
    - scripts/work-build-smoke.mjs
  modified: []
key-decisions:
  - "Both smoke modes delete .next/ and out/ in a finally block and print a never-deploy warning"
  - "Fixture server binds 127.0.0.1 only; the script is not wired into CI"
requirements-completed: [FEED-05, FEED-01, FEED-04, FEED-06]
duration: 15min
completed: 2026-12-14
status: complete
actuals:
  tokens: 2500
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 6d8ff5fa378ee88ddc28605ad3187ac6a152ad05
plan_head_after: b652711e831700eb46b0c3c4e072f186789095df
---

# Phase 19 Plan 08: Build Smoke Summary

A single dependency-free script proves the "Our work" feed at the level jsdom cannot: a real `next build` fails closed with the backend down and writes the expected pages against a fixture backend.

## What was built

- `fail` mode: builds against `http://127.0.0.1:9`; passes only when the build exits non-zero and its output contains "Refusing to build". Any other failure prints the last 30 lines and exits 1.
- `pass` mode: starts a loopback fixture backend (seven visible activities, one future-dated, one campaign), builds against it, and asserts eight things: build exit 0; `out/work.html` lists the seven titles newest first, shows "Campaign: Run for Ukraine 2026", omits the future title; `out/index.html` has five `/work/fixture-N` card links, a `/work` link, no future title; `out/sitemap.xml` lists `https://european-resolve.org/work`. All eight passed.
- `serve [port]` mode (default 4010): the same fixtures for `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:4010 npm run dev`. Checked: `/campaigns` returns 200 with the fixture, unknown paths 404.

Verified: both builds run in a few seconds to under a minute with network available; `.next/` and `out/` are gone after each run; `npm test` (568 tests), `npm run typecheck` and `npm run lint` all exit 0 after the smokes; `next-env.d.ts`, `package.json` and `package-lock.json` unchanged.

## Deviations from Plan

None. Task 1 and Task 2 are marked `tdd="false"` (script verified by running it), so there is no RED commit. The file is 162 lines after Prettier formatting, slightly over the "about 150" guideline.

## Pending backstop checks (human, Cloudflare preview)

These need phase 18 deployed with published rows on the sheet and are not blocking:

- Real activities newest first on `/work`, sheet dates match; a row added or unpublished after the build appears or disappears on reload without a rebuild.
- Safari: date tile and date text identical before and after hydration, no hydration warning, on `/work` and the homepage.
- Firefox and real iPhone Safari spot check of the carousel (scroll-snap end of range, focus snap, reduced motion) and header height at 320px and 360px.

## Known Stubs

None.

## Threat Flags

None. T-19-21 (artefacts cleaned, warning printed, not in CI) and T-19-22 (loopback only) are mitigated as planned.

## Self-Check: PASSED

- scripts/work-build-smoke.mjs exists
- commits 8fdd386 and b652711 are on HEAD
