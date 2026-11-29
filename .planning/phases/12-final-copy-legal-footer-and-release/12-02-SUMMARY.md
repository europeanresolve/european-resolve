---
phase: 12-final-copy-legal-footer-and-release
plan: 02
subsystem: testing
tags: [vitest, copy-sweep, about, privacy, members]
requires: []
provides:
  - "Draft-copy sweep test guarding org page text, metadata and source"
affects: [12-03]
tech-stack:
  added: []
  patterns: ["mutation-proof RED for already-true behavior (11-03 pattern)"]
key-files:
  created: [src/__tests__/copy-sweep.test.tsx]
  modified: []
key-decisions:
  - "Rendered text is scanned as innerHTML with tags replaced by spaces, because textContent glues adjacent blocks and defeats word boundaries"
requirements-completed: [ABOUT-03, ABOUT-04]
status: complete
duration: 15min
completed: 2026-11-29
actuals:
  tokens: 1600
  tasks: 1
  commits: 1
plan_head_before: 59c2160f3f081d2df703f435dc61730ad269262c
plan_head_after: dd5b14b
---

# Phase 12 Plan 02: Draft-copy sweep Summary

A vitest sweep that fails the build if any interim or draft marker (lorem ipsum, TODO, FIXME, TBD, TBC, placeholder, coming soon, interim, draft, to be supplied, bracketed insert slots) appears in the rendered text, exported metadata or source of the org pages, nav and all 7 member profiles.

## What was built

`src/__tests__/copy-sweep.test.tsx` (45 cases): marker regex self-test (11 accepts, 4 rejects), rendered text of Home, AboutPage, PrivacyPage, Nav and 7 member pages, metadata of home, about, privacy and 7 members, and a source scan of 9 files with a narrower unfinished-work pattern. `src/locales` is not scanned. No production file was touched.

## Task Commits

1. Task 1: `dd5b14b` test(12-02): add draft-copy sweep for org pages

## TDD Gate Compliance

The behavior already held at HEAD (0 marker hits at planning time), so the clean run is green by design and there is no `feat` commit. RED is evidenced by mutation, each reverted with `git checkout -- <file>`; `git diff --exit-code src/app src/data` and `git status --porcelain src/app src/data` are empty afterwards.

Mutation RED records (command: `npx vitest run src/__tests__/copy-sweep.test.tsx`, exit non-zero each time):

1. Append ` TODO` to the Mission lead in `src/app/about/page.tsx`. Failed: `rendered org pages contain no draft copy > AboutPage` ("AboutPage: expected '   About us   Mission ...' not to match /lorem ipsum|\bTODO\b|..."), plus the source case for `src/app/about/page.tsx`. Tests: 2 failed, 43 passed.
2. Prefix `Lorem ipsum ` to the privacy metadata description. Failed: `exported metadata contains no draft copy > privacy` (expected '{"title":"Privacy Policy | European R...' not to match marker), plus the source case for `src/app/privacy/page.tsx`. Tests: 2 failed, 43 passed.
3. Add `// TODO finish` as the first line of `src/data/members.ts`. Failed: `org page sources contain no unfinished-work markers > src/data/members.ts` (expected '// TODO finish\nexport type SocialLin...' not to match /\b(TODO|FIXME|TBD|TBC)\b|lorem ipsum/i). Tests: 1 failed, 44 passed.

Clean run on restored tree: `npm test -- copy-sweep + about` 58 passed; full `npm test` 14 files, 285 passed; `npm run lint` and `npm run typecheck` clean.

## Deviations from Plan

**1. [Rule 1 - Bug] Rendered-text sweep initially had no teeth**
- **Found during:** Step 2, mutation (a)
- **Issue:** The first version scanned `container.textContent`. Adjacent paragraphs concatenate without whitespace ("action. TODOOur work"), so `\bTODO\b` did not match and the AboutPage case stayed green under mutation. The mutation proof caught a false-negative in the test itself.
- **Fix:** Scan `container.innerHTML.replace(/<[^>]*>/g, " ")` instead, so block boundaries become spaces. Mutation (a) then failed as required.
- **Files modified:** src/__tests__/copy-sweep.test.tsx
- **Commit:** dd5b14b (fixed before the single task commit)

Otherwise none.

## Known Stubs

None.

## Threat Flags

None. `npm ci` installed only lockfile-pinned packages (node_modules was absent in the worktree).

## Self-Check: PASSED

- src/__tests__/copy-sweep.test.tsx: FOUND
- commit dd5b14b: FOUND
