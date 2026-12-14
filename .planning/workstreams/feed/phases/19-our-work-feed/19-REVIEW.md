---
phase: 19-our-work-feed
reviewed: 2026-12-14T00:00:00Z
depth: standard
files_reviewed: 40
files_reviewed_list:
  - scripts/work-build-smoke.mjs
  - src/lib/work.ts
  - src/lib/work-build.ts
  - src/lib/carousel.ts
  - src/lib/useFreshActivities.ts
  - src/app/page.tsx
  - src/app/sitemap.ts
  - src/app/work/page.tsx
  - src/app/work/page.module.css
  - src/components/layout/Nav.tsx
  - src/components/layout/Nav.module.css
  - src/components/ui/ActivityCard.tsx
  - src/components/ui/ActivityCard.module.css
  - src/components/ui/ActivityCarousel.tsx
  - src/components/ui/ActivityCarousel.module.css
  - src/components/ui/ActivityList.tsx
  - src/components/ui/ActivityList.module.css
  - src/components/ui/ActivityMeta.tsx
  - src/components/ui/ActivityMeta.module.css
  - src/components/ui/ActivityRow.tsx
  - src/components/ui/ActivityRow.module.css
  - src/components/ui/DateTile.tsx
  - src/components/ui/DateTile.module.css
  - src/locales/en.ts
  - src/locales/types.ts
  - src/__tests__/about.test.tsx
  - src/__tests__/components.test.tsx
  - src/__tests__/copy-sweep.test.tsx
  - src/__tests__/nav-css.test.ts
  - src/__tests__/profile.test.tsx
  - src/__tests__/work-build.test.ts
  - src/__tests__/work-cards.test.tsx
  - src/__tests__/work-carousel-math.test.ts
  - src/__tests__/work-carousel.test.tsx
  - src/__tests__/work-copy.test.ts
  - src/__tests__/work-home.test.tsx
  - src/__tests__/work-lib.test.ts
  - src/__tests__/work-list.test.tsx
  - src/__tests__/work-page.test.tsx
  - src/__tests__/work-refresh.test.tsx
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
  necessity: 0
status: issues_found
---

# Phase 19: Code Review Report

**Reviewed:** 2026-12-14
**Depth:** standard
**Files Reviewed:** 40
**Status:** issues_found

## Summary

No security vulnerabilities found. Slugs go through `encodeURIComponent`. All API strings render as React text or attributes, and campaign lookup uses `hasOwn`. Fail-closed behaviour is intentional and was not flagged. The em-dash rule holds for all new `work.*` copy, and necessity was checked with no findings.

The carousel end-padding and snap geometry is consistent. The last card can reach the start edge, so the Next button disables correctly.

The real defects are in the fetch layer (`src/lib/work.ts`). The timeout does not cover the body read, and nothing validates the shape of API rows. These weaken both the build gate and the client refresh. There is also one probable focus-ring clipping problem in the carousel CSS.

No structural findings (fallow) were supplied. The reviewer ran no tests, lint or build smoke; WR-04 is based on CSS reading, not a browser check. Only `en.ts` and `types.ts` of the locale files were in scope.

## Warnings

### WR-01: Request timeout is cleared before the response body is read

**File:** `src/lib/work.ts:24`
**Issue:** `fetchWithTimeout` clears the timer in `.finally()` on the `fetch()` promise, which settles when headers arrive. `fetchList` then calls `await res.json()` at line 42 with no abort protection. A backend that sends headers and then stalls the body is not bounded by `API_TIMEOUT_MS`. At build time `next build` can hang indefinitely instead of failing closed, and in the browser the refresh promise never settles. The 10 s timeout test (`work-lib.test.ts:197`) only exercises a hang before headers, so it misses this.
**Fix:** Keep the timer alive across the body read.
```ts
async function fetchList<T>(path: string, key: string, init: RequestInit) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    ...
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}
```

### WR-02: Rows are cast to `Activity[]` without validation, so a null or malformed row throws or ships broken markup

**File:** `src/lib/work.ts:45`, `src/lib/work.ts:75`, `src/lib/useFreshActivities.ts:24-29`
**Issue:** `fetchList` casts the array with `list as T[]` and never checks the elements. Three consequences:
- **Null or non-object element.** `visibleActivities` evaluates `a.date` and throws a `TypeError` on a `null` element. `useFreshActivities` has no `.catch`, so this becomes an unhandled promise rejection in the browser, despite the "never throws" contract.
- **Missing fields.** A row with a missing `slug`, `title` or `category` passes the filter. It renders a link to `/work/undefined` and an empty title, and it ships in the static HTML because the build gate only checks list length.
- **Build gate.** `loadActivitiesOrThrow` is meant to be the gate, yet a single broken row passes it.

**Fix:** Validate element shape in `fetchActivities` and `fetchCampaigns`, returning `null` if any row is invalid. That fails the build closed and keeps the client's pre-built list.
```ts
const isActivity = (a: unknown): a is Activity =>
  typeof a === "object" && a !== null &&
  ["slug", "title", "date", "category"].every(
    (k) => typeof (a as Record<string, unknown>)[k] === "string",
  );
```
Also add `.catch(() => {})` to the hook chain.

### WR-03: `visibleActivities` treats empty or non-ISO date strings as visible

