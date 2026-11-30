---
phase: 16-volunteer-form-page
fixed_at: 2026-11-30T19:48:40Z
review_path: .planning/phases/16-volunteer-form-page/16-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase 16: Code Review Fix Report

**Fixed at:** 2026-11-30T19:48:40Z  
**Source review:** `.planning/phases/16-volunteer-form-page/16-REVIEW.md`  
**Iteration:** 1

**Summary:**

- Findings in scope: 4 (CR-01, WR-01, WR-02, WR-03)
- Fixed: 4
- Skipped: 0

**Verification:** `npm test` in isolated worktree (`workflow.use_worktrees=true`); vitest **380 passed** (20 files). Gates are not reproducible from the worktree alone after teardown without merging to `ZioHimself/volunteer-form` (same commits, now on branch tip).

## Fixed Issues

### CR-01: `formatDeadline` throws and can crash the positions UI

**Files modified:** `src/lib/volunteer.ts`, `src/components/ui/VolunteerClient.tsx`, `src/__tests__/volunteer-api.test.ts`  
**Commits:** `b1d8d9a`, `9108ee7` (UI hunk)  
**Applied fix:** Return `string | null` when date is invalid; `PositionCard` omits deadline line when formatted value is null; unit test for invalid string.

### WR-01: `setLoadFailed` called inside `setPositions` functional updater

**Files modified:** `src/components/ui/VolunteerClient.tsx`  
**Commit:** `9108ee7`  
**Applied fix:** `setLoadFailed(true)` moved after `setPositions` updater; no nested `setState` in refresh failure path.

### WR-02: Failed refresh with build-time empty list shows “no positions”, not error

**Files modified:** `src/components/ui/VolunteerClient.tsx`, `src/__tests__/VolunteerClient.test.tsx`  
**Commits:** `9108ee7` (logic), `8691286` (test)  
**Applied fix:** On refresh failure with no cached non-empty list, set `positions` to `null` and `loadFailed` to true; regression test for `initialPositions={[]}` + 503.

### WR-03: Honeypot success shows thank-you when backend discards the application

**Files modified:** `src/components/ui/VolunteerForm.tsx`, `src/__tests__/VolunteerForm.test.tsx`  
**Commit:** `54d89e4`  
**Applied fix:** Client-side silent return when `website.trim() !== ""` (no API call, no thank-you); test updated.

---

_Fixed: 2026-11-30T19:48:40Z_  
_Fixer: Claude (gsd-code-fixer)_  
_Iteration: 1_