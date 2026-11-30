---
phase: 16-volunteer-form-page
verified: 2026-11-30T19:45:00Z
status: human_needed
score: 28/31 must-haves verified
covered_files: [".planning/phases/16-volunteer-form-page/16-01-PLAN.md", ".planning/phases/16-volunteer-form-page/16-01-SUMMARY.md", ".planning/phases/16-volunteer-form-page/16-02-PLAN.md", ".planning/phases/16-volunteer-form-page/16-02-SUMMARY.md", ".planning/phases/16-volunteer-form-page/16-03-PLAN.md", ".planning/phases/16-volunteer-form-page/16-03-SUMMARY.md", ".planning/phases/16-volunteer-form-page/16-04-PLAN.md", ".planning/phases/16-volunteer-form-page/16-04-SUMMARY.md", "src/__tests__/VolunteerClient.test.tsx", "src/__tests__/VolunteerForm.test.tsx", "src/__tests__/volunteer-api.test.ts", "src/__tests__/volunteer-copy.test.ts", "src/__tests__/volunteer-page.test.tsx", "src/app/sitemap.ts", "src/app/volunteer/page.module.css", "src/app/volunteer/page.tsx", "src/components/ui/VolunteerClient.module.css", "src/components/ui/VolunteerClient.tsx", "src/components/ui/VolunteerForm.module.css", "src/components/ui/VolunteerForm.tsx", "src/lib/volunteer.ts", "src/locales/en.ts", "src/locales/types.ts", "src/styles/tokens.css"]
covered_digest: "v4:sha256:08aece9a5562c312020c2f53b99694924ec859616b24880a5566f029fcfc7171"
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "VolunteerForm.tsx contains volunteer-applications URL pattern (16-02 artifact contains check)"
    reason: "POST URL lives in submitApplication() in src/lib/volunteer.ts; VolunteerForm calls submitApplication — verified by VolunteerForm.test.tsx POST assertion and volunteer-api integration"
    accepted_by: "gsd-verifier"
    accepted_at: "2026-11-30T19:45:00Z"
human_verification:
  - test: "Local E2E (D-20): backend on :8080 with drive API env, NEXT_PUBLIC_BACKEND_URL in .env.local, submit one application"
    expected: "Thank-you names position; one record in volunteer collection; no OPTIONS on /positions"
    why_human: "Drive API credentials and real browser; tests stub fetch"
  - test: "Live sheet: add/remove positions.xlsx row after cache TTL; submit after removing selected position"
    expected: "Reload shows new row without rebuild; closed position shows D-15 message, refetch, entries kept"
    why_human: "Needs live spreadsheet and timed cache"
  - test: "VoiceOver keyboard walk-through on /volunteer (empty submit, summary links, success, backend stopped)"
    expected: "Visual tab order; honeypot skipped; Apply focuses select; summary, send-error and thank-you focused and announced; visible focus ring (roadmap SC3)"
    why_human: "Assistive technology and full keyboard path"
  - test: "Cloudflare preview on feature branch ZioHimself/volunteer-form (never main)"
    expected: "Build succeeds; without deployed backend shows checking then load-error with Try again; production has no /volunteer"
    why_human: "Requires user push and Cloudflare preview environment"
  - test: "No-JS load of built /volunteer (serve out or preview)"
    expected: "Pre-rendered state readable; Send disabled when list pre-rendered; noscript contact line visible"
    why_human: "Browser JS-disabled setting"
  - test: "Viewport layout (16-04): npm run dev, /volunteer at 375px and 320px, light and dark"
    expected: "Centre column, no horizontal scroll; first card or notice on first screen at 375px; readable text and input borders including field errors"
    why_human: "Layout fit and contrast in real browsers"
  - test: "WCAG contrast on /volunteer (16-04 backstop)"
    expected: "Text/background pairs ≥4.5:1 and input borders ≥3:1 in light and dark with --color-red-60 error override"
    why_human: "verification: backstop — no held-out contrast measurement in repo"
  - test: "Long titles at 320px (16-01 backstop)"
    expected: "Titles and bare URLs stay inside cards at 320px width"
    why_human: "verification: backstop — overflow-wrap present in CSS but viewport wrap not measured"
  - test: "BMP emoji at maxLength (16-02 backstop)"
    expected: "Emoji-filled fields at maxLength are not rejected by backend for UTF-16 vs code point length"
    why_human: "verification: backstop — no property/held-out test for encoding edge"
