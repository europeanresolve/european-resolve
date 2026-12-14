---
phase: "18"
slug: "activities-and-campaigns-api"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 18 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^4.1.5 (node environment) |
| **Config file** | `backend/vitest.config.ts` |
| **Quick run command** | `cd backend && npx vitest run src/activities.test.ts src/campaigns.test.ts src/allowedOriginCors.test.ts src/services/storage.test.ts` |
| **Full suite command** | `cd backend && npm test && npm run typecheck` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run the quick run command
- **After every plan wave:** Run the full suite command
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

Filled in by the planner per task; requirement-level map from research:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| SRC-01 | A published, OPSEC-checked row maps to exactly `slug`, `title`, `date`, `category` (canonical spelling of Street action, Fundraising, Opinion or Event), `impact`, `summary`, `campaign`; empty `impact`, `summary`, `campaign` give `null`; `summary` is returned trimmed and otherwise as typed | unit + inject | `cd backend && npx vitest run src/activities.test.ts -t "SRC-01"` | ❌ W0 | ⬜ pending |
| SRC-02 | A secret marker in every non-listed `Activities` column (plus the `Campaigns` internal-notes column) never reaches `GET /activities`, `GET /activities/:slug` or `GET /campaigns`; only the seven list keys (plus `body` on the detail route) are present; drafts and held-back rows absent | unit + inject | `cd backend && npx vitest run src/activities.test.ts src/campaigns.test.ts -t "SRC-02"` | ❌ W0 | ⬜ pending |
| SRC-03 | Detail strips images keeping alt; missing docx gives `body: null`; other failures give 503; draft, held-back and unknown slug give the same 404 | unit + inject | `cd backend && npx vitest run src/activities.test.ts src/services/storage.test.ts -t "SRC-03"` | ❌ W0 / storage ✅ extend | ⬜ pending |
| SRC-04 | Campaign shape, stats verbatim and ordered, `asOf`; orphan stats skipped | inject | `cd backend && npx vitest run src/campaigns.test.ts -t "SRC-04"` | ❌ W0 | ⬜ pending |
| SRC-05 | Malformed/duplicate/reserved slug, a category outside the four, an unknown or unpublished campaign: row skipped with a `row N` warning | unit | `cd backend && npx vitest run src/activities.test.ts src/campaigns.test.ts -t "SRC-05"` | ❌ W0 | ⬜ pending |
| SRC-06 | An activity of any category, and a campaign, with `published` ticked but `opsec_checked` empty is skipped and warned with its row number; with initials it is served; on the detail route it answers the same 404 as an unknown slug | unit + inject | `cd backend && npx vitest run src/activities.test.ts src/campaigns.test.ts -t "SRC-06"` | ❌ W0 | ⬜ pending |
| SRC-07 | Datetime cells give the typed calendar date (slice, no Brussels conversion); positions deadlines unchanged | unit | `cd backend && npx vitest run src/activities.test.ts src/positions.test.ts -t "SRC-07\|deadline"` | ❌ W0 / positions ✅ | ⬜ pending |
| SRC-08 | Content guide exists with column reference, impact rules, OPSEC rules | manual + smoke | `test -f backend/docs/work-content-guide.md` | ❌ W0 | ⬜ pending |
| SRC-10 | Origin check table (production, branch alias, hash preview allowed; nested, port, userinfo, uppercase, http, lookalike refused); shared by GET CORS and volunteer POST; empty suffix off | unit + inject | `cd backend && npx vitest run src/allowedOriginCors.test.ts src/volunteer.test.ts -t "SRC-10\|allowed origins"` | ❌ W0 / volunteer ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cd backend && npm ci` (worktree had no `node_modules`)
- [ ] `backend/src/fixtures/work.ts` — drive-shaped rows for the Activities, Campaigns and Campaign stats tabs (a distinct secret marker in every non-listed `Activities` column and in the `Campaigns` internal-notes column, and `ACTIVITY_SECRET_MARKERS` listing them)
- [ ] `backend/src/activities.test.ts`, `backend/src/campaigns.test.ts`, `backend/src/allowedOriginCors.test.ts` — failing tests first (TDD)
- [ ] extend `backend/src/services/storage.test.ts` — document read (404 vs other failures), `nextCursor` guard

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Published row plus docx appears without a deploy | SRC-01, SRC-03 | Needs the real drive API and Drive | Add a row and `<slug>.docx` to the real `work.xlsx`; within the drive API TTL (~5 min) `GET /activities` and `GET /activities/<slug>` return it with a body |
| Checkbox cells arrive as booleans | SRC-01 | Depends on the mailbox.org editor | Tick `Published` in the real workbook and confirm the row is served |
| Preview origin gets CORS | SRC-10 | Needs a deployed backend | `curl -H "Origin: https://ziohimself-feed.european-resolve.pages.dev" -i https://api.european-resolve.org/activities` shows `Access-Control-Allow-Origin` |
| Content guide approved, category list confirmed | SRC-08 | User decision (D-15, D-22) | User reviews `work-content-guide.md` and the Guide tab, and confirms or changes the four categories (Street action, Fundraising, Opinion, Event) that the homepage feedback marks "to be confirmed" |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
