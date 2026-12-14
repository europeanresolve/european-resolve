---
phase: 18-activities-and-campaigns-api
verified: 2026-12-14T00:00:00Z
status: human_needed
score: 9/9 must-haves verified
covered_files:
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-01-PLAN.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-01-SUMMARY.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-02-PLAN.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-02-SUMMARY.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-03-PLAN.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-03-SUMMARY.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-04-PLAN.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-04-SUMMARY.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-05-PLAN.md"
  - ".planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-05-SUMMARY.md"
  - "backend/.env.example"
  - "backend/docs/work-content-guide.md"
  - "backend/src/activities.ts"
  - "backend/src/allowedOriginCors.ts"
  - "backend/src/app.ts"
  - "backend/src/campaigns.ts"
  - "backend/src/config.ts"
  - "backend/src/positions.ts"
  - "backend/src/services/storage.ts"
  - "backend/src/sheetRows.ts"
  - "backend/src/volunteer.ts"
covered_digest: "v4:sha256:763362313b9c8546a878a2807c058140fcf5d902a3d38c3b43dc81209f5682dd"
behavior_unverified: 0
overrides_applied: 0
re_verification: false
gaps: []
advisory:
  - finding: "WR-01: stripImages does not match an image with a title or a ')' in its URL, so a /v1/ path would survive"
    category: security
    reason: "Not reachable from the verified drive API output grammar (no title, ')' percent-encoded). Defence-in-depth gap, not a goal failure."
    evidence_status: "none provided that the drive API ever emits it"
  - finding: "WR-02: PREVIEW_ORIGIN_SUFFIX floor counts labels, so s3.amazonaws.com passes; .env.example overstates the guard"
    category: security
    reason: "Operator-set value, not remotely exploitable; documentation or regex fix."
    evidence_status: "none provided"
coincidental_reliance_items: []
human_verification:
  - test: "Point the deployed backend at the real work.xlsx and the real activities docs folder, then call GET /activities, GET /activities/<real-slug> and GET /campaigns."
    expected: "Only published, OPSEC-checked rows appear. Dates match the typed cells. A body appears for an activity with a document, and a wrong folder shows as a body: null on every activity."
    why_human: "Needs the live drive API and the real workbook. Tests stub readWorkSheet and readActivityBody (see IN-04: a wrong docs folder looks the same as a missing document)."
  - test: "Open a Cloudflare Pages preview URL and load a page that fetches the API, then curl with an Origin header of an unrelated https://x.pages.dev origin."
    expected: "The preview origin gets Access-Control-Allow-Origin echoed. The unrelated origin gets none. The deployed PREVIEW_ORIGIN_SUFFIX is a single Pages project suffix."
    why_human: "Needs the deployed environment and the real PREVIEW_ORIGIN_SUFFIX value."
  - test: "Upload a real .docx body with an image (with and without a title or caption) and read it through GET /activities/<slug>."
    expected: "No '/v1/' string appears anywhere in the returned body; alt text remains."
    why_human: "The drive API image grammar is verified from source in 18-RESEARCH (docx-read.ts:79-87), not against a live conversion. This confirms that source reading and settles WR-01 in practice."
---

# Phase 18: Activities and Campaigns API Verification Report

**Phase Goal:** Staff publish an activity or a campaign by editing a Drive sheet, and the backend serves only published, validated, known-column data that the site can render without re-checking.
**Verified:** 2026-12-14
**Status:** human_needed
**Re-verification:** No, initial verification

## Commands run

| Command | Result |
|---|---|
| `cd backend && npx vitest run` | 11 files, 289 tests passed |
| `cd backend && npx tsc --noEmit` | exit 0, no errors |

## Goal Achievement

### Observable Truths

Truths are the nine phase requirements (the ROADMAP contract for phase 18 as mapped in REQUIREMENTS.md).

