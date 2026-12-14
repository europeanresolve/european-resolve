---
phase: "19"
slug: "our-work-feed"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
refreshed: "2026-12-14"
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Refreshed 2026-12-14 from the updated 19-RESEARCH.md (design A: carousel, date tile, `/work` rows, no photos). The per-task rows are keyed by requirement until the plans exist; the planner fills in task IDs.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.5, jsdom 29, @testing-library/react 16, jest-dom matchers |
| **Config file** | `vitest.config.ts` (includes `src/**/*.test.{ts,tsx}` and `src/**/*.spec.{ts,tsx}`; `@` alias; `vitest.setup.ts`) |
| **Quick run command** | `npx vitest run src/__tests__/work` (substring filter; every new test file is named `work-*.test.ts(x)`) |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Baseline** | 20 files, 381 tests pass; typecheck and lint clean |
| **Estimated runtime** | ~30 seconds for the full suite, a few seconds for the quick run |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/__tests__/work` plus any legacy test file the task edited
- **After every plan wave:** Run `npm test && npm run typecheck && npm run lint`
- **Before `/gsd-verify-work`:** Full suite green, both build smokes, manual preview checks
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD | TBD | TBD | FEED-01 | — | Newest first, stable for equal dates; row shows impact, summary and campaign name only when present; date equals the sheet date in any host timezone; tile `aria-hidden`, `<time datetime>` once | unit + component | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-list.test.tsx src/__tests__/work-cards.test.tsx` (also `TZ=Pacific/Kiritimati npx vitest run src/__tests__/work-lib.test.ts`) | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | FEED-02 | — | Refresh replaces the list: a new row appears, an unpublished row disappears; cards keyed by slug | component | `npx vitest run src/__tests__/work-list.test.tsx src/__tests__/work-carousel.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | FEED-03 | — | Future-dated activities hidden at build and on refresh, at the Europe/Brussels date boundary | unit + component | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-list.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | FEED-04 | — | Nav "Our work" links to `/work`; `/work` appears once in the sitemap (total 8) | unit | `npx vitest run src/__tests__/work-copy.test.ts src/__tests__/components.test.tsx src/__tests__/profile.test.tsx` | components and profile exist (edit), work-copy ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | FEED-05 | — | Loaders and pages throw on null, 503, malformed, empty or nothing visible; a failed or empty refresh keeps the list | unit + component | `npx vitest run src/__tests__/work-build.test.ts src/__tests__/work-page.test.tsx src/__tests__/work-list.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | FEED-05 | — | `next build` exits non-zero with the backend down, and exits 0 against a fixture backend and writes `out/work.html` | build smoke | see Build smokes | n/a | ⬜ pending |
| TBD | TBD | TBD | FEED-06 | — | Homepage shows the five latest with "All activities" to `/work`; refresh slices to 5 after filtering; counter, bars, `aria-disabled` at both ends; N = 1 hides controls; end padding and focus handling | component + pure | `npx vitest run src/__tests__/work-carousel.test.tsx src/__tests__/work-carousel-math.test.ts src/__tests__/about.test.tsx` | carousel files ❌ W0, about exists (edit) | ⬜ pending |
| TBD | TBD | TBD | D-11 | — | `work.*` keys exist, contain no em dash, and other locales fall back to English | unit | `npx vitest run src/__tests__/work-copy.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Build smokes (commands, not tests)

- **Failure path (FEED-05):** `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:9 npm run build; test $? -ne 0`
- **Success path:** run a fixture server answering `/activities` with `{"activities":[{"slug":"a","title":"T","date":"2026-01-15","category":"Event","impact":null,"summary":null,"campaign":"r4u"}]}` and `/campaigns` with `{"campaigns":[{"slug":"r4u","name":"Run for Ukraine 2026"}]}`, then `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:<port> npm run build && test -f out/work.html`. Unverified until phase 19 code exists. The wire shapes come from the phase 18 plans, not shipped code.

---

## Wave 0 Requirements

- [ ] `src/__tests__/work-lib.test.ts`: `formatActivityDate`, `dateParts`, `brusselsToday`, `visibleActivities`, fetchers, `campaignNames`
- [ ] `src/__tests__/work-build.test.ts` (with `vi.mock("server-only", () => ({}))`)
- [ ] `src/__tests__/work-carousel-math.test.ts`: `nearestIndex`, `stepTarget`
- [ ] `src/__tests__/work-carousel.test.tsx`, `work-list.test.tsx`, `work-cards.test.tsx`, `work-page.test.tsx`, `work-copy.test.ts`
- [ ] Edit `about.test.tsx` (5 renders) and `copy-sweep.test.tsx` (1 renderer): `await Home()` with a `fetch` stub and the `server-only` mock
- [ ] Edit the `components.test.tsx` Nav "Events" test; edit the `profile.test.tsx` sitemap count from 7 to 8
- [ ] A local `makeActivity(overrides)` builder in each test file (no shared fixtures module exists)
- [ ] jsdom stubs for `Element.prototype.scrollTo` and `scrollIntoView` inside the carousel test file only (not in `vitest.setup.ts`)
- [ ] Framework install: none

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Four "next" clicks reach "5 / 5" and next becomes disabled at 1440 px; swipe and shift-wheel scroll | FEED-06 | jsdom has no layout or scroll-snap | Cloudflare preview at 1440 px |
| About 1.2 cards, arrows hidden, bars and counter kept, card 5 snaps to the gutter | FEED-06 | Layout | Preview at 375 px |
| Tab through cards: each focused card snaps into view, ring surrounds the whole card | FEED-06 | Focus and scroll interaction | Keyboard on the preview |
| Reduced motion: button clicks jump, no smooth scroll | FEED-06 | `matchMedia` is absent in jsdom | Emulate `prefers-reduced-motion: reduce` |
| Header stays at most 65 px tall at 320 and 360 px | FEED-04 | Layout | Preview at 320 and 360 px |
| Tile month text identical after hydration, no console warning | FEED-01 | WebKit-specific `Intl` output | Safari on the preview |
| Longest title (15 February Shahed replica) clamps to 3 lines on card and row; the full title is the link's accessible name | FEED-01 | Layout | Preview, then inspect the accessibility tree |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