**File:** `src/lib/work.ts:75`
**Issue:** The filter is `typeof a.date === "string" && a.date <= today`. `""`, `"0000"` and `"2026-07-15T10:00:00Z"` all satisfy `<= today`. `new Date("T12:00:00Z")` is `NaN`, so `dateParts` returns `null` and `DateTile` renders nothing. The row then shows with no date tile and `<time dateTime="">`. Same-day datetime strings compare greater than `today` and silently vanish. `"2026-02-30"` rolls over to 2 March in `anchor()`, so the label and the `dateTime` attribute disagree.
**Fix:** Require `/^\d{4}-\d{2}-\d{2}$/` in the filter, ideally in the same validator as WR-02. Reject rows where `anchor(a.date)` is null.

### WR-04: Keyboard focus ring on carousel cards is likely clipped by the scroll container

**File:** `src/components/ui/ActivityCarousel.module.css:130-161`, `src/components/ui/ActivityCard.module.css:44-48`
**Issue:** The focus indicator is an outline on `.card` (`--focus-ring` plus `--focus-offset`). `.track` has `overflow-x: auto`, which forces `overflow-y` to compute to `auto` as well, and it has no block padding. `.item` also has `padding: 0`. Outlines do not extend scrollable overflow, so the top and bottom of the ring, and the offset gap, are clipped at the track box. That weakens WCAG 2.4.7 and 2.4.11 for exactly the keyboard path that `onFocus` and `scrollIntoView` were added to support. The CSS contract tests do not check for this.
**Fix:** Give the track vertical room and cancel it with negative margin.
```css
.track {
  padding-block: var(--space-2);
  margin: calc(var(--space-8) - var(--space-2)) 0 calc(var(--space-2) * -1);
}
```
Verify in a browser with Tab at a narrow and a wide viewport.

## Info

### IN-01: `fillTemplate` replaces keys sequentially, so a value containing `{otherKey}` is re-substituted

**File:** `src/lib/work.ts:136-139`
**Issue:** The `$&` hazard is handled, but each key is applied to the output of the previous one. With `{a}` and `{b}` and a value for `a` containing the text `{b}`, the injected text is replaced as well. Today only `{name}` and `{current}/{total}` exist (numbers), so it is not reachable. The helper's own comment claims it is safe for campaign names.
**Fix:** Use one pass: `template.replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m))`, guarded with `Object.hasOwn`.

### IN-02: `loadCampaignsOrThrow` fails the `/work` build when there are zero campaigns

**File:** `src/lib/work-build.ts:36-40`
**Issue:** An empty campaign list is a legitimate state, for example all campaigns removed. The campaign line is optional (`campaignName` returns `undefined`), and the home page does not need campaigns at all. Failing the build here couples the whole feed to campaign data existing. This is separate from the intentional outage fail-closed. The client hook also ignores an empty refresh, so a removed campaign cannot be cleared there either. A test pins the current behaviour, so it looks deliberate. Revisit if "no campaigns yet" is a real state.
**Fix:** Accept `[]` in the build loader and keep the null check only. Alternatively document the invariant.

### IN-03: `useFreshActivities` effect omits `limit` from its dependencies and has no catch

**File:** `src/lib/useFreshActivities.ts:22-33`
**Issue:** `react-hooks/exhaustive-deps` will warn about `limit`. The comment explains the intent, but there is no `eslint-disable` line, so `npm run lint` output is noisy. The chain has no `.catch` (see WR-02).
**Fix:** Add `// eslint-disable-next-line react-hooks/exhaustive-deps` with the reason, or add `limit` to the dependency array. It is a primitive, so that is harmless.

### IN-04: The build-smoke cleanup deletes `.next` and `out` unconditionally

**File:** `scripts/work-build-smoke.mjs:69-72`, `scripts/work-build-smoke.mjs:152-158`
**Issue:** Both `fail` and `pass` modes `rmSync` the developer's `.next` and `out`, including a running `next dev` cache or a previous good build, with no warning. The script also never clears them before the build, so stale files could satisfy the `pass` checks if the exit-code check were ever loosened. `Number(process.argv[3])` with a non-numeric port gives `NaN` and an uncaught `ERR_SOCKET_BAD_PORT`.
**Fix:** Remove `.next` and `out` before the build as well, and note the deletion in the usage text. Validate the port with `Number.isInteger`.

### IN-05: Vacuous assertions and ambient-env dependence in tests

**File:** `src/__tests__/work-carousel.test.tsx:185` and `:307`, `src/__tests__/work-build.test.ts:94-100`, `src/__tests__/work-lib.test.ts:173`
**Issue:**
- `expect(container).toBeTruthy()` always passes and asserts nothing.
- The tests that expect `https://api.european-resolve.org/...` depend on `NEXT_PUBLIC_BACKEND_URL` being unset. `vitest.config.ts` does not pin it, and the smoke script's `serve` mode tells developers to export exactly that variable. A shell with it set fails these tests.
- No test covers a `null` row in `visibleActivities` (see WR-02) or a stalled body (see WR-01).

**Fix:** Delete the vacuous assertions. Add `test: { env: { NEXT_PUBLIC_BACKEND_URL: "" } }` to the vitest config, or pass the expected URL through `BACKEND_URL` in the assertions. Add regression tests for WR-01 and WR-02.

---

_Reviewed: 2026-12-14_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