---

# Phase 16: Volunteer form page Verification Report

**Phase Goal:** On a Cloudflare preview deploy of the feature branch, a visitor can open the volunteer page, choose one open position and apply through an accessible form; when no position is open they see a notice instead of the form. Nothing is merged to `main`; production is unchanged at phase end.

**Verified:** 2026-11-30T19:45:00Z  
**Status:** human_needed  
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (roadmap contract)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Pre-rendered HTML lists open positions (no JS); client refreshes `GET /positions` with `no-store` | ✓ VERIFIED | `page.tsx` passes `initialPositions` from `fetchPositions()`; `VolunteerClient` mount refresh; tests in `VolunteerClient.test.tsx`, `volunteer-page.test.tsx`; `volunteer.ts` `no-store` pattern verified |
| 2 | Full field set, single consent, client validation blocks submit | ✓ VERIFIED | `VolunteerForm.tsx` + `VolunteerForm.test.tsx`; no `newsletter` in form/locales; honeypot `website` with `tabIndex -1` |
| 3 | Success/error with entries kept; focus on result; keyboard + AT | ⚠️ Partial (code + unit tests) | `submitApplication` mapping + send-error/success UI covered by 378 tests; jsdom checks focus/summary; **full keyboard and screen reader path deferred to D-20 human checks** |
| 4 | Empty positions → notice, no form | ✓ VERIFIED | `VolunteerClient` empty state; tests for `[]` and build+refresh empty |
| 5 | Static export, 66 `volunteer.*` keys, no em dash, EN fallback | ✓ VERIFIED | `npm run build` emits `out/volunteer.html` and sitemap loc; `volunteer-copy.test.ts`; `grep` OG title in export |

**Score:** 28/31 truths verified in code/tests (3 `verification: backstop` items routed to human); **0** present-but-behavior-unverified (focus paths covered in jsdom where asserted).

### Plan prohibitions

