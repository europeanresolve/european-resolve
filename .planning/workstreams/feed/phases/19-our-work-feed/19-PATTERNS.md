# Phase 19: Our work feed - Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 30 (new and modified)
**Analogs found:** 27 / 30
**Precedence:** CONTEXT wins over UI-SPEC (nav: swap "Events" for "Our work", D-30). All analog paths are git-tracked source. Code for the carousel, hook, loaders, dates and CSS already exists in verbatim form in `19-RESEARCH.md` (Patterns 1 to 10, Code Examples); this file points to the real codebase analog and says what to copy or avoid.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `src/lib/work.ts` | service (shared fetch + date utils) | request-response | `src/lib/volunteer.ts` (`fetchPositions`, `formatDeadline`) | exact |
| `src/lib/work-build.ts` | service (build-only, throws) | request-response | `src/lib/events-server.ts` (`server-only` split; behaviour is the opposite: throw, not `[]`) | role-match |
| `src/lib/carousel.ts` | utility (pure) | transform | none (RESEARCH Pattern 5) | none |
| `src/lib/useFreshActivities.ts` | hook | request-response | `src/components/ui/EventTimeline.tsx` lines 14-39 | role-match |
| `src/components/ui/DateTile.tsx` + css | component (server-safe) | transform | none for markup; css tokens from `EventCard.module.css` | partial |
| `src/components/ui/CategoryBadge.tsx` + css | component | transform | `EventCard.module.css` `.badge` (lines 44-53) | exact |
| `src/components/ui/ActivityCard.tsx` + css | component | transform | `src/components/ui/EventCard.tsx` + css | role-match |
| `src/components/ui/ActivityRow.tsx` + css | component | transform | `src/components/ui/EventCard.tsx` + css | role-match |
| `src/components/ui/ActivityCarousel.tsx` + css | component ('use client') | event-driven (scroll) | `EventTimeline.tsx` (client list + refresh) | partial |
| `src/components/ui/ActivityList.tsx` + css | component ('use client') | request-response | `EventTimeline.tsx` | exact |
| `src/app/work/page.tsx` + `page.module.css` | route (server page) | request-response | `src/app/volunteer/page.tsx` (metadata) + `src/app/events/page.tsx` (shell) | exact |
| `src/app/page.tsx` (+ `page.module.css`) MOD | route | request-response | itself; async pattern from `volunteer/page.tsx` | exact |
| `src/components/layout/Nav.tsx` (+ css) MOD | component | n/a | itself | exact |
| `src/app/sitemap.ts` MOD | config | n/a | itself | exact |
| `src/locales/types.ts`, `en.ts` MOD | config | n/a | `VolunteerLocale` block | exact |
| `src/__tests__/work-lib.test.ts` | test | transform | `src/__tests__/volunteer-api.test.ts` | role-match |
| `src/__tests__/work-build.test.ts` | test | request-response | `src/__tests__/volunteer-api.test.ts`, `profile.test.tsx` (`rejects.toThrow`) | role-match |
| `src/__tests__/work-carousel.test.tsx`, `work-components.test.tsx` | test | event-driven | `src/__tests__/VolunteerClient.test.tsx` | role-match |
| `src/__tests__/work-refresh.test.tsx` | test | request-response | `src/__tests__/VolunteerClient.test.tsx` | exact |
| `src/__tests__/work-copy.test.ts` | test | n/a | `src/__tests__/volunteer-copy.test.ts` | exact |
| `src/__tests__/work-page.test.tsx` | test | request-response | `src/__tests__/volunteer-page.test.tsx` | exact |
| Edit `about.test.tsx`, `copy-sweep.test.tsx`, `components.test.tsx`, `profile.test.tsx` | test (legacy) | n/a | themselves | exact |

## Pattern Assignments

### `src/lib/work.ts` (service, request-response)
**Analog:** `src/lib/volunteer.ts`