| # | Truth | Status | Evidence |
|---|---|---|---|
| SRC-01 | A row in the Activities tab (slug, date, title, category, impact, summary, campaign, published, opsec checked) publishes an activity, category one of four | VERIFIED | `activities.ts` `ACTIVITY_REQUIRED`, `ACTIVITY_CATEGORIES` (4 values), `normalizeCategory` returns canonical spelling. `GET /activities` registered in `app.ts:98`. Tests: tracer, category normalisation, missing required column throws. |
| SRC-02 | `GET /activities` returns only published activities with known columns; internal columns never appear | VERIFIED | `parseActivities` builds each object field by field (`activities.ts:150-158`, seven keys). Drafts skipped before any check (`:90`). Tests: D-24 allow-list, "never exposes internal columns", and the three-endpoint leak test at `activities.test.ts:650`. |
| SRC-03 | `GET /activities/:slug` returns published activity with Markdown body from `<slug>.docx`, images removed (alt kept); unpublished or unknown slug is 404 | VERIFIED | `activities.ts:206-250`. Slug only compared with parsed slugs; the doc path is built in `app.ts:93-96` from the matched row's validated slug. `stripImages` covers the documented drive grammar (tests at `:464`). A held-back slug answers exactly like an unknown slug (test `:561`). Missing doc gives `body: null`; other failures give 503 (`readDocument`, `storage.ts:57-80`). See WR-01 below. |
| SRC-04 | `GET /campaigns` returns published campaigns with name, slug, status, beneficiary, stats (value, unit, label) and as-of date | VERIFIED | `campaigns.ts` `parseCampaigns`, `parseCampaignStats` (ordered, stable), `registerCampaigns`. Stats only attach to published slugs. 22 tests in `campaigns.test.ts`. |
| SRC-05 | Malformed, duplicate or reserved (`404`) slug, or unknown campaign, leaves the row out and logs its row number | VERIFIED | `rowNum = index + 2`; `skip()` logs row number and a fixed reason, never cell text (`activities.ts:94-95`, `campaigns.ts:70-71`). `"404"` branch plus `isValidSlug` reject. Duplicate keeps first row. Test "row numbers equal the spreadsheet row, warnings carry no cell text". |
| SRC-06 | Activity or campaign is not published until `opsec_checked` is filled | VERIFIED | Gate runs right after the draft check and before every other validation (`activities.ts:97-101`, `campaigns.ts:73-77`); non-string or blank fails closed. Campaign stats and activity `campaign` links only accept campaigns that passed the gate. Test "runs the gate before every other check", and "a held-back row does not claim its slug". |
| SRC-07 | Sheet dates read as calendar dates, no day shift | VERIFIED | `readCalendarDate` (`sheetRows.ts:104-121`) takes the first 10 characters and never converts time zones. Output is a `YYYY-MM-DD` string. Test "keeps the typed date of a datetime cell and skips non-dates". The Brussels display part belongs to the site (phase 19+). |
| SRC-08 | Content guide next to the sheet: column reference, impact-line rules, OPSEC rules | VERIFIED | `backend/docs/work-content-guide.md` (204 lines): column reference for the three tabs, impact line and summary rules, OPSEC rules including the beneficiary-already-published exception, takedown, a Guide-tab text section. Column contract approved by the user in 18-02 unchanged. |
| SRC-10 | Backend accepts Cloudflare Pages preview origins as well as production | VERIFIED | `allowedOriginCors.ts` `makeOriginCheck` with `PREVIEW_ORIGIN_SUFFIX` (`config.ts:41`), shared by positions, campaigns, activities and volunteer through `app.ts:67-107`. 9 tests in `allowedOriginCors.test.ts`. Real preview call is a human item. |

**Score:** 9/9 truths verified, 0 present-but-behavior-unverified. The behavior-dependent truths (SRC-02 no leak, SRC-03 404 equivalence, SRC-06 gate ordering) have passing tests that exercise them.

### Key Link Verification

| From | To | Status | Details |
|---|---|---|---|
| `app.ts` | `registerActivities` / `registerCampaigns` | WIRED | `app.ts:85, 98`, same `readWorkSheet` and `isAllowedOrigin` |
| `activities.ts` | `parseCampaigns` | WIRED | Published-campaign set gates the `campaign` field and fails the request (503) if the Campaigns tab is unreadable |
| `app.ts` readActivityBody | `readDocument` | WIRED | `WORK_ACTIVITY_DOCS_PATH` plus validated slug; unset env var gives 503 |
| `makeOriginCheck` | positions, volunteer, campaigns, activities | WIRED | One predicate, `app.ts:67` |

### Data-Flow Trace (Level 4)

Backend routes only. Each response value comes from `readWorkSheet` (drive API `readSheet`, `storage.ts`) or `readDocument`; no static fallbacks. Pagination and malformed `items` throw, which gives 503 rather than a truncated list.

### Requirements Coverage

