---
phase: "19"
slug: "our-work-feed"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.5, jsdom, @testing-library/react 16, jest-dom matchers |
| **Config file** | `vitest.config.ts` (includes `src/**/*.test.{ts,tsx}`, `src/**/*.spec.{ts,tsx}`; `@` alias) |
| **Quick run command** | `npx vitest run src/__tests__/work` (and the specific files a task touches) |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Estimated runtime** | ~30 seconds (full suite) |

---

## Sampling Rate

- **After every task commit:** Run the quick run command for the files the task touches
- **After every plan wave:** Run the full suite command
- **Before `/gsd-verify-work`:** Full suite green, both build smokes (fail and success), then preview checks
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

Filled by the planner per task. Requirement-level map from research:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| FEED-01 | Newest first; card shows date, title, impact (headline when present), type, place, campaign name | unit + component | `npx vitest run src/__tests__/work.test.ts src/__tests__/ActivityFeed.test.tsx` | ❌ W0 | ⬜ pending |
| FEED-01 | Date string equals the sheet date in any host time zone | unit | `npx vitest run src/__tests__/work.test.ts` (optionally `TZ=Pacific/Kiritimati`) | ❌ W0 | ⬜ pending |
| FEED-02 | Refresh replaces the list (new item appears, removed item disappears) | component | `npx vitest run src/__tests__/ActivityFeed.test.tsx` | ❌ W0 | ⬜ pending |
| FEED-03 | Future-dated items hidden at build and on refresh, Brussels date | unit + component | `npx vitest run src/__tests__/work.test.ts src/__tests__/ActivityFeed.test.tsx` | ❌ W0 | ⬜ pending |
| FEED-04 | Nav "Our work" → `/work`; `/work` once in the sitemap | unit | `npx vitest run src/__tests__/work-copy.test.ts src/__tests__/components.test.tsx` | ❌ W0 (components.test.tsx exists) | ⬜ pending |
| FEED-05 | Loaders and pages reject on null / 503 / empty / nothing visible; refresh failure keeps the list | unit + component | `npx vitest run src/__tests__/work-build.test.ts src/__tests__/work-page.test.tsx src/__tests__/ActivityFeed.test.tsx` | ❌ W0 | ⬜ pending |
| FEED-05 | `next build` exits non-zero with the backend down | smoke | `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:9 npm run build; test $? -ne 0` | n/a | ⬜ pending |
| FEED-06 | Homepage shows the 3 newest with dates and badges, "See all our work" → `/work`; refreshes | component | `npx vitest run src/__tests__/LatestWork.test.tsx src/__tests__/about.test.tsx` | ❌ W0 | ⬜ pending |
| D-11 | `work.*` keys: no em dash; other locales fall back to English | unit | `npx vitest run src/__tests__/work-copy.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

**Build smoke (success path) without Phase 18:** run a local fixture server serving `{ activities: [...] }` and `{ campaigns: [...] }` on port 4010, then `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:4010 npm run build && test -f out/work.html`. The URL gets inlined into that local client bundle; never deploy it.

---

## Wave 0 Requirements

- [ ] `npm ci` in the worktree
- [ ] `src/__tests__/work.test.ts`: `formatActivityDate`, `brusselsToday`, `visibleActivities`, fetchers (null vs list, envelope check)
- [ ] `src/__tests__/work-build.test.ts`: with `vi.mock("server-only", () => ({}))`
- [ ] `src/__tests__/work-page.test.tsx`, `ActivityFeed.test.tsx`, `LatestWork.test.tsx`, `work-copy.test.ts`
- [ ] Update `about.test.tsx` and `copy-sweep.test.tsx` to `await Home()` with a fetch stub (and `vi.mock("server-only")`)
- [ ] Fixture builder `makeActivity(overrides)` (pattern from `events-page.spec.tsx` `makeEvent`), local to each test file

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Feed and teaser render against the real backend on a Cloudflare preview | FEED-01, FEED-02, FEED-06 | Needs Phase 18 deployed and preview CORS (SRC-10) | Open the preview `/work` and `/`; publish a row, reload, see it appear; unpublish, reload, see it disappear |
| Nav fits on one row at 320px and 360px with three links | FEED-04 | Visual layout | Headless Chromium or device check on the preview |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
