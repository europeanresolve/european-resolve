---
phase: "19"
slug: "our-work-feed"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-07"
refreshed: "2026-12-14"
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Refreshed 2026-12-14 from the updated 19-RESEARCH.md (design A: carousel, date tile, `/work` rows, no photos). The per-task map below is filled from plans 19-01 to 19-08.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.5, jsdom 29, @testing-library/react 16, jest-dom matchers |
| **Config file** | `vitest.config.ts` (includes `src/**/*.test.{ts,tsx}` and `src/**/*.spec.{ts,tsx}`; `@` alias; `vitest.setup.ts`) |
| **Quick run command** | `npx vitest run src/__tests__/work` (substring filter; every new test file is named `work-*.test.ts(x)`) |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Baseline** | 20 files, 381 tests pass; typecheck and lint clean |
| **Estimated runtime** | ~30 seconds for the full suite, a few seconds for the quick run; each build smoke takes up to a few minutes |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/__tests__/work` plus any legacy test file the task edited (`components`, `profile`, `nav-css`, `about`, `copy-sweep`)
- **After every plan wave:** Run `npm test && npm run typecheck && npm run lint`
- **Before `/gsd-verify-work`:** Full suite green, both build smokes, manual preview checks
- **Max feedback latency:** 60 seconds (build smokes excepted)

---

## Per-Task Verification Map

Task IDs are `<plan>-T<n>`. Every automated command targets a test file that the task's own RED step creates (TDD), so "File Exists" reads W0 until that task runs. Threat refs point at the `<threat_model>` of the plan that owns the task.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 19-01-T1 | 19-01 | 1 | FEED-05, FEED-03, FEED-01 | T-19-01, T-19-02 | `loadActivitiesOrThrow` resolves visible rows newest first; throws "Refusing to build" on network error, 503, malformed envelope; throws "empty feed" on `[]` or all-future | unit (tracer) | `npx vitest run src/__tests__/work-build.test.ts` | exists | ✅ green |
| 19-01-T2 | 19-01 | 1 | FEED-01, FEED-03 | T-19-02 | Date text and tile parts identical in three host timezones; long month only; Brussels boundary; stable newest-first sort; today visible, tomorrow hidden | unit | `npx vitest run src/__tests__/work-lib.test.ts` and `TZ=Pacific/Kiritimati npx vitest run src/__tests__/work-lib.test.ts` and `TZ=America/Los_Angeles npx vitest run src/__tests__/work-lib.test.ts` | exists | ✅ green |
| 19-01-T3 | 19-01 | 1 | FEED-05, FEED-01 | T-19-03, T-19-05, T-19-09 | Fetchers return null on every failure and after 10 s; campaign name lookup never returns a slug or function; `activityHref` stays a path under /work/; `fillTemplate` keeps `$` sequences; campaigns loader throws on empty | unit | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-build.test.ts` | exists | ✅ green |
| 19-02-T1 | 19-02 | 1 | FEED-04, D-11 | T-19-06 | Nav link "Our work" to /work, no "Events"; nine `work.*` keys verbatim, no em dash, other locales fall back to English | unit (tracer) | `npx vitest run src/__tests__/work-copy.test.ts src/__tests__/components.test.tsx` | work-copy exists, components exists (edit) | ✅ green |
| 19-02-T2 | 19-02 | 1 | FEED-04 | — | `.nav` padding-inline pinned inside the 22.5rem media block; existing nav pins still hold | unit (CSS source) | `npx vitest run src/__tests__/nav-css.test.ts` | exists (edit) | ✅ green |
| 19-02-T3 | 19-02 | 1 | FEED-04 | T-19-07 | `/work` once in `sitemap()`, 8 unique URLs, still synchronous | unit | `npx vitest run src/__tests__/profile.test.tsx src/__tests__/volunteer-copy.test.ts` | exists (edit) | ✅ green |
| 19-03-T1 | 19-03 | 2 | FEED-06, FEED-01 | T-19-08, T-19-23, T-19-10 | Card: four fields, one `<time>`, tile `aria-hidden`, link name = full title; markup payload stays text; extra wire keys never reach the DOM; source and CSS contract pins | component | `npx vitest run src/__tests__/work-cards.test.tsx` | exists | ✅ green |
| 19-03-T2 | 19-03 | 2 | FEED-01 | T-19-08, T-19-10 | Row: impact, summary, campaign line only when present, no empty element; plain text; two-column CSS pins | component | `npx vitest run src/__tests__/work-cards.test.tsx` | exists | ✅ green |
| 19-04-T1 | 19-04 | 2 | FEED-02 | T-19-11 | First render is `initial`; non-empty refresh replaces (new appears, removed disappears) | hook (tracer) | `npx vitest run src/__tests__/work-refresh.test.tsx` | exists | ✅ green |
| 19-04-T2 | 19-04 | 2 | FEED-03, FEED-05, FEED-02 | T-19-12, T-19-13 | Failure, empty and all-future refresh keep the list; Brussels boundary on refresh; limit after filter; stable order; unmount safe | hook | `npx vitest run src/__tests__/work-refresh.test.tsx` and `TZ=Pacific/Kiritimati npx vitest run src/__tests__/work-refresh.test.tsx` | exists | ✅ green |
| 19-04-T3 | 19-04 | 2 | FEED-02 | — | Campaign map refreshes whole, keeps build map on failure or empty | hook | `npx vitest run src/__tests__/work-refresh.test.tsx` | exists | ✅ green |
| 19-05-T1 | 19-05 | 3 | FEED-01, FEED-03, FEED-05 | T-19-01, T-19-15, T-19-16 | `/work` renders h1 and newest-first rows; no slug as campaign name; intro paragraph (work.listIntro) under the h1, no chips or switcher; metadata description equals the intro; page rejects on every bad backend response | component (tracer) | `npx vitest run src/__tests__/work-page.test.tsx` | exists | ✅ green |
| 19-05-T2 | 19-05 | 3 | FEED-02, FEED-03, FEED-05 | T-19-11, T-19-13, T-19-15 | List refresh replaces and keeps by the rules; no loading, error or empty state; rows keyed by slug; campaign refresh | component | `npx vitest run src/__tests__/work-list.test.tsx src/__tests__/work-page.test.tsx` | exists | ✅ green |
| 19-06-T1 | 19-06 | 3 | FEED-06 | — | Snap math; carousel renders five cards, `1 / 5`, scroll updates counter, Next calls `scrollTo({ left })` once | unit + component (tracer) | `npx vitest run src/__tests__/work-carousel-math.test.ts src/__tests__/work-carousel.test.tsx` | exists | ✅ green |
| 19-06-T2 | 19-06 | 3 | FEED-06, FEED-02, FEED-03 | T-19-17 | `aria-disabled` at both ends and ignored clicks; N = 1 and 0; focus calls `scrollIntoView`; refresh slice and clamp; aria semantics | component | `npx vitest run src/__tests__/work-carousel.test.tsx` | exists | ✅ green |
| 19-06-T3 | 19-06 | 3 | FEED-06 | T-19-18 | CSS contract: end padding, snap, `cqw`, reduced motion only under no-preference, buttons hidden under 48rem, link hover colour | unit (CSS source) | `npx vitest run src/__tests__/work-carousel.test.tsx src/__tests__/work-carousel-math.test.ts` | exists | ✅ green |
| 19-07-T1 | 19-07 | 4 | FEED-06, FEED-05, FEED-02, FEED-03 | T-19-19, T-19-20 | Home keeps its hero, adds the carousel with five cards and `/work` link, rejects on bad backend responses; about and copy-sweep tests migrated to `await Home()` | component | `npx vitest run src/__tests__/work-home.test.tsx src/__tests__/about.test.tsx src/__tests__/copy-sweep.test.tsx` and `npm test` | work-home exists, about and copy-sweep exist (edit) | ✅ green |
| 19-08-T1 | 19-08 | 5 | FEED-05 | T-19-21, T-19-22 | Real `next build` against a dead backend exits non-zero with "Refusing to build" | build smoke (tracer) | `node scripts/work-build-smoke.mjs fail` | exists | ✅ green |
| 19-08-T2 | 19-08 | 5 | FEED-05, FEED-01, FEED-04, FEED-06 | T-19-21, T-19-22 | Real build against a fixture backend writes `out/work.html` (seven rows newest first, campaign line, no future row), `out/index.html` (five card links, `/work` link) and a sitemap with `/work` | build smoke | `node scripts/work-build-smoke.mjs pass` | exists | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

