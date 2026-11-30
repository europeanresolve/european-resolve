---
phase: 15-open-positions-api
reviewed: 2026-11-30T14:59:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - backend/.env.example
  - backend/src/app.ts
  - backend/src/config.ts
  - backend/src/positions.test.ts
  - backend/src/positions.ts
  - backend/src/server.ts
  - backend/src/services/storage.ts
  - backend/src/volunteer.test.ts
  - backend/src/volunteer.ts
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
  necessity: 0
status: issues_found
---

# Phase 15: Code Review Report

**Reviewed:** 2026-11-30T14:59:00Z  
**Depth:** standard  
**Files Reviewed:** 9  
**Status:** issues_found

## Summary

Phase 15 adds `GET /positions` with sheet parsing and CORS, wires shared `allowedOrigins`, and validates volunteer `position` against the live sheet on POST. Implementation matches the 15-01/15-02 plans and tests (161 backend tests pass). No critical security or correctness defects were found in the reviewed scope.

Remaining items are edge-case robustness (sheet cell typing, header inference), cache/validation skew for UX, and small maintainability notes. None block ship unless product wants stricter sheet semantics.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Non-string sheet cells become valid position fields

**File:** `backend/src/positions.ts:75-80`
**Issue:** Title, description, time commitment, and location use `String(value ?? "").trim()`. Boolean or numeric cells (e.g. Excel serial dates pasted into the wrong column) become strings like `"true"` or `"45678"` and can pass required-field checks. Deadline rejects non-strings, but other columns do not.
**Fix:** Reject or skip rows when a required column value is not a string (or null/empty treated as missing), mirroring the deadline branch:

```typescript
const rawTitle = row[headerMap.get("title")!];
if (typeof rawTitle !== "string" || rawTitle.trim() === "") {
  log.warn(`positions row ${rowNum} skipped: missing title`);
  continue;
}
const title = rawTitle.trim();
```

### WR-02: GET cache can disagree with POST position validation

**File:** `backend/src/positions.ts:161-163` and `backend/src/volunteer.ts:150-161`
**Issue:** Successful `GET /positions` responses use `Cache-Control: public, max-age=60`, while POST re-reads the sheet on every submission. A browser or CDN can show a position for up to 60 seconds after it was removed or renamed on the sheet; POST then returns `400` with `fields.position: enum`, which is correct server-side but confusing UX.
**Fix:** Document the intentional skew for the form phase, or lower `max-age`, use `stale-while-revalidate` with client refetch, or add a short `ETag`/`If-None-Match` pattern so the form can detect staleness before submit.

### WR-03: Column schema derived only from the first row

**File:** `backend/src/positions.ts:37-57`
**Issue:** Required headers are taken from `Object.keys(rows[0])` only. If the first returned row is sparse (missing a column key present on later rows) or keys differ by row shape from the drive API, the parser throws and the whole endpoint returns 503, even when later rows are well-formed.
**Fix:** Build `headerMap` from the union of keys across all plain-object rows (or from a dedicated metadata response from the sheet API if available), then validate required columns once.

## Info

### IN-01: Duplicate CORS origin echo logic

**File:** `backend/src/positions.ts:133-143` and `backend/src/volunteer.ts:9-18`
**Issue:** `applyPositionsCors` and `originGuard` both set `Vary: Origin` and conditional `Access-Control-Allow-Origin`. Behavior is intentionally asymmetric (GET allows missing Origin; POST forbids it), but the echo logic is duplicated and could drift.
**Fix:** Extract a small helper, e.g. `setAllowedOriginCors(reply, origin, allowed, { requireOrigin: boolean })`, and call it from both routes.

### IN-02: Deadline accepts syntactic but invalid calendar dates

**File:** `backend/src/positions.ts:104-108`
**Issue:** Deadline validation only checks `^\d{4}-\d{2}-\d{2}(T|$)` and slices the date portion. Values like `2026-02-31` are accepted and exposed to clients.
**Fix:** Optional: parse with `Date` or a small date library and reject invalid calendar dates, or rely on sheet validation upstream and document the regex-only contract.

---

_Reviewed: 2026-11-30T14:59:00Z_  
_Reviewer: Claude (gsd-code-reviewer)_  
_Depth: standard_