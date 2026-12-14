---
phase: 18-activities-and-campaigns-api
plan: 02
subsystem: docs
tags: [editor-guide, opsec, env-config, drive-api, work-workbook]

requires:
  - phase: 18-activities-and-campaigns-api
    provides: "18-01 PREVIEW_ORIGIN_SUFFIX config and origin predicate (documented here)"
provides:
  - "backend/docs/work-content-guide.md: approved editor guide and column contract for the Activities, Campaigns and Campaign stats tabs"
  - "backend/.env.example: WORK_WORKBOOK_PATH, WORK_ACTIVITY_DOCS_PATH, PREVIEW_ORIGIN_SUFFIX and the safe deploy order"
  - "Maintainer-approved category list (D-22) and campaign status list (D-15)"
affects: [18-03, 18-04, 18-05, 19-our-work-feed]

actuals:
  tokens: 4000
  tasks: 3
  commits: 5
plan_head_before: a39bd63dc4a372e9c060ddb5fce89245309432df
plan_head_after: 208f448d2fe40cd11a751be78a98a3e85315c5b3

tech-stack:
  added: []
  patterns:
    - "Editor-facing contract lives in backend/docs and is linked from the Guide tab of the workbook"

key-files:
  created:
    - backend/docs/work-content-guide.md
  modified:
    - backend/.env.example

key-decisions:
  - "Column names, category list and status list approved by the maintainer without changes"
  - "The category list is final, so the 'to be confirmed' marker was removed from the guide"

requirements-completed: [SRC-08]

duration: 25min
completed: 2026-12-14
status: complete
---

# Phase 18 Plan 02: Editor content guide and env docs Summary

**Maintainer-approved editor guide with the exact workbook column contract, OPSEC rules for every row, and the three new env variables with a safe deploy order.**

## Performance

- **Duration:** about 25 min including the human review checkpoint
- **Tasks:** 3 of 3 (2 auto, 1 human-verify)
- **Files:** 1 created, 1 modified

## Accomplishments

- Wrote the editor guide (14 sections): row-1 rule (no full stop in any row-1 cell, exact case-sensitive tab names), column reference per tab, internal-only columns, slugs, body documents, OPSEC rules, writing rules for the impact line and summary, and the "People and privacy" notes.
- Documented `WORK_WORKBOOK_PATH`, `WORK_ACTIVITY_DOCS_PATH` and `PREVIEW_ORIGIN_SUFFIX` in `backend/.env.example`, with the drive mount policy `apiKey` note and the deploy order that keeps the volunteer form working.
- Obtained maintainer approval of the guide, the column contract, the category list and the status list. After approval the "to be confirmed" note was removed from the guide.

## Approved column contract

Plan 18-04 reads `ACTIVITY_CATEGORIES` from this section. The names below are the exact row-1 header texts.

**Activities tab:** `Slug`, `Date`, `Title`, `Category`, `Impact`, `Summary`, `Campaign`, `Published`, `OPSEC checked`

**Campaigns tab:** `Slug`, `Name`, `Status`, `Beneficiary`, `As of`, `Published`, `OPSEC checked`

**Campaign stats tab:** `Campaign`, `Value`, `Unit`, `Label`, `Order`

**Category list (D-22), verbatim, final:** `Street action`, `Fundraising`, `Opinion`, `Event`

**Status list (D-15), verbatim:** `active`, `completed`

Other approved points: `Value` is a plain number cell; `Summary` is optional plain text of 2 to 3 short lines with no Markdown; matching of Category and Status ignores capitals and extra spaces and the site shows the list spelling; an unknown value leaves the row out; internal-only columns (`Place`, `Partners`, `Tags`, `Source link`, `Media links`, `Our role`) are never read; no photo or image columns in this version.

## User approval

The maintainer reviewed the guide at the Task 3 checkpoint and answered "approved". No change was requested to the column names, the category list, the status list, `Value` as a plain number, the `Summary` rule, the OPSEC rules or the Guide tab text.

## Task Commits

1. Task 1: editor content guide: `f97a581`
2. Task 2: env variables and deploy order: `d62f7c2`
3. Task 3: checkpoint approval follow-up (removed "to be confirmed" note): `208f448`

## Files Created/Modified

- `backend/docs/work-content-guide.md` - editor guide and column contract
- `backend/.env.example` - phase 18 variables and deploy order

## Deviations from Plan

### Intentional follow-up

**1. [Checkpoint resolution] Removed the "to be confirmed" note**
- **Found during:** Task 3 approval
- **Issue:** Task 1 deliberately shipped the category list marked "to be confirmed" until the maintainer approved it. Approval was given.
- **Fix:** Deleted the one note line from the guide. The Task 1 check that requires the phrase "to be confirmed" (and the acceptance line `grep -ci "to be confirmed" >= 1`) now reports it missing by design; every other check passes.
- **Files modified:** `backend/docs/work-content-guide.md`
- **Commit:** `208f448`

**Commit count note:** `commits: 5` is measured from the ledger base `a39bd63`. Three of those commits are this plan; the other two (`df67bcb`, `18a8c29`) are unrelated phase 19 UI-SPEC docs commits made on the same branch in between.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. Docs and example config only.

## Next Phase Readiness

Plan 18-04 can read the column names and `ACTIVITY_CATEGORIES` from the "Approved column contract" section. Manual setup still required before the backend can read live data: create `work/work.xlsx` (tabs Activities, Campaigns, Campaign stats, Guide) and `work/activities`, and grant the backend key read access to that mount (see `user_setup` in the plan).

## Self-Check: PASSED

- FOUND: backend/docs/work-content-guide.md
- FOUND: backend/.env.example
- FOUND commits: f97a581, d62f7c2, 208f448