Requirement coverage check: FEED-01 (19-01, 19-03, 19-05, 19-08), FEED-02 (19-04, 19-05, 19-06, 19-07), FEED-03 (19-01, 19-04, 19-05, 19-06, 19-07), FEED-04 (19-02, 19-08), FEED-05 (19-01, 19-04, 19-05, 19-07, 19-08), FEED-06 (19-03, 19-06, 19-07, 19-08).

---

## Build smokes (automated by `scripts/work-build-smoke.mjs`, plan 19-08)

- **Failure path (FEED-05):** `node scripts/work-build-smoke.mjs fail` runs `npm run build` against `http://127.0.0.1:9` and passes only when the build exits non-zero and its output contains "Refusing to build" (so a font-download failure is not mistaken for a fail-closed pass). Equivalent manual form: `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:9 npm run build; test $? -ne 0`.
- **Success path:** `node scripts/work-build-smoke.mjs pass` starts a loopback fixture server answering `/activities` and `/campaigns` with the shipped wire shape (seven visible rows, one future-dated row, one campaign), builds against it, and checks `out/work.html`, `out/index.html` and `out/sitemap.xml`. The wire shapes were verified against `backend/src/activities.ts` and `campaigns.ts` at HEAD; re-check after phase 18 is replanned.
- Both modes need network access to fonts.googleapis.com (`next/font/google`), delete `.next/` and `out/` afterwards, and print a never-deploy warning: `NEXT_PUBLIC_BACKEND_URL` is inlined into the client bundle.
- `node scripts/work-build-smoke.mjs serve [port]` serves the fixtures for `npm run dev` while the production API lacks the routes.

