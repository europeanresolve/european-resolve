---
phase: 18-activities-and-campaigns-api
plan: 05
subsystem: api
tags: [fastify, activities, drive-api, docx, markdown, opsec, tdd]

requires:
  - phase: 18-activities-and-campaigns-api
    provides: "18-04 parseActivities, registerActivities, ACTIVITY_ROWS and ACTIVITY_SECRET_MARKERS; 18-03 readSheet, parseCampaigns, CAMPAIGN_ROWS"
provides:
  - "GET /activities/:slug: one published, OPSEC-checked activity (seven list fields plus body), body is the Markdown of <slug>.docx with image nodes reduced to alt text"
  - "backend/src/services/storage.ts: readDocument (null on 404, throws otherwise)"
  - "backend/src/activities.ts: stripImages, ActivityDetail, ReadActivityBody"
  - "config.storage.workActivityDocsPath from WORK_ACTIVITY_DOCS_PATH; buildApp readActivityBody option"
affects: [19-our-work-feed, 20-activity-pages]

actuals:
  tokens: 12000
  tasks: 3
  commits: 6
plan_head_before: cbcdd0f7eb860ebfaee51af40d88deca6b6033ed
plan_head_after: bead584f4ca3bc57c70e805d2b8555058548e931

tech-stack:
  added: []
  patterns:
    - "Document path built only from the env folder and the matched row's validated slug; the request parameter is only compared"
    - "Held-back, draft and unknown slugs share one 404 body and header set, with no document read"

key-files:
  created: []
  modified:
    - backend/src/activities.ts
    - backend/src/activities.test.ts
    - backend/src/services/storage.ts
    - backend/src/services/storage.test.ts
    - backend/src/config.ts
    - backend/src/app.ts

key-decisions:
  - "No start-up guard for WORK_ACTIVITY_DOCS_PATH: unset gives a 503 on the detail route only, the list, campaigns, health and volunteer form keep working"
  - "The detail route re-reads both tabs per request to find the row (no backend cache); the drive API cache keeps it cheap"
  - "A body that is empty after image removal is null, same as a missing document"

requirements-completed: [SRC-03, SRC-02, SRC-06]

duration: 12min
completed: 2026-12-14
status: complete
---

# Phase 18 Plan 05: GET /activities/:slug Summary

**GET /activities/:slug returns one published, OPSEC-checked activity with its docx body as Markdown (images reduced to alt text), a null body for a missing document, a 503 for any other document failure, and one identical 404 for draft, held-back and unknown slugs.**

## Accomplishments

- Task 1 (tracer): end to end through the stubbed drive API, `STORAGE_API_URL + WORK_ACTIVITY_DOCS_PATH + /<slug>.docx` with the Bearer key and an abort signal. `stripImages` passes the 8-case table (multi-line alt collapsed, link-wrapped image keeps its link, escaped literals untouched, Cyrillic alt kept).
- Task 2: `readDocument` returns null on 404, throws `document read returned <status>` on 500, 502, 503, 401 and 403, and throws `document read returned no markdown` on a 200 without a string. The route gives body null for a missing, whitespace-only or image-only document (info log naming the slug) and 503 `activities_unavailable` with `no-store` for any failure or timeout.
- Task 3: every non-served slug (draft, OPSEC-pending in all four categories, unknown, upper-case, percent-encoded traversal, reserved `404`, empty segment) answers exactly `{ error: "not_found" }` with `no-store` and no document read; the held-back responses are byte-identical to an unknown slug. Unset `WORK_ACTIVITY_DOCS_PATH` answers 503 without fetching any `.docx` while `GET /activities` still answers 200. The three-response leak test proves no secret marker, no `Published` or `OPSEC checked` key reaches `/activities`, `/activities/<slug>` or `/campaigns`.

## Task Commits

1. Task 1 RED `e58fa4d`, GREEN `5956976`
2. Task 2 RED `356d58a`, GREEN `81efe62`
3. Task 3 RED `19bc11d`, GREEN `bead584`

## Verification

- `npm --prefix backend test`: 11 files, 289 tests passed (plan floor 166).
- `npm --prefix backend run typecheck`: clean.
- `-t "SRC-03"` (activities): 31 passed; `-t "SRC-02"` (activities and campaigns): 32 passed; no failures.
- Env documentation check: every `process.env` variable in `backend/src/config.ts` is in `backend/.env.example` (`WORK_ACTIVITY_DOCS_PATH` was already documented by 18-02). `grep -c "WORK_" backend/src/server.ts` prints 0.

## Deviations from Plan

**1. [Count thresholds] Task-level pass counts differ from the plan floors**
- Plan floors were estimates per behavior bullet; the `-t "SRC-03"` filter on activities.test.ts reports 31 passed (floor 20), and the full suite 289 (floor 166). Every behavior bullet is covered.

**2. [Test scope] Task 3 route tests use `buildApp` injection with a vi.fn reader**
- The unset-folder and tracer cases use the default app with a stubbed `fetch`; all others inject `readWorkSheet` and `readActivityBody`. No production difference.

Otherwise the plan was executed as written. The Task 1 route intentionally used Fastify's default `callNotFound` and had no try/catch, so Tasks 2 and 3 had genuine RED evidence (7 and 13 failing tests).

## Open Points (flagged in the plan, not resolved here)

- Future-dated activities are served by this route too (18-04 open user decision, T-18-16 stays `accept`). No date filter built.
- A wrong `WORK_ACTIVITY_DOCS_PATH` or mount looks like "no body" (drive API 404); the info log per null body and the `.env.example` deploy check are the only signals.
- Alt text is raw Markdown and hidden Word text can survive; the Phase 20 renderer must sanitise. The backend only strips image nodes and collapses alt whitespace.
- A 5 s timeout may give one 503 for a very large document on a cold drive API cache.

## Known Stubs

None.

## Threat Flags

None. The new route is covered by the plan's threat model.

## Self-Check: PASSED

All six task commits exist on the branch; `backend/src/activities.ts`, `backend/src/services/storage.ts`, `backend/src/config.ts`, `backend/src/app.ts` and both test files carry the described changes; tests and typecheck green.