Import `BACKEND_URL` from `@/lib/volunteer` (read only, do not refactor it). Copy the local timeout helper and fetcher shape (lines 4, 15-50):
```typescript
const API_TIMEOUT_MS = 10_000;
function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(id));
}
export async function fetchPositions(init: RequestInit = {}): Promise<Position[] | null> {
  try {
    const res = await fetchWithTimeout(`${BACKEND_URL}/positions`, init, API_TIMEOUT_MS);
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (typeof body !== "object" || body === null || !("positions" in body) || !Array.isArray((body as { positions: unknown }).positions)) return null;
    return (body as { positions: Position[] }).positions;
  } catch { return null; }
}
```
Do `fetchActivities` / `fetchCampaigns` the same way (envelope keys `activities` / `campaigns`). Dates: copy the `Intl.DateTimeFormat("en-GB", {day, month:"long", year}).format` idea from `formatDeadline` (lines 52-63), but anchor at noon UTC and use `timeZone: "Europe/Brussels"` (RESEARCH Pattern 3; long month only). No `server-only`, no hooks in this file. `brusselsToday`, `visibleActivities`, `dateParts`, `formatActivityDate`, `campaignNames` per RESEARCH Pattern 3.

### `src/lib/work-build.ts` (service, request-response, fail-closed)
**Analog:** `src/lib/events-server.ts` for the `import "server-only"` split only. Do NOT copy its `fetchRawEvents` degrade-to-`[]` behaviour (RESEARCH anti-pattern). Use the throwing loaders in RESEARCH Pattern 2 verbatim. No memoisation.

### `src/lib/useFreshActivities.ts` (hook)
**Analog:** `EventTimeline.tsx` lines 14-39 (`useState` + `useEffect` + fetch `.then`, empty fresh list keeps build data):
```tsx
useEffect(() => {
  fetchEvents().then((fresh) => { if (fresh.length > 0) setEvents(...); })
    .catch(() => { /* Keep build-time data on failure */ });
}, []);
```
Differences: replace the whole list (no merge by date, no thumbnails), filter via `visibleActivities(fresh, brusselsToday())` inside the effect only, key by `slug`. Code in RESEARCH Pattern 4.

### `ActivityList.tsx` (client, request-response)
**Analog:** `EventTimeline.tsx` (full file, 52 lines): `"use client"`, named export, `import styles from "./X.module.css"`, `{ initialX }` prop, `map` into card components. Use `useFreshActivities(initial)` plus a second effect for `fetchCampaigns` (name map). Render `<ol role="list">` of `<li>` rows. No empty-state message (build guarantees non-empty).

### `ActivityCard.tsx` / `ActivityRow.tsx` / `CategoryBadge.tsx` / `DateTile.tsx`
**Analog:** `src/components/ui/EventCard.tsx` and `EventCard.module.css`. Reuse class conventions (camelCase, tokens). Badge base (lines 44-53 of the css):
```css
.badge { font-size: var(--text-caption); text-transform: uppercase; letter-spacing: 0.05em;
  color: var(--color-amber-100); background: var(--color-amber-10);
  padding: 0.125rem 0.5rem; border-radius: var(--radius-sm); font-weight: var(--font-medium); }
```
Adapt: use `letter-spacing: var(--tracking-caps)`, `font-weight: 600` literal (`--font-semibold` is undefined, RESEARCH Pitfall 10), padding `var(--space-1) var(--space-2)`. Row separators: `border-top: 1px solid var(--color-border-subtle)` and `.card:first-child { border-top: none }` (EventCard css lines 1-9). Not reused: EventCard thumbnail, credit, organisers, link blocks and `new Date(iso + "T00:00:00")` date parse. Stretched link, clamp, focus CSS: RESEARCH Pattern 6. Plain `<a href={`/work/${encodeURIComponent(slug)}`}>`, no `next/link` (Pattern 7, D-10). Tile `aria-hidden="true"`, `<time dateTime>` carries the date.

