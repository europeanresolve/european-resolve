---
phase: "16"
slug: "volunteer-form-page"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-30"
---

# Phase 16 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^4.1.5 + @testing-library/react ^16.3.2 + jest-dom (jsdom) |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx vitest run src/__tests__/volunteer src/__tests__/Volunteer` |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Estimated runtime** | ~5 seconds (baseline 302 tests in 2.6s) |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/__tests__/volunteer src/__tests__/Volunteer`
- **After every plan wave:** Run `npm test && npm run typecheck`
- **Before `/gsd-verify-work`:** Full suite + lint + `npm run build` must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

Filled by the planner per task (2026-11-30). Each test file is created RED by the task that first needs it (TDD mode), so there is no separate Wave 0 plan.

| Task | Wave | Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|------|------|-------------|----------|-----------|-------------------|-------------|--------|
| 16-01-T1 (tracer) | 1 | POS-03, FORM-04 | Page pre-renders cards through the real lib; metadata; static export | integration + build smoke | `npx vitest run src/__tests__/volunteer-page.test.tsx` then `npm run build && grep -c "Volunteer with European Resolve" out/volunteer.html` | ❌ created RED in task | ⬜ pending |
| 16-01-T2 | 1 | POS-03, POS-04 | `fetchPositions` list / `[]` / `null`; checking, empty, load-error, Try again, refresh rules | unit + component | `npx vitest run src/__tests__/volunteer-api.test.ts src/__tests__/VolunteerClient.test.tsx` | ❌ created RED in task | ⬜ pending |
| 16-01-T3 | 1 | POS-03 (D-09, D-10) | Markdown subset, safe links, no raw HTML elements | component | `npx vitest run src/__tests__/VolunteerClient.test.tsx -t "description markdown"` | after 16-01-T2 | ⬜ pending |
| 16-02-T1 (tracer) | 2 | FORM-01, FORM-03 | Filled form POSTs the exact payload; 201 shows focused thank-you panel | component (real lib) + unit | `npx vitest run src/__tests__/VolunteerForm.test.tsx src/__tests__/volunteer-api.test.ts` | ❌ created RED in task | ⬜ pending |
| 16-02-T2 | 2 | FORM-01, FORM-02 | Optional fields, one consent, client checks, summary focus, limits, pre-hydration markup | component | `npx vitest run src/__tests__/VolunteerForm.test.tsx` | after 16-02-T1 | ⬜ pending |
| 16-02-T3 | 2 | FORM-01 (D-06, D-07) | Apply selects and focuses; one position preselected; refresh resets a vanished title | component | `npx vitest run src/__tests__/VolunteerClient.test.tsx -t "choosing a position"` | after 16-01-T2 | ⬜ pending |
| 16-04-T1 (tracer) | 2 | FORM-04 (D-02, D-03) | Sitemap entry; 66 keys, no em dash, English fallback; exported sitemap | unit + build smoke | `npx vitest run src/__tests__/volunteer-copy.test.ts src/__tests__/profile.test.tsx` then `npm run build` | ❌ created RED in task | ⬜ pending |
| 16-04-T2 | 2 | FORM-04 | Page layout CSS, dark `--color-error` | grep + build (+ human check) | `npx vitest run src/__tests__/volunteer-page.test.tsx && npm run build` | n/a | ⬜ pending |
| 16-03-T1 (tracer) | 3 | FORM-03 | Full `submitApplication` mapping; send-error notice; Sending state; no double POST | unit + component | `npx vitest run src/__tests__/volunteer-api.test.ts src/__tests__/VolunteerForm.test.tsx` | after 16-02-T1 | ⬜ pending |
| 16-03-T2 | 3 | FORM-03, POS-03 (D-15) | Server field errors; closed position refetch and reset | component | `npx vitest run src/__tests__/VolunteerForm.test.tsx -t "server field errors\|closed position"` | after 16-02-T1 | ⬜ pending |
| 16-03-T3 | 3 | all | Full gate, export smoke, nothing on main (+ D-20 human checks) | suite + build + git | `npm test && npm run typecheck && npm run lint && npm run build` | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/volunteer-api.test.ts` — RED tests for POS-03, FORM-01, FORM-03 lib contract
- [ ] `src/__tests__/volunteer-page.test.tsx`, `VolunteerClient.test.tsx`, `VolunteerForm.test.tsx`
- [ ] `src/__tests__/volunteer-copy.test.ts`
- [ ] `npm install react-markdown@^10.1.0` before the markdown tests

No framework install needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Keyboard walk-through and screen reader announcements | FORM-03 | Needs a real browser + assistive tech | Tab through the form on the preview deploy; submit empty, then filled; confirm focus moves to summary / result and VoiceOver announces it |
| End-to-end submit against a local backend | FORM-01, POS-03 | Backend needs drive API credentials | Run backend on `PORT=8080`, `NEXT_PUBLIC_BACKEND_URL=http://localhost:8080 npm run dev`, submit, confirm row stored |
| Positions refresh on reload after sheet edit | POS-03 | Needs live sheet | Add/remove a row in `positions.xlsx`, reload, confirm list changes without a build |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