| Statement | Status | Evidence |
|-----------|--------|----------|
| Success only on HTTP 201 | ✓ VERIFIED (test) | `volunteer-api.test.ts` — `200 is not success` passes |
| Phase work not on `main` | ✓ VERIFIED (test) | Branch `ZioHimself/volunteer-form`; `git ls-tree main -- src/app/volunteer` empty |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/lib/volunteer.ts` | fetch + submit API | ✓ VERIFIED | Exports, `submitApplication`, `/volunteer-applications` |
| `src/app/volunteer/page.tsx` | Static route + build fetch | ✓ VERIFIED | Wired to `VolunteerClient` |
| `src/components/ui/VolunteerClient.tsx` | State machine + cards | ✓ VERIFIED | List/empty/checking/error |
| `src/components/ui/VolunteerForm.tsx` | Form + outcomes | ✓ VERIFIED | `submitApplication` via lib (override on literal path in file) |
| `src/app/sitemap.ts` | `/volunteer` once | ✓ VERIFIED | 7 URLs in profile test |
| `src/__tests__/volunteer-copy.test.ts` | FORM-04 guard | ✓ VERIFIED | 66 keys, em dash ban |
| `src/app/volunteer/page.module.css` | UI-SPEC shell | ✓ VERIFIED | `max-width: 42rem`, padding, clamp h1 |
| `src/styles/tokens.css` | Dark `--color-red-60` errors | ✓ VERIFIED | 2 dark blocks |

gsd-tools `verify.artifacts`: 16-01, 16-03, 16-04 all pass; 16-02 failed artifact probe on `volunteer-applications` string in `VolunteerForm.tsx` only — **overridden** (URL in `volunteer.ts`, exercised by tests).

### Key Link Verification

| From | To | Via | Status |
|------|-----|-----|--------|
| `page.tsx` | `volunteer.ts` | `initialPositions={await fetchPositions()}` | ✓ WIRED |
| `VolunteerClient` | `volunteer.ts` | `fetchPositions({ cache: "no-store" })` | ✓ WIRED |
| `VolunteerForm` | `volunteer.ts` | `submitApplication(payload)` | ✓ WIRED |
| `VolunteerForm` | `VolunteerClient` | `onPositionClosed` → `refresh()` | ✓ WIRED |
| `page.tsx` | `page.module.css` | `styles.inner` etc. | ✓ WIRED |

All plan `verify.key-links` JSON: `all_verified: true` (4+3+2+2 links).

### Data-Flow Trace (Level 4)

| Artifact | Data variable | Source | Status |
|----------|---------------|--------|--------|
| Position cards | `positions` | Build-time `fetchPositions()` + client refresh | ✓ FLOWING |
| Form POST body | `ApplicationPayload` | Controlled inputs → `submitApplication` | ✓ FLOWING |
| Empty/error notices | locale strings | `t("volunteer.*")` from `en.ts` | ✓ FLOWING |

No hollow props or static-only position lists when backend is reachable at build time.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full unit suite | `npm test` | 378 passed | ✓ PASS |
| 201-only prohibition | `npx vitest run … -t "200 is not success"` | 1 passed | ✓ PASS |
| Static export | `npm run build` | `/volunteer` in route list | ✓ PASS |
| Export smoke | `grep` OG title in `out/volunteer.html` | 1 match | ✓ PASS |
| Sitemap | `grep` volunteer loc in `out/sitemap.xml` | 1 match | ✓ PASS |
| D-11 HTML state | `grep -cE` checking/empty/Apply in `out/volunteer.html` | ≥1 | ✓ PASS |
| No nav discovery | `rg /volunteer` in Nav/Footer/home | no matches | ✓ PASS |

### Probe Execution

Step 7c: No `probe-*.sh` declared for this phase — **SKIPPED**.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| FORM-01 | Submit full application payload | ✓ SATISFIED | `VolunteerForm.test.tsx`, `volunteer-api.test.ts` |
| FORM-02 | Single volunteering consent | ✓ SATISFIED | One consent field; tests block unticked |
| FORM-03 | Accessible success/error states | ✓ SATISFIED (automated) | Send-error, summary, thank-you tests; human AT walk pending |
| FORM-04 | Static export + `volunteer.*` keys | ✓ SATISFIED | Build + `volunteer-copy.test.ts` |
| POS-03 | Pre-render + client refresh | ✓ SATISFIED | Page SSR + `VolunteerClient` refresh tests |
| POS-04 | Empty notice, no form | ✓ SATISFIED | Empty state tests |

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| — | None | — | No TBD/FIXME in phase implementation files |

### Human Verification Required

Automated gate from 16-03-T3 is green (`npm test`, typecheck, lint, build on feature branch). **D-20 and 16-04 viewport checks remain pending** per `16-03-SUMMARY.md` and `16-04-SUMMARY.md`:

1. **Local E2E with drive API** — submit stores one record.
2. **Live `positions.xlsx` churn** — reload without rebuild; D-15 closed position after sheet edit.
3. **VoiceOver + keyboard** — roadmap SC3 assistive announcements and full tab order.
4. **Cloudflare preview** — feature branch only; production unchanged.
5. **No-JS** — disabled submit + noscript line on built HTML.
6. **320–375px layout** — centred column, no horizontal scroll, first-screen content.
7. **Backstops** — contrast ratio, 320px card overflow visual, BMP/emoji maxLength vs backend (no held-out tests).

Complete these before treating the phase goal as fully closed for go-live readiness (Phase 17 merge remains separate).

### Gaps Summary

No **code gaps** block the phase implementation: routes, lib, form, tests, and static export exist and wire correctly. **Process gaps:** manual UAT from plan 16-03 Task 3 and 16-04 Task 2 human-check were explicitly not run in the executor; `16-VALIDATION.md` still notes “manual D-20 UAT pending.” Status is **human_needed**, not `gaps_found`.

---

_Verified: 2026-11-30T19:45:00Z_  
_Verifier: Claude (gsd-verifier)_