### `ActivityCarousel.tsx` + `carousel.ts` (client, scroll events)
No codebase analog. Use RESEARCH Pattern 5 (CSS block, `nearestIndex`, `stepTarget`, `onScroll`, `onFocus` + `scrollIntoView`, `aria-disabled` buttons, `role="list"` on `<ol>`, never pass `behavior`). Only the "use client" + hook-in-component skeleton comes from `EventTimeline.tsx`.

### `src/app/work/page.tsx` (route, request-response)
**Analogs:** `src/app/volunteer/page.tsx` (lines 1-41) for metadata via `t()` and an async server page; `src/app/events/page.tsx` for the shell and `page.module.css` (padding-top 7rem, max-width, `.heading` using `--text-h1`).
```tsx
import type { Metadata } from "next";
import { t } from "@/locales";
const BASE_URL = "https://european-resolve.org";
export const metadata: Metadata = {
  title: t("volunteer.meta.title"), description: t("volunteer.meta.description"),
  alternates: { canonical: `${BASE_URL}/volunteer` },
  openGraph: { title: ..., url: `${BASE_URL}/volunteer`, siteName: "European Resolve", type: "website", locale: "en_BE" },
  twitter: { card: "summary", title: ... },
};
export default async function VolunteerPage() { const initialPositions = await fetchPositions(); ... }
```
Swap in `work.meta.*` keys, `await loadActivitiesOrThrow()` and `loadCampaignsOrThrow()`, render `<h1>{t("work.heading")}</h1>` alone (no intro, no `LanguageSwitcher`) and `<ActivityList initial campaignNames />`.

### `src/app/page.tsx` MOD (route)
Currently `export default function Home()` sync (line 12) returning hero section (lines 16-31). Make it `async`, `const activities = (await loadActivitiesOrThrow()).slice(0, 5)`, add `<section>` with `<ActivityCarousel initial={activities} />` after the hero `</section>`; keep `LegacyHashRedirect`, hero, "More about us" and divider untouched (D-30). The new section adds an `h2`, so the `h1 + p` drift-guard query in `about.test.tsx` stays valid.

### `Nav.tsx` MOD
Current lines 12-13:
```tsx
<Link href="/about">About us</Link>
<Link href="/events">Events</Link>
```
Replace line 13 with `<Link href="/work">{t("work.heading")}</Link>` or the literal "Our work" (swap, not add; D-30, RESEARCH Pattern 9). In `Nav.module.css` inside `@media (max-width: 22.5rem)` (line 58, currently `.links { gap: 1rem }` and `.wordmark { font-size: 1rem }`) add `.nav { padding-inline: var(--space-4); }`. `nav-css.test.ts` pins `.links a` nowrap, `.links` gap, wordmark sizes: leave those untouched.

### `sitemap.ts` MOD
Sync array (lines 7-27). Add `{ url: `${BASE_URL}/work`, lastModified: new Date(), priority: 0.9 },`; keep it sync.

### Locales MOD
Pattern: `export interface VolunteerLocale {... "volunteer.success.body": string; }` (types.ts ends line 121), `export interface Locale extends Partial<VolunteerLocale> {` (line 123), and `} satisfies Locale & VolunteerLocale;` (en.ts last line). Add `export interface WorkLocale { "work.heading": string; ... }`, `extends Partial<VolunteerLocale>, Partial<WorkLocale>`, `satisfies Locale & VolunteerLocale & WorkLocale`. Keys in RESEARCH Pattern 8. No em dash; intro line verbatim from D-22.

## Test files