| Requirement | Source Plan | Status |
|---|---|---|
| SRC-01 | 18-04 | SATISFIED |
| SRC-02 | 18-03, 18-04, 18-05 | SATISFIED |
| SRC-03 | 18-05 | SATISFIED |
| SRC-04 | 18-03 | SATISFIED |
| SRC-05 | 18-03, 18-04 | SATISFIED |
| SRC-06 | 18-03, 18-04, 18-05 | SATISFIED |
| SRC-07 | 18-03, 18-04 | SATISFIED |
| SRC-08 | 18-02 | SATISFIED |
| SRC-10 | 18-01 | SATISFIED |

All nine IDs in the task are claimed by at least one PLAN's `requirements:` field and are marked complete in REQUIREMENTS.md. No orphaned requirement is mapped to phase 18. SRC-09 is recorded as dropped (2026-12-14, 19 D-31) and is not in scope.

### Judgement on the review warnings

**WR-01 (stripImages and `/v1/` paths): does not break the phase goal, SRC-02 or SRC-03. Advisory.**
- The regex (`activities.ts:42-46`) does fail on `![alt](/v1/x "title")` and on a `)` inside the URL, so the reviewer is right about what the regex matches.
- The failure cannot be produced by the documented upstream. 18-RESEARCH (`docx-read.ts:79-87`, marked VERIFIED) shows the drive API emits `![alt](${encodeMarkdownHref(src)})` with no title and with whitespace, `(`, `)`, `<`, `>` percent-encoded. A body cannot add a title: the drive API escapes literal `[` and `(` in text, and the image node is generated from the docx image part. So the claimed leak needs the drive API to change its output format.
- SRC-02 concerns spreadsheet columns, which are built field by field and are unaffected. SRC-03 requires "image nodes removed (alt text kept)", and it holds for every image the converter emits (tests cover alt only, empty alt, multi-line Word alt, link-wrapped, Cyrillic).
- Residual risk is real but conditional: if the converter ever adds titles, the path leaks the mount and folder layout. The reviewer's two-line fix (optional title in the pattern plus a catch-all on `](/v1/`) is cheap and worth taking, but it is hardening and not a blocker. The third human verification item above would settle it empirically.

**WR-02 (preview suffix floor accepts `s3.amazonaws.com`): does not affect the goal or SRC-10. Advisory.** SRC-10 asks that Pages preview origins work, and they do. The guard is weaker than the sentence in `.env.example`; the value is operator-set, so it is a misconfiguration risk. Fix either the regex (`^[a-z0-9-]+\.pages\.dev$`) or the comment.

**IN-02 (future-dated activities served)** is an open user decision and is not treated as a gap.

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|---|---|---|---|
| (all phase files) | `TBD`, `FIXME`, `XXX` markers | none found in the phase source files I read | none |
| `sheetRows.ts:113-118` | IN-03: padded date cell drops the row (logged) | Info | Fails closed; row is logged, not leaked |
| `activities.ts` | IN-05: campaign warnings repeated per request | Info | Log noise only |

No stub, hollow data or hardcoded-empty response paths found in the route handlers.

### Human Verification Required

1. **Live workbook and docs folder**
   **Test:** Deploy with the real `WORK_WORKBOOK_PATH` and `WORK_ACTIVITY_DOCS_PATH`, then call `/activities`, `/activities/<slug>` and `/campaigns`.
   **Expected:** Only published, OPSEC-checked rows appear, dates match the cells, bodies appear for activities with documents.
   **Why human:** Needs the live drive API and real work.xlsx. A wrong docs folder is indistinguishable from "no document" in the response (IN-04).

2. **Real CORS call from a Pages preview**
   **Test:** Load a preview deployment that fetches the API; curl with an unrelated `https://x.pages.dev` Origin.
   **Expected:** Preview origin is echoed in `Access-Control-Allow-Origin`; the unrelated one is not. The deployed suffix is one Pages project.
   **Why human:** Needs the deployed environment.

3. **Image grammar against a live conversion**
   **Test:** Read an activity whose `.docx` has an image with a caption or title.
   **Expected:** No `/v1/` text in the returned body.
   **Why human:** The grammar is source-verified, not observed live. This closes WR-01 empirically.

### Gaps Summary

No gaps. All nine requirements are implemented, wired and covered by tests that pass (289 tests, clean typecheck). Status is `human_needed` only because the three live-environment checks above cannot be done here. WR-01 and WR-02 are recommended hardening before or alongside the next phase, neither blocks it.

---

_Verified: 2026-12-14_
_Verifier: Claude (gsd-verifier)_
