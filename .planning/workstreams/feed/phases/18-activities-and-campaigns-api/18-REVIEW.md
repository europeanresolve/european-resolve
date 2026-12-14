---
phase: 18-activities-and-campaigns-api
reviewed: 2026-12-14T00:00:00Z
depth: standard
files_reviewed: 17
files_reviewed_list:
  - backend/.env.example
  - backend/docs/work-content-guide.md
  - backend/src/activities.ts
  - backend/src/activities.test.ts
  - backend/src/allowedOriginCors.ts
  - backend/src/allowedOriginCors.test.ts
  - backend/src/app.ts
  - backend/src/campaigns.ts
  - backend/src/campaigns.test.ts
  - backend/src/config.ts
  - backend/src/fixtures/work.ts
  - backend/src/positions.ts
  - backend/src/services/storage.ts
  - backend/src/services/storage.test.ts
  - backend/src/sheetRows.ts
  - backend/src/volunteer.ts
  - backend/src/volunteer.test.ts
findings:
  critical: 0
  warning: 2
  info: 5
  total: 7
status: issues_found
---

# Phase 18: Code Review Report

**Reviewed:** 2026-12-14
**Depth:** standard
**Files Reviewed:** 17
**Status:** issues_found

## Summary

The core security properties hold. Public activity objects are built field by field (D-24), so no sheet column outside the seven listed fields can leave the backend. The OPSEC gate (SRC-06, D-25) runs after the draft check and before any other validation, and a non-string or blank cell fails closed. Drafts, OPSEC-pending rows, unknown campaigns and unknown slugs all return the same 404 `not_found`. The `:slug` request parameter is only compared against slugs that already passed `^[a-z0-9]+(-[a-z0-9]+)*$`, and the document path is built only from that validated slug, so traversal is not possible. Log lines carry row numbers and fixed reasons, never cell text. 503 bodies carry no storage detail.

The CORS predicate is correct for the cases I traced:
- `evil-european-resolve.pages.dev` fails `endsWith(".european-resolve.pages.dev")` because there is no dot before the project name.
- Multi-label subdomains fail `PREVIEW_LABEL` because the label cannot contain a dot.
- `http://` origins, and origins with a path, a port or userinfo, all fail.
- The empty-suffix case is handled.

The two warnings are a fail-open gap in `stripImages` and a startup guard that is weaker than its documentation claims. The other findings are Info.

## Warnings

### WR-01: `stripImages` leaves internal drive paths in the body when an image has a title or `)` in its URL

**File:** `backend/src/activities.ts:42-46`
**Issue:** The pattern only matches `![alt](/v1/<non-space, non-paren>*)`. An image written as `![alt](/v1/mount/x.docx/images/1.png "title")` has whitespace before the closing paren, so it does not match. A URL containing `)` (for example an unencoded filename) is cut at the first `)`. In both cases the image is not stripped and the raw `/v1/<mount>/<folder>/...` path goes out in the public body. That reveals the Drive mount and folder layout, which this phase treats as internal (`.env.example` calls the raw drive "never anonymous"). The comment says the drive API only emits `![alt](/v1/...)`, so the code relies on an unverified upstream format guarantee and has no fallback if that guarantee fails. D-09 only requires that images are dropped.
**Fix:** Accept an optional title, and fail closed on any leftover link target that points into `/v1/`:
```ts
const IMG = /!\[((?:(?!\]\()[\s\S])*)\]\(\/v1\/[^\s)]*(?:\s+"[^"]*")?\)/g;
export const stripImages = (md: string): string =>
  md
    .replace(IMG, (_, alt: string) => alt.replace(/\s+/g, " ").trim())
    // defence in depth: no internal drive path may survive in any link target
    .replace(/\]\(\/v1\/[^)]*\)/g, "]");
```
Add a test case for a titled image and for a `)` in the URL.

### WR-02: The three-label floor on `PREVIEW_ORIGIN_SUFFIX` does not do what the docs promise