### New tests
- **`work-copy.test.ts`**: copy `volunteer-copy.test.ts` (lines 1-40): filter `Object.entries(en)` by `startsWith("work.")`, assert no `"—"`, assert `tWithLocale(code, key) === en[key]` for fr/nl/de/uk, `/work` once in `sitemap()`. Do not hard-code a key count unless wanted.
- **`work-refresh.test.tsx`, `work-carousel.test.tsx`, `work-components.test.tsx`**: copy header of `VolunteerClient.test.tsx` (lines 1-67): imports from `@testing-library/react` (`render, screen, cleanup, waitFor, fireEvent, within`), the `vi.mock("next/link", ...)` stub (only needed where Nav or Link renders), fixtures as consts, `stubFetchSequence` helper style, `afterEach(cleanup)`. Carousel recipe (stub `Element.prototype.scrollTo`/`scrollIntoView`, define `offsetLeft`) in RESEARCH Code Examples.
- **`work-build.test.ts`**: `vi.mock("server-only", () => ({}))` first, then the loader tests in RESEARCH Code Examples; page-level `await expect(WorkPage()).rejects.toThrow()` mirrors `profile.test.tsx`.
- **`work-lib.test.ts`**: pure tests (`brusselsToday` with fixed `now`, `visibleActivities`, `formatActivityDate`, `dateParts` never "short" month); run once with `TZ=Pacific/Kiritimati`.
- **`work-page.test.tsx`**: `volunteer-page.test.tsx` style for rendering a server page; add `vi.mock("server-only")` and a `fetch` stub.

### Legacy tests to edit
- **`about.test.tsx`**: `render(<Home />)` at lines ~99, 116, 123, 157, 164 become `render(await Home())` in `async` tests; add `vi.mock("server-only", () => ({}))` and a local `stubWork()` that `vi.stubGlobal("fetch", ...)` returning `{ activities: [...] }` (and `{ campaigns }`), unstub in `afterEach`. Header (lines 1-30) already has the `next/link` mock.
- **`copy-sweep.test.tsx`**: line 74 `["Home", async () => <Home />]` becomes `["Home", async () => await Home()]` (renderers are already async); same `server-only` mock and fetch stub at top. Also assert rendered Home has no em dash (sweep already does).
- **`components.test.tsx`** (lines ~96-100): `it("renders Events link"...)` becomes `it("renders Our work link")` with `screen.getByText("Our work")` and `getByRole("link", {name: "Our work"})` `href` `/work`; add `queryByText("Events")` null if desired.
- **`profile.test.tsx`** (lines 103-105): `"has 7 unique URLs"` becomes 8 (`toHaveLength(8)`); optionally assert `/work` present.

## Shared Patterns

### Fail closed at build, degrade in browser
Source: new `work-build.ts` (throw) vs `fetchPositions` (`null` return). Apply to every page that loads data: server pages `await loadXOrThrow()`, client refresh keeps the pre-built list on `null`/empty.

### `t()` English-only keys, no switcher
Source: `src/locales/index.ts` `t(key, params)` with `{name}` placeholders; `src/app/volunteer/page.tsx` uses `t()` in metadata. Apply to all `work.*` strings; "→" is `<span aria-hidden="true">→</span>` outside the key.

### Module and style conventions
Named exports, `import styles from "./X.module.css"`, camelCase classes, tokens only (`--space-*`, `--color-*`, `--text-*`, `--radius-*`), `@/` alias, `import type`, double quotes and semicolons (CLAUDE.md). Literals with a comment citing UI-SPEC for 22rem, 2.75rem, 3px, 3.5rem, 7rem.

### Hydration-safe dates
Never call `new Date()`/`brusselsToday()` during render; long month; noon-UTC anchor.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `src/lib/carousel.ts` | utility | transform | No scroller exists; use RESEARCH Pattern 5 |
| `ActivityCarousel.tsx` (scroll logic) | component | event-driven | No carousel in repo; only the `"use client"` skeleton from `EventTimeline.tsx` |
| `DateTile.tsx` | component | transform | No tile or image-free block exists; follow UI-SPEC "Date tile" |

## Metadata

**Analog search scope:** `src/lib`, `src/components/{ui,layout}`, `src/app`, `src/locales`, `src/__tests__`
**Tracked-source gate:** `git ls-files` confirmed `volunteer.ts` and `EventTimeline.tsx`; all others are in `src/` tracked trees, no `.gsd` mirrors involved.
**Pattern extraction date:** 2026-12-14
