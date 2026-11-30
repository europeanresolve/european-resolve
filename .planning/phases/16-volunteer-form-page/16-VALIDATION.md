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

Filled by the planner per task. Requirement → test file map from 16-RESEARCH.md:

| Requirement | Behavior | Test Type | File | File Exists | Status |
|-------------|----------|-----------|------|-------------|--------|
| POS-03 | `fetchPositions` returns list / `[]` / `null` on failure | unit | `src/__tests__/volunteer-api.test.ts` | ❌ W0 | ⬜ pending |
| FORM-01, FORM-03 | `submitApplication` maps 201/400/429/503/network | unit | `src/__tests__/volunteer-api.test.ts` | ❌ W0 | ⬜ pending |
| POS-03, POS-04 | Page renders build list, checking state, empty notice | integration | `src/__tests__/volunteer-page.test.tsx` | ❌ W0 | ⬜ pending |
| POS-03, POS-04, FORM-01 | Client refresh, empty notice, Apply preselect, markdown safety | component | `src/__tests__/VolunteerClient.test.tsx` | ❌ W0 | ⬜ pending |
| FORM-01, FORM-02, FORM-03 | Form submit payload, required/consent checks, error/success states | component | `src/__tests__/VolunteerForm.test.tsx` | ❌ W0 | ⬜ pending |
| FORM-04 | `volunteer.*` keys, no em dash, fallback, sitemap entry | unit | `src/__tests__/volunteer-copy.test.ts` | ❌ W0 | ⬜ pending |
| FORM-04 | Static export emits `out/volunteer.html` | build smoke | `npm run build` | n/a | ⬜ pending |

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