---

## Wave 0 Requirements

Tests are written first inside each task (RED before GREEN), so the files below are created by the named task's RED step; there is no separate scaffold task. No shared fixtures module exists or is added: each test file has its own `makeActivity(overrides)` builder and fetch stub.

- [x] `src/__tests__/work-build.test.ts` (with `vi.mock("server-only", () => ({}))`): created in 19-01-T1, extended in 19-01-T3
- [x] `src/__tests__/work-lib.test.ts`: created in 19-01-T2 (dates, filter, sort), extended in 19-01-T3 (fetchers, campaign map, `fillTemplate`, `activityHref`)
- [x] `src/__tests__/work-copy.test.ts`: created in 19-02-T1
- [x] `src/__tests__/work-cards.test.tsx`: created in 19-03-T1, extended in 19-03-T2
- [x] `src/__tests__/work-refresh.test.tsx`: created in 19-04-T1, extended in 19-04-T2 and T3
- [x] `src/__tests__/work-page.test.tsx` (with the `server-only` mock): created in 19-05-T1
- [x] `src/__tests__/work-list.test.tsx`: created in 19-05-T2
- [x] `src/__tests__/work-carousel-math.test.ts` and `src/__tests__/work-carousel.test.tsx`: created in 19-06-T1, the component file extended in 19-06-T2 and T3
- [x] `src/__tests__/work-home.test.tsx` (with the `server-only` mock): created in 19-07-T1
- [x] Edit `about.test.tsx` (5 renders of `Home`) and `copy-sweep.test.tsx` (1 renderer): `await Home()` with a `fetch` stub and the `server-only` mock, in 19-07-T1
- [x] Edit `components.test.tsx` Nav test (19-02-T1), `nav-css.test.ts` (19-02-T2), `profile.test.tsx` sitemap count 7 to 8 (19-02-T3)
- [x] jsdom stubs for `Element.prototype.scrollTo` and `scrollIntoView` live inside `work-carousel.test.tsx` only (not in `vitest.setup.ts`), set in `beforeEach`, removed in `afterEach`
- [x] `scripts/work-build-smoke.mjs`: created in 19-08-T1, extended in 19-08-T2
- [x] Framework install: none

---

## Manual-Only Verifications

All of these are recorded as `{ statement, verification: backstop }` truths in the plans, so the verifier reports them as human-needed rather than passing silently.

| Behavior | Requirement | Plan | Why Manual | Test Instructions |
|----------|-------------|------|------------|-------------------|
| Four "next" clicks reach "5 / 5" and next becomes disabled at 1440 px; every card can reach the start edge at 1024 px and 375 px; swipe and shift-wheel scroll | FEED-06 | 19-06 | jsdom has no layout or scroll-snap | Cloudflare preview at 1440, 1024 and 375 px |
| About 1.2 cards, arrows hidden, bars and counter kept, card 5 snaps to the gutter | FEED-06 | 19-06 | Layout | Preview at 375 px |
| Tab through cards: each focused card snaps into view, ring surrounds the whole card | FEED-06 | 19-06 | Focus and scroll interaction | Keyboard on the preview, in Chromium, Safari and Firefox |
| Reduced motion: button clicks jump, no smooth scroll | FEED-06 | 19-06 | `matchMedia` is absent in jsdom; CSS decides | Emulate `prefers-reduced-motion: reduce` |
| Header stays at most 65 px tall and one line at 320 and 360 px | FEED-04 | 19-02 | Layout | Preview at 320 and 360 px |
| Tile month text identical after hydration, no console warning, on `/work` and `/` | FEED-01 | 19-08 | WebKit-specific `Intl` output | Safari on the preview |
| Longest title (15 February Shahed replica) clamps to 3 lines on card and row; the full title is the link's accessible name | FEED-01, FEED-06 | 19-03 | Layout | Preview, then inspect the accessibility tree |
| Longest category keeps the badge on one line (the meta row wraps instead) | FEED-01 | 19-03 | Layout | Preview |
| Real data: rows newest first, dates match the sheet; a row added after the build appears on reload; an unpublished row disappears on reload within the cache window | FEED-01, FEED-02 | 19-08 | Needs phase 18 deployed with published rows and a preview build | Cloudflare preview against the real backend |
| Firefox and a real iPhone Safari spot check of the carousel and the nav height | FEED-06, FEED-04 | 19-08 | Only Chromium and WebKit under Playwright were probed in research | Real devices |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-14 (Nyquist audit: 19 of 19 tasks covered, 0 gaps; build smokes `fail` and `pass` green; manual-only items remain human-needed)

## Validation Audit 2026-12-14

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
