---
phase: 16-volunteer-form-page
reviewed: 2026-11-30T19:43:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - src/lib/volunteer.ts
  - src/app/volunteer/page.tsx
  - src/app/volunteer/page.module.css
  - src/app/sitemap.ts
  - src/components/ui/VolunteerClient.tsx
  - src/components/ui/VolunteerClient.module.css
  - src/components/ui/VolunteerForm.tsx
  - src/components/ui/VolunteerForm.module.css
  - src/__tests__/volunteer-api.test.ts
  - src/__tests__/volunteer-page.test.tsx
  - src/__tests__/VolunteerClient.test.tsx
  - src/__tests__/VolunteerForm.test.tsx
  - src/__tests__/volunteer-copy.test.ts
  - src/locales/types.ts
findings:
  critical: 1
  warning: 3
  info: 2
  total: 6
  necessity: 0
status: issues_found
---

# Phase 16: Code Review Report

**Reviewed:** 2026-11-30T19:43:00Z
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

## Summary

Phase 16 delivers a solid volunteer positions page and application form: safe markdown rendering, typed submit result handling, honeypot wiring, locale/copy guards, and broad unit coverage (378+ tests). The main risks are **uncaught render failures** when position JSON does not match assumed shape, a **refresh failure path** that can mislabel a load failure as “no positions”, and **React state updates called inside another updater**. Markdown and XSS controls align with project conventions; tests explicitly cover `javascript:` and raw HTML. No payment or PII handling beyond form POST to the backend was found in scope.

## Critical Issues

### CR-01: `formatDeadline` throws and can crash the positions UI

**File:** `src/lib/volunteer.ts:52-58`, `src/components/ui/VolunteerClient.tsx:83-88`
**Issue:** `formatDeadline` calls `Intl.DateTimeFormat().format(new Date(...))` without guarding invalid ISO date strings. A malformed `deadline` in the API payload (proxy glitch, partial deploy, or API regression) throws `RangeError: Invalid time value` during render of `PositionCard`, which unmounts the client tree and removes the application form.
**Fix:**
```typescript
export function formatDeadline(deadline: string): string | null {
  const date = new Date(`${deadline}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
```
Omit the deadline line in `PositionCard` when `formatDeadline` returns `null`.

## Warnings

### WR-01: `setLoadFailed` called inside `setPositions` functional updater

**File:** `src/components/ui/VolunteerClient.tsx:149-155`
**Issue:** On refresh failure with no cached list, `setLoadFailed(true)` runs inside the `setPositions` updater. React does not guarantee ordering or batching when one state setter is invoked from another updater; in Strict Mode this can produce double updates or transient inconsistent UI.
**Fix:** After `await fetchPositions`, branch on `fresh === null` and call `setPositions` / `setLoadFailed` in sequence in the async function body instead of nesting setters.

### WR-02: Failed refresh with build-time empty list shows “no positions”, not error

**File:** `src/components/ui/VolunteerClient.tsx:168-172`, `149-155`
**Issue:** `showError` requires `positions === null`. When `initialPositions` is `[]` from static build and mount refresh returns `null`, state stays `[]` while `loadFailed` becomes true. Users see the empty notice even though the client could not confirm availability (`null` semantics in `fetchPositions`). That contradicts `[]` vs `null` documented in plan summaries and hides the retry affordance.
**Fix:** On refresh failure with `fresh === null`, set `positions` to `null` (or add a dedicated `refreshFailed` flag) when the intent is to signal load failure rather than a confirmed empty sheet.

### WR-03: Honeypot success shows thank-you when backend discards the application

**File:** `src/components/ui/VolunteerForm.tsx:333-336`, `src/__tests__/VolunteerForm.test.tsx:280-303`
**Issue:** When `website` is non-empty, the backend honeypot returns HTTP 201 without storing data; the frontend maps 201 to success and shows the thank-you panel. Autofill or extensions that populate `name="website"` can produce a **false success** (GDPR-relevant: user believes data was submitted). Tests currently assert this behavior as expected.
**Fix:** Before treating 201 as success, reject client-side if `website.trim() !== ""` (silent no-op or inline notice), or rename/obfuscate the honeypot field (`autoComplete="off"` alone is insufficient). Align tests with the chosen UX.

## Info

### IN-01: Duplicate `CopyWithEmail` helper

**File:** `src/components/ui/VolunteerClient.tsx:43-55`, `src/components/ui/VolunteerForm.tsx:114-126`
**Issue:** Identical helper duplicated in two client components; future email-token changes must be edited twice.
**Fix:** Extract to `src/components/ui/CopyWithEmail.tsx` (or shared util) and import in both files.

### IN-02: `fetchPositions` does not validate position item shape

**File:** `src/lib/volunteer.ts:38-46`
**Issue:** Response is cast to `Position[]` without checking that `title`, `description`, and other fields are strings. Non-string `description` can break `ReactMarkdown` at runtime; non-string `title` breaks keys and form options.
**Fix:** Map and filter entries with a small type guard (as in `backend/src/positions.ts`) and return `null` if any item fails validation.

---

_Reviewed: 2026-11-30T19:43:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_