**File:** `backend/src/allowedOriginCors.ts:9-10, 18-22` (claim in `backend/.env.example`, "A PREVIEW_ORIGIN_SUFFIX broader than one Pages project stops the server from starting")
**Issue:** The guard counts labels, not the public-suffix boundary. `PREVIEW_SUFFIX` accepts any hostname with at least three labels. A value such as `s3.amazonaws.com` or `compute.amazonaws.com` is a multi-tenant public suffix with three labels. It passes validation and then allows `https://<anyone's bucket or host>.s3.amazonaws.com` to read GET responses and, per D-12, to POST the volunteer form. The value is operator-set, so this is a misconfiguration risk and not remotely exploitable. The claim in `.env.example` is stronger than the check, though, and `.env.example` is where operators will rely on it.
**Fix:** Either narrow the guard to what is actually intended, an allow-list of Pages-style suffixes, or make the documentation honest.
```ts
const PREVIEW_SUFFIX = /^[a-z0-9-]+\.pages\.dev$/; // one Pages project: <project>.pages.dev
```
If other hosts must stay possible, reword the `.env.example` comment to say the server only rejects values with fewer than three labels and that the operator must pick a single-tenant suffix.

## Info

### IN-01: `readCalendarDate` move changes `GET /positions` for rows that lack the Deadline key

**File:** `backend/src/sheetRows.ts:104-121`, `backend/src/positions.ts` (`parsePositions`, the `deadlineKey !== undefined` block)
**Issue:** Before the move, `raw === undefined` (a row object without the Deadline key while another row has it) fell through to the `else` branch and the position was skipped with "invalid deadline". Now `undefined` returns `{ ok: true, value: null }`, so the row is published with `deadline: null`. For a sheet where the drive API omits empty cells, the new behaviour is the more sensible one, because a blank deadline is already `null`. It is still a public-output change on an existing route, and `positions.test.ts` covers a missing Deadline column and invalid values but not a row that lacks the key while the column exists. Confirm that the change is intended, then pin it with a test.
**Fix:** Add a case to `positions.test.ts` such as `rows = [{ Title, Description, Location, Deadline: "2026-12-15" }, { Title2, Description, Location }]` that expects the second row to be published with `deadline: null`. Record the change in the phase summary.

### IN-02: Future-dated activities with OPSEC initials are served (open decision, already raised)

**File:** `backend/src/activities.ts:117-123, 188-190`
**Issue:** Nothing compares `date` with today. A published, OPSEC-checked activity with a future date is returned and sorts first. The 2026-12-14 review date makes this concrete: a row dated after today appears in the list immediately. No code change is proposed here. The decision on whether future dates should be held back is still open.
**Fix:** Decide the rule (serve, hold back until the date, or document in the guide that editors must not pre-publish dated rows), and add a test for the chosen behaviour.

### IN-03: A date cell with surrounding whitespace silently drops the whole row

**File:** `backend/src/sheetRows.ts:113-118`
**Issue:** The whitespace-only check uses `raw.trim()`, but the format regex and slice use the untrimmed `raw`. `" 2026-12-01"` or `"2026-12-01 "` returns `{ ok: false }`. For activities that means the row is skipped, with only an "invalid date" warning in the log, so a published item silently does not appear. The string fields in the same files are trimmed, so this is inconsistent.
**Fix:**
```ts
const text = raw.trim();
if (text === "") return { ok: true, value: null };
if (!/^\d{4}-\d{2}-\d{2}(T|$)/.test(text)) return { ok: false };
const dateOnly = text.slice(0, 10);
```

### IN-04: A missing body document and a wrong docs folder look identical to the public

**File:** `backend/src/services/storage.ts:55-70`, `backend/src/activities.ts:233-240`
**Issue:** `readDocument` maps every 404 to `null`, and the handler then serves `body: null` with a 200 and an info log. If `WORK_ACTIVITY_DOCS_PATH` points at a wrong folder or mount, every activity detail page serves an empty body and nothing alerts. The source comment and the `.env.example` deploy check acknowledge this. Treat it as accepted risk, but note that the only safeguard is a manual deploy step.
**Fix:** Optional. Log at `warn` instead of `info` when a published activity has no document, so a wrong folder shows up as a burst of warnings.

### IN-05: Small duplications and noise

**File:** `backend/src/activities.ts:107-109`, `backend/src/campaigns.ts:83-85`, `backend/src/activities.ts:215-224`
**Issue:**
- `isValidSlug` already rejects `"404"`, so the explicit `slug.value === "404"` branch exists only to give a distinct log reason. The two copies of that branch duplicate the rule.
- `GET /activities/:slug` re-parses the Campaigns sheet via `parseCampaigns(campaignRows, request.log)`, so every campaign warning is logged again on each activity request (and on each `/activities` call).
**Fix:** Optional. Pass a no-op logger when `parseCampaigns` is called only to obtain the published set, or have `isValidSlug` return a reason.

---

_Reviewed: 2026-12-14_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
