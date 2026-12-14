# Phase 19: Our work feed - Research (refresh 2026-12-14)

**Researched:** 2026-12-14 (replaces the 2026-12-07 version, written for the old card model)
**Domain:** Next 16.3.0 static export (App Router), fail-closed build loaders plus client refresh, calendar-date display, native scroll-snap carousel, Vitest/jsdom testing
**Confidence:** HIGH for site patterns, browser behaviour and test recipes (read from code, probed in this session in real Chromium and WebKit, and in jsdom); MEDIUM for the wire contract (Phase 18 is being replanned and the backend routes are not built or deployed yet)

## Summary

Phase 19 is a recombination of patterns the repo already has: `src/app/events/page.tsx` plus `EventTimeline` (pre-built list, refresh on mount), `src/lib/volunteer.ts` `fetchPositions` (`T[] | null`, envelope check, `BACKEND_URL`), the `events.ts` / `events-server.ts` `server-only` split, and the English-only `t()` keys pattern from the volunteer page. The genuinely new pieces are (1) the policy inversion (build loaders **throw** where today's events code returns `[]`), (2) a dependency-free scroll-snap carousel with a progress indicator, and (3) a date tile built from `Intl` parts. The old research's thumbnail, sharp, tag, partner, link and OPSEC-by-type content is gone (D-25, D-31, D-32).

Real-browser probes this session settled the UI-SPEC's open build questions. With a 352 px card and a full-bleed track, **the last cards cannot reach the start edge unless the track gets end padding** (Chromium and WebKit both: scroll range at 1440 px stops at 560 px, so only card 2 can ever be "current"). The fix is end padding `max(0px, calc(100cqw - card - inset))`, after which four "next" clicks reach "5 / 5". **Keyboard focus on a partially visible card does not scroll it into view** under `scroll-snap-type: x mandatory` (the browser re-snaps back), so a `focusin` handler calling `scrollIntoView({ inline: "start", block: "nearest" })` is required. Reduced motion needs no JS: `scrollBy`/`scrollTo` without `behavior` obey CSS `scroll-behavior`. The **nav cannot take a third link** (the wordmark wraps and the header grows to 84 to 97 px at 320 to 390 px); swap "Events" for "Our work" as D-30 literally says, and shave the nav side padding at 22.5rem.

Also found: `GET /activities` carries the campaign **slug**, not its name (18-04-PLAN), so the `/work` row needs `GET /campaigns` for the name, at build and on refresh. `en-GB` **short** month names differ between engines (WebKit "Sep", Node and Chromium "Sept"), so the tile must use the long month or hydration will mismatch in Safari.

**Primary recommendation:** Build `src/lib/work.ts` (types, `T[] | null` fetchers, pure `visibleActivities` / `brusselsToday` / `formatActivityDate` / `dateParts`), `src/lib/work-build.ts` (`server-only` throwing loaders), `src/lib/carousel.ts` (pure `nearestIndex` / `stepTarget`), one client hook `useFreshActivities`, and test the pure parts first. Track progress with a React `onScroll` handler (not IntersectionObserver), pad the end of the track, add the focus handler, swap the nav link.

<user_constraints>
## User Constraints (from CONTEXT.md)

Copied from `19-CONTEXT.md` (updated 2026-12-14). D-20 to D-32 supersede the 2026-12-07 card, photo, teaser and type decisions.

### Locked Decisions

#### Carried forward
- Build-time fetch fails closed (FEED-05): a failed fetch or an empty activities/campaigns list throws and fails the build. This deliberately differs from `/volunteer` (phase 16 D-11), which degrades. The browser refresh degrades (keeps the pre-built list).
- The backend (phase 18) is the trust boundary and owns the wire types; the site renders them without re-parsing (research SUMMARY, Architecture Approach). Card text fields are plain text, never Markdown.
- Campaign stats never appear on cards (CAMP-02, phase 21).
- UI patterns from phase 16: `t()` keys, `BACKEND_URL` from `NEXT_PUBLIC_*` with default `https://api.european-resolve.org` (phase 16 D-21), `AbortController` timeouts.

#### Retained from the 2026-12-07 discussion
- **D-07:** One flat list on `/work`, newest first, no year headings.
- **D-08:** Show every activity on `/work`: no cap, no "show older", no pagination.
- **D-10:** Cards and rows link to `/work/<slug>` from phase 19 on, even though phase 20 builds those pages; nothing reaches production before phase 22. Slugs newer than the build use a plain `<a>`, not `<Link>`.
- **D-11:** UI text is English and ready for translation: every string goes through `t()` with `work.*` keys in `src/locales/types.ts` and `src/locales/en.ts`, other locales fall back to English, and the page has no `LanguageSwitcher`. Activity text shows as written.
- **D-12:** A failed browser refresh shows no message. The pre-built list stays, because the fail-closed build guarantees there is always one.
- **D-17:** A successful, non-empty refresh replaces the whole list, so unpublished activities disappear on load (takedown). A failed refresh or an empty `200` keeps the pre-built list; an empty response is treated as suspect, in line with fail-closed. This differs from today's `EventTimeline`, which also keeps build-time thumbnails by date; there are no thumbnails to keep any more (D-25).
- **D-18:** Dates show as "5 December 2026" (`Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" })`), so the build and the browser render the same string and hydration doesn't mismatch. Today's `EventCard` builds dates as `new Date(iso + "T00:00:00")` in local time; don't copy that.
- **D-19:** The "today or earlier" filter (FEED-03) runs at build and again on every refresh, using today's date in Europe/Brussels. A future-dated activity then appears on the day it becomes current, before the nightly rebuild. The backend may filter too; the site doesn't rely on it.

#### Superseded (kept for traceability)
- **D-01, D-02, D-03, D-04, D-05, D-06, D-09, D-13, D-14, D-15, D-16** from 2026-12-07 are replaced by D-20 to D-31 below. D-16's refresh behaviour carries over to the carousel as D-22.

#### Card model (design A)
- **D-20:** The carousel card shows exactly four fields and links as a whole to `/work/<slug>`: tile or photo slot, date, category badge, title. No impact line (the carousel is a teaser; results show on the `/work` row and the activity page), no campaign tag, no place, partners, tags or links. Cards are top-aligned.
- **D-21:** Campaign updates (for example the 12 September Run for Ukraine deployment update) are ordinary activities. They count among the five latest like any other, from one query, with no campaign tag on the carousel card. The campaign name shows only on the `/work` row (D-26) and, in phase 20, the activity page.
- **D-24:** Titles clamp to 3 lines on the carousel card and the `/work` row, so the row stays even. The full title stays in the link's accessible name and on the activity page. Dates are never clamped.
- **D-25:** No photos in v1.3. Every card and row shows the date tile (see D-25a). The `legacy_thumbnail`, `legacy_thumbnail_alt`, `legacy_thumbnail_credit` columns, the `LEGACY_THUMBNAIL_CUTOFF` check and the `sharp` resize for them are dropped from phases 18, 19 and 22 and parked for v1.4 with IMG-01 to IMG-04. No `photo_credit` field in v1.3. **Reversibility:** reversible; v1.4 adds a photo column and the build step, and the tile stays as the no-photo fallback.
- **D-25a:** The date tile is Resolve Black with a 40 x 3 px amber rule, the day in Source Serif 4 Bold, and the month and year in amber capitals (Inter Semi Bold 15 px). The carousel tile uses the Figma 96 px day (Tile/Day S). Sizes for the `/work` row and the activity page follow the Figma "Our work" and "Components" pages (Tile/Day M and L). The tile is built from the activity's date in CSS and markup, with no image, and has a text equivalent so a screen reader reads the date once.
- **D-26a:** Category badge: capitals, Inter Semi Bold 12 px, Amber 100 on Amber 20 (design A). Text is the category as written in the fixed list (D-27).

#### Homepage carousel
- **D-22:** The homepage gets an "Our work" section under the existing hero: heading, the intro line "From closed-door advocacy to public campaigns, check out our latest activities:", an "All activities →" link to `/work`, previous/next buttons, the track of the five latest activities (newest first, same data and rules as the feed: D-17, D-19, and keeping the pre-built list when a refresh fails), and a progress indicator (five bars and "1 / 5"). It is built with the page and also refreshes on load. The intro line is the user's copy from the feedback; keep it verbatim.
- **D-22a:** Layout from Figma "Homepage - A", 1440 px frame: the track starts at the 1152 px content column's left edge and runs off the right edge, cards 352 px wide with 24 px gaps, so about three and a half cards show on desktop. Buttons are 44 px circles with a 1 px Black 20 border.
- **D-22b (recommended in the feedback, planner may adjust):** Native horizontal scroll with CSS scroll snap, no library. Previous disabled on the first card and next on the last. Cards marked up as a list, buttons labelled "Previous activity" and "Next activity", reduced motion honoured. Each button click moves one card.
- **D-23:** Mobile: about 1.2 cards visible, swipe to scroll with scroll snap, previous/next arrows hidden, progress bars and counter kept. Cards respect the 16 px side gutter.
- **D-30:** Phase 19 changes only the "Our work" section of the homepage plus the nav link. The "Latest work" section (old D-13 to D-15) is replaced by the carousel. Everything else in design A (dark hero with the chevron mark, mission line restyle, slim nav restyle with a "Home" label or wordmark, the dashed "Next section" placeholder, footer changes, and open questions 5 and 6 of the feedback) moves to a separate homepage-rework phase, added to the roadmap after this discussion. The existing hero, "More about us" and divider stay as they are until then. The nav still swaps "Events" for "Our work" to `/work` here (phase 22 removes the old Events entry).

#### `/work` overview
- **D-26:** `/work` is a vertical list of rows (the design B row on the Figma page "Our work"), newest first. Each row shows: date tile, date, category badge, title (links to `/work/<slug>`), impact line when filled, short summary (2 to 3 lines) when filled, and the campaign name as plain text when the activity belongs to a campaign. No photo credit, our role, address, partners, tags, source link or media links. The page header is the "Our work" heading alone, no intro text (replaces old D-09 and the em-dash intro draft).
- **D-27:** Category is a fixed list of four, drafted in the feedback: Street action, Fundraising, Opinion, Event. The list is "to be confirmed" there; phase 18 owns the exact stored values and the content guide, and rows with an unknown value are skipped with a warning (18 D-03). The site renders the value the backend returns.
- **D-28:** `summary` is a new plain-text sheet column (never Markdown), shown on the row, clamped to 3 lines. It is not shown on the carousel card.
- **D-29:** No category filter chips and no tag pages in v1.3 (old D-03 stays out). Filter chips follow the four categories if they are ever added (deferred).

#### Backend and data consequences (for phase 18 and later)
- **D-31:** `GET /activities` and `GET /activities/:slug` expose only the fields the site shows: title, slug, date, category, impact, summary, campaign, and the body (slug route only). Place, partners, tags, source link, media links and "our role" stay in the sheet for internal tracking and never reach the browser. Phase 18 therefore drops `tags`, `media_links`, `legacy_thumbnail` and its alt and credit columns, `place` and `partners` from the API, adds `summary`, and swaps the type list for the four categories. SRC-09 (source link validation) and the `LEGACY_THUMBNAIL_CUTOFF` env var go away with them.
- **D-32:** The OPSEC gate no longer keys off a `delivery` category (there is none). Every activity needs `opsec_checked` filled before it publishes, as campaigns already do. This amends SRC-06 to "an activity or a campaign is not published until its `opsec_checked` column is filled", and the content guide's OPSEC section applies to every row.

### Claude's Discretion
- Component split and file names (for example `ActivityCarousel`, `ActivityCard`, `ActivityRow`, `DateTile`), and how `src/lib/work.ts` and `work-build.ts` divide shared versus build-only code.
- Layout, spacing and styles within the existing tokens and CSS Modules, following Figma for the carousel and the row.
- Fetch timeout values, and whether build loaders are memoised per worker.
- How the build fails (throw with a clear message), on top of Next's own failure when the slug list is empty.
- How the progress indicator tracks the scroll position (scroll listener or IntersectionObserver).
- Test structure under TDD: unit tests for the filter, replace and date logic, and component tests for tile, card, row and carousel rendering.

### Deferred Ideas (OUT OF SCOPE)
- Category filter chips and tag pages and tag filtering. Not in v1.3 (D-29).
- Year grouping or "show older" on `/work`, if the list grows long.
- A LanguageSwitcher and translated UI strings for `/work`.
- Photos on cards and rows, photo credit, the organiser's announcement image with permission (feedback open question 7): v1.4 with IMG-01 to IMG-04.
- Impact line on the carousel card, if the homepage should show results later.
- Homepage rework: dark hero and mark, nav restyle, "Next section" content, footer (new phase, D-30).

Not in this phase: `/work/<slug>` pages, RSS (phase 20); campaign pages and campaign links on cards (phase 21); `/events` redirect and removal of the events code (phase 22); all photos (v1.4); the homepage rework (phase 23).
</user_constraints>

<phase_requirements>
## Phase Requirements

REQUIREMENTS.md still words FEED-01 and FEED-06 for the old model (it already amended SRC-06 and dropped SRC-09 `[VERIFIED: REQUIREMENTS.md:18, 25-30, 90]`). The "Implement as" column is the proposed rewording (needs owner confirmation, see Open Question 6).

| ID | REQUIREMENTS.md text today | Implement as | Research support |
|----|----------------------------|--------------|------------------|
| FEED-01 | `/work`: newest first, each card showing date, title, impact line (when present), type, place and campaign | `/work` lists activities newest first; each row shows date tile, date, category, title, impact and summary when filled, campaign name when part of a campaign (D-26) | `visibleActivities` (stable desc sort), `ActivityRow`, campaign slug to name map from `GET /campaigns` |
| FEED-02 | Activities published after the last build appear on `/work` when the page loads | unchanged; also applies to the carousel | `useFreshActivities` (replace rule D-17), `cache: "no-store"` |
| FEED-03 | Only activities dated today or earlier are listed | unchanged | `brusselsToday` + string compare at build and inside the refresh effect only |
| FEED-04 | Nav shows "Our work" linking to `/work`; `/work` in the sitemap | unchanged | Nav swap + sitemap static entry (sitemap test count 7 to 8) |
| FEED-05 | Build fails (previous deployment stays live) when activities or campaigns cannot be fetched or are empty; failed browser refresh keeps the pre-built list | unchanged | `work-build.ts` throwing loaders; build probe re-run this session (exit 1) |
| FEED-06 | Homepage shows the three newest activities with a link to `/work` | Homepage shows the five latest activities in a carousel, with an "All activities" link to `/work` (D-22) | `ActivityCarousel`, `src/lib/carousel.ts`, scroll tracking, end padding, focus handling |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Static export (`output: "export"`): pre-rendered HTML, no server runtime, no redirects from code. Every push to `main` deploys; this work stays on the feature branch until the end of phase 22.
- CSS Modules + tokens only (no Tailwind, no CSS-in-JS); camelCase class names; one co-located module per component; named exports (default only for pages); no barrel files; `@/` alias; `import type` for types.
- TypeScript strict, Prettier defaults, double quotes, semicolons.
- **No em dash in user-facing copy** (locale strings, UI text). Applies to every `work.*` string.
- Accessibility: keyboard-focusable controls, amber focus ring (2px solid, 2px offset), `alt` on images, `prefers-reduced-motion` respected.
- GDPR: data minimisation. With no photos and no external links in the browser (D-31), the site makes no third-party requests from this feature.
- "API failures return empty arrays, never throw" is deliberately **reversed for build loaders** (FEED-05). It still applies to the browser refresh.
- Work through GSD commands (planning artifacts stay in sync).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Row validation, publish flag, OPSEC, category list, sort | API / Backend (phase 18) | none | Backend is the trust boundary; the site does not re-parse |
| Fail-closed decision (refuse to deploy an empty feed) | Frontend build (server components in `next build`) | none | Only the build can keep the previous deployment live |
| "Today or earlier" filter | Frontend build | Browser (refresh effect) | D-19: both sides, Brussels date |
| Replace-on-refresh and takedown | Browser / Client | none | D-17, silent degrade (D-12) |
| Date text and tile parts | Shared pure function (build and browser) | none | Identical output on both sides avoids hydration mismatch |
| Campaign slug to name join | Frontend build (map from `GET /campaigns`) | Browser (refreshed map) | Activities carry only the campaign slug |
| Carousel position, buttons, progress | Browser / Client | CSS (scroll-snap, geometry) | Native scroll owns position; JS only reads it and issues `scrollTo` |
| Reduced motion | CSS (`scroll-behavior`) | none | JS `scrollTo` without `behavior` obeys it (probed) |
| Sitemap entry | Frontend build (`sitemap.ts`) | none | Static route |

## Standard Stack

### Core (all installed; nothing added)
| Library | Version (installed) | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.3.0 | App Router static export | `[VERIFIED: node_modules/next/package.json version]` |
| react / react-dom | 19.2.6 | Server page plus client components | `[VERIFIED: node -p, this session]` |
| server-only | 0.0.1 | Guard `work-build.ts` from client bundles | Already used by `events-server.ts` `[VERIFIED: src/lib/events-server.ts:1]` |
| Intl.DateTimeFormat (platform) | Node 26.0.0, Chromium 1208, WebKit 2248 | Date display, tile parts, Brussels "today" | No date library needed (probed) |

### Supporting (dev, installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | 4.1.5 | Test runner (jsdom) | All tests `[VERIFIED: node_modules]` |
| jsdom | 29.1.1 | DOM environment | Component tests |
| @testing-library/react | 16.3.2 | `render`, `fireEvent`, `renderHook`, `waitFor` | Component and hook tests |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native scroll-snap | Embla / Swiper | Adds a dependency for five cards; D-22b says no library |
| `onScroll` + nearest-snap math | IntersectionObserver | jsdom has no IO (needs a hand-made mock that tests the mock, not the browser); IO reports visibility, not "card at the start edge", so thresholds and root margins are needed. Rejected |
| `Intl` | date-fns-tz / Temporal | Dependency for two one-liners |
| One refresh hook | SWR | Dependency; one `useEffect` is enough |

**Installation:** none. The worktree had no `node_modules`; `npm ci` was run this session (ignored by git). Baseline after install: `npm test` = 20 files, 381 tests pass; `npm run lint` clean; `npm run typecheck` clean (after deleting the stale `.next/` left by a probe build) `[VERIFIED: run this session]`.

## Package Legitimacy Audit

No external package is installed by this phase.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none new) | n/a | n/a | n/a | n/a | n/a | n/a |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

Research-only tooling (not a recommendation, not added to the repo): `playwright-core@1.58` was installed in the session scratchpad, outside the repo, to probe cached Chromium 1208 and WebKit 2248. Firefox 1509 failed to launch in this sandbox, so Firefox behaviour is unprobed. Do not add Playwright to `package.json` for this phase.

## Wire Contract (Phase 18 to Phase 19)

Phase 18 is being replanned; backend routes are not built (`backend/src` has no `activities.ts`) and not deployed: `GET https://api.european-resolve.org/activities` and `/campaigns` returned `404`, `/positions` returned `200` `[VERIFIED: curl, this session]`. The shapes below come from the current 18 plans, so they are **plan statements, not shipped code**. Re-check before executing.

`[CITED: 18-04-PLAN.md:23]` "GET /activities answers 200 { activities: [{ slug, title, date, category, impact, summary, campaign }] } with exactly those seven keys per item (D-24), sorted by date, newest first, rows with the same date in sheet order"

`[CITED: 18-04-PLAN.md:24]` "date is YYYY-MM-DD; category is the canonical spelling; impact, summary and campaign are null when their cell is empty"

`[CITED: 18-03-PLAN.md:28]` "GET /campaigns answers 200 { campaigns: [{ slug, name, status, beneficiary, asOf, stats: [{ value, unit, label }] }] } in sheet order"

`[CITED: 18-04-PLAN.md:162]` the fixture row has `Campaign: "run-for-ukraine-2026"` and the response item has `campaign: "run-for-ukraine-2026"`: **the activity's `campaign` is the campaign slug, not its name.**

`[CITED: 18-04-PLAN.md:27]` category canonical spellings: "Street action, Fundraising, Opinion and Event".

Failures are `503 { error: activities_unavailable }` / `campaigns_unavailable` with `Cache-Control: no-store`; `200` carries `public, max-age=60` `[CITED: 18-04-PLAN.md:31]`. The site does not depend on error codes: any non-2xx, network error, timeout or bad envelope is `null`.

Site types (read only what is shown; extra campaign keys are ignored; `category` is `string`, not a union, because D-27 says the site renders what the backend returns and phase 18 may still change the list):

```ts
export type Activity = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: string;
  impact: string | null;
  summary: string | null;
  campaign: string | null; // campaign slug
};
export type Campaign = { slug: string; name: string };
```

Consequences: `/work` needs `GET /campaigns` for the row's campaign name (build: `loadCampaignsOrThrow`; refresh: fetch both). The carousel needs no campaign data (D-20). An activity whose campaign slug is missing from the name map renders **no** campaign line (never print the slug).

## Architecture Patterns

### System Architecture Diagram

```
BUILD (next build, Cloudflare Pages)
GET /activities --> work.ts fetchActivities (T[] | null) --+
GET /campaigns  --> work.ts fetchCampaigns  (T[] | null) --+--> work-build.ts loaders
                                                                  null / nothing visible / (campaigns empty)?
                                                                       |yes --> throw --> build exits 1 (previous deploy stays live)
                                                                       |no
   visibleActivities(list, brusselsToday())  (filter date <= today, stable sort desc)
        |                                         |
        v                                         v
  /work page.tsx (server)                  / page.tsx (server, async)
  <ActivityList initial campaignNames/>     <ActivityCarousel initial={first 5}/>
        |                                         |
        +------------- out/work.html, out/index.html (static HTML) -------------+

BROWSER (after hydration)
useFreshActivities(initial, limit):
  useEffect --> fetchActivities({ cache: "no-store" })
                 |null (failed/timeout/bad envelope) --> keep initial (D-12)
                 |list --> visibleActivities(list, brusselsToday()) [.slice(0, limit)]
                             |[] --> keep initial (suspect, D-17)
                             |non-empty --> replace whole list (takedown), cards keyed by slug
  /work only: also fetchCampaigns(); fresh name map if it loads, else the build map

Carousel (client):
  <ol track overflow-x:auto, scroll-snap-type:x mandatory>  --onScroll--> nearestIndex(scrollLeft, snaps) --> state --> bars, "n / N", aria-disabled
  prev/next click --> track.scrollTo({ left: snaps[index +/- 1] })  (CSS scroll-behavior decides smooth vs instant)
  focusin on a card link --> li.scrollIntoView({ inline: "start", block: "nearest" })
```

### Recommended Project Structure
```
src/
├── lib/
│   ├── work.ts            # types, fetchActivities/fetchCampaigns (T[] | null), brusselsToday,
│   │                      # visibleActivities, formatActivityDate, dateParts, campaignNames. No server-only, no hooks.
│   ├── work-build.ts      # import "server-only"; loadActivitiesOrThrow, loadCampaignsOrThrow
│   ├── carousel.ts        # pure: nearestIndex, stepTarget (no DOM)
│   └── useFreshActivities.ts  # client-only hook (imported by 'use client' components only)
├── app/
│   ├── work/page.tsx + page.module.css   # NEW server page
│   ├── page.tsx + page.module.css        # MOD: async Home, carousel section under the hero
│   └── sitemap.ts                        # MOD: static /work entry
├── components/
│   ├── layout/Nav.tsx (+ Nav.module.css) # MOD: "Events" link becomes "Our work"; padding at 22.5rem
│   └── ui/
│       ├── DateTile.tsx, CategoryBadge.tsx (+ modules)  # no hooks, server-safe
│       ├── ActivityCard.tsx, ActivityRow.tsx (+ modules) # no hooks
│       ├── ActivityCarousel.tsx (+ module)  # 'use client': header row, track, buttons, progress
│       └── ActivityList.tsx (+ module)      # 'use client': <ol> of rows + refresh
├── locales/types.ts, en.ts   # MOD: WorkLocale + work.* keys
└── __tests__/work-*.test.ts(x)   # prefix "work" so `vitest run src/__tests__/work` runs them all
```
Component names are the planner's choice (CONTEXT Discretion). Not needed any more: thumbnails, `sharp`, `.gitignore` additions, `safeHttpHost`.

### Pattern 1: Shared fetchers return `T[] | null` (copy `fetchPositions`)
`fetchPositions` `[VERIFIED: src/lib/volunteer.ts:1-50]`: `export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.european-resolve.org";`, `const API_TIMEOUT_MS = 10_000;`, a local `fetchWithTimeout(url, init, timeoutMs)` using `AbortController`, `if (!res.ok) return null;`, an envelope check, `catch { return null; }`. Import `BACKEND_URL` from `@/lib/volunteer` (read only), keep a local `fetchWithTimeout` copy in `work.ts`, and do not refactor `volunteer.ts` (v1.2 branch may still touch it).

```ts
// src/lib/work.ts
export async function fetchActivities(init: RequestInit = {}): Promise<Activity[] | null> {
  try {
    const res = await fetchWithTimeout(`${BACKEND_URL}/activities`, init, API_TIMEOUT_MS);
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (typeof body !== "object" || body === null || !Array.isArray((body as { activities?: unknown }).activities)) return null;
    return (body as { activities: Activity[] }).activities;
  } catch {
    return null;
  }
}
// fetchCampaigns is the same with "/campaigns" and the "campaigns" key.
```

### Pattern 2: Build loaders throw (`work-build.ts`)
```ts
// src/lib/work-build.ts
import "server-only";
import { fetchActivities, fetchCampaigns, visibleActivities, brusselsToday, type Activity, type Campaign } from "./work";

export async function loadActivitiesOrThrow(): Promise<Activity[]> {
  const list = await fetchActivities();
  if (list === null) throw new Error("work: GET /activities failed (unreachable, non-2xx or malformed). Refusing to build.");
  const visible = visibleActivities(list, brusselsToday());
  if (visible.length === 0) throw new Error(`work: GET /activities returned ${list.length} rows, none dated today or earlier. Refusing to deploy an empty feed.`);
  return visible;
}
export async function loadCampaignsOrThrow(): Promise<Campaign[]> {
  const list = await fetchCampaigns();
  if (list === null) throw new Error("work: GET /campaigns failed (unreachable, non-2xx or malformed). Refusing to build.");
  if (list.length === 0) throw new Error("work: GET /campaigns returned no campaigns. Refusing to build.");
  return list;
}
```
Do not memoise in phase 19: two pages call the loaders (about three requests per build), and a module-level `cached ??= promise` also caches a rejection for the life of `next dev`. Phase 20 (many slug pages) can add a memo that clears on rejection.

Build-failure probe, re-run this session on Next 16.3.0 with a throwing async page (temporary file, removed afterwards) `[VERIFIED: next build, this session]`:
```
Error occurred prerendering page "/zzprobe". Read more: https://nextjs.org/docs/messages/prerender-error
Error: work: GET /activities failed. Refusing to build.
Export encountered an error on /zzprobe/page: /zzprobe, exiting the build.
EXIT=1
```
Fetch in a prerendered route runs once during `next build` (`auto no cache`); do not set `force-cache` `[CITED: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/fetch.md:52-58]`.

Home is the page that matters most: when `loadActivitiesOrThrow()` throws inside `Home`, the build fails for the whole site, including unrelated org pages. This is the accepted cost of FEED-05 (STATE.md Blockers: backend outage blocks deploys).

### Pattern 3: Dates and the tile (D-18, D-19, D-25a)
```ts
// src/lib/work.ts
const DISPLAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" });
const ISO_PARTS = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" });

// Noon UTC is the same calendar day in every zone within +-12 h, so Brussels formatting never shifts it.
const anchor = (date: string) => new Date(`${date}T12:00:00Z`);

export function formatActivityDate(date: string): string {
  const d = anchor(date);
  return Number.isNaN(d.getTime()) ? date : DISPLAY.format(d); // Intl throws RangeError on Invalid Date
}
// For the tile: { day: "28", month: "September", year: "2026" }, from DISPLAY.formatToParts
export function dateParts(date: string): { day: string; month: string; year: string } | null { /* formatToParts, pick types */ }
export function brusselsToday(now: Date = new Date()): string {
  const p = Object.fromEntries(ISO_PARTS.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function visibleActivities(list: Activity[], today: string): Activity[] {
  return list.filter((a) => a.date <= today).sort((a, b) => b.date.localeCompare(a.date)); // stable: backend tie order kept
}
```
Probe `[VERIFIED: node 26 under TZ=UTC, America/Los_Angeles, Pacific/Kiritimati, Europe/Brussels, this session]`: `formatActivityDate("2026-12-05")` = `5 December 2026` in all four; `brusselsToday(2026-12-06T23:30:00Z)` = `2026-12-07`; `brusselsToday(2026-06-30T22:30:00Z)` = `2026-07-01`; `brusselsToday(2026-12-31T23:30:00Z)` = `2027-01-01`. The old EventCard local-midnight parse shifts a day east of Brussels (old probe, `Pacific/Kiritimati` printed "4 December").

jsdom check `[VERIFIED: vitest probe, this session]`: `formatToParts` for `2026-09-28` gives `["day:28","literal: ","month:September","literal: ","year:2026"]`. Day has no leading zero (so "8", "28" as the UI-SPEC wants).

**Hydration hazard found:** `en-GB` **short** month names differ across engines `[VERIFIED: Playwright, this session]`:

| Engine | `month: "short"` (Sep) | `month: "long"` (all months) | Full date for 2026-09-28 |
|--------|------------------------|------------------------------|--------------------------|
| Node 26 (build) | Sept | identical | 28 September 2026 |
| Chromium 1208 | Sept | identical | 28 September 2026 |
| WebKit 2248 | **Sep** | identical | 28 September 2026 |

So the tile (UI-SPEC `FIGMA-OPEN`: "long versus short month") must use the **long** month, or hydration will mismatch in Safari. Add a unit test that fails if `dateParts` ever uses `month: "short"`. Never call `brusselsToday()` or `new Date()` during render; the build list is already filtered and the browser filters only inside the refresh effect.

### Pattern 4: One refresh hook (D-17, D-19)
```ts
// src/lib/useFreshActivities.ts   (imported only by 'use client' components)
import { useEffect, useState } from "react";
import { fetchActivities, visibleActivities, brusselsToday, type Activity } from "./work";

export function useFreshActivities(initial: Activity[], limit?: number): Activity[] {
  const [list, setList] = useState(initial); // render the build list as-is: identical to the server HTML
  useEffect(() => {
    let live = true;
    fetchActivities({ cache: "no-store" }).then((fresh) => {
      if (!live || fresh === null) return;                       // failed refresh: keep (D-12)
      const visible = visibleActivities(fresh, brusselsToday());
      const next = limit ? visible.slice(0, limit) : visible;
      if (next.length > 0) setList(next);                        // empty is suspect: keep (D-17)
    });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- initial/limit are build-time constants
  return list;
}
```
Keep the hook out of `work.ts` (a hook import in the server graph breaks the build `[ASSUMED]`; it lives in its own client-only module anyway). Cards are keyed by `slug`. When the refreshed list is shorter than the scroll index, clamp at render: `Math.min(index, list.length - 1)`. `EventTimeline` keeps thumbnails by date and keys by `date + name` `[VERIFIED: src/components/ui/EventTimeline.tsx:18-48]`; neither is reused.

`/work` additionally fetches campaigns in its own effect and uses the fresh slug-to-name map when it loads, the build map otherwise. The carousel does not fetch campaigns.

### Pattern 5: Carousel math and component (the part the old research did not have)
**Scroll geometry (probed in Chromium 1208 and WebKit 2248, identical results).** 1440 px viewport, card 22rem (352 px), gap 24 px, start inset 144 px:

| End padding | Scroll range | Result of five `scrollBy(one card)` steps | Verdict |
|-------------|--------------|------------------------------------------|---------|
| none (`padding-inline-end: 0`) | 560 px | 376, 560, 560, 560, 560 | Cards 3 to 5 can never be at the start edge; counter would jump from 2 / 5 to 5 / 5. Reject |
| symmetric (`= inset`) | 704 px | 376, 704, 704 ... | Same problem. Reject |
| `max(0px, calc(100cqw - card - inset))` | 1504 px | 376, 752, 1128, 1504, 1504 | Every card reaches the start edge; 4 clicks reach "5 / 5". **Use this** (UI-SPEC Open item 3 default) |

At 375 px the same ordering holds (card 300 px = `min(22rem, 80cqw)`, steps 324, 648, 972, 1296 with the padded variant). Cost: with the padded variant the last card leaves empty Paper to its right; at about 2560 px and wider all five cards are visible yet the arrows still scroll. Accept and note.

Verified CSS (all probed in a real page; the Next 16.3.0 production build also kept `container-type`, `cqw`, `max()`, nesting, `:has()`, `-webkit-line-clamp`, `-webkit-box-orient`, `scroll-snap-*` `[VERIFIED: next build output CSS, this session]`):
```css
.section { container-type: inline-size; }            /* cqw below resolves against the section width */
.track {
  --inset: max(var(--space-4), calc((100cqw - var(--max-width-content)) / 2));
  --card: min(22rem, 80cqw);                          /* 22rem exception per UI-SPEC; 80cqw gives 1.2 cards at 375 px */
  display: flex;
  gap: var(--space-6);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-inline-start: var(--inset);
  scroll-padding-inline-start: var(--inset);          /* card 0 snaps at scrollLeft 0 */
  padding-inline-end: max(0px, calc(100cqw - var(--card) - var(--inset)));
  &::-webkit-scrollbar { display: none; }
  @media (prefers-reduced-motion: no-preference) { scroll-behavior: smooth; }
}
.item { flex: 0 0 var(--card); scroll-snap-align: start; }
```
**Do not use a percentage `flex-basis` for the mobile card width**: a percentage resolves against the flex container's content box, which already excludes the paddings, so it would shrink the card. `cqw` avoids that (and avoids `100vw` scrollbar drift). `[ASSUMED]` Firefox supports `cqw` and `container-type` (Firefox 110+); Firefox could not be launched here.

**Pure functions (TDD candidates, no DOM):**
```ts
// src/lib/carousel.ts
/** Index of the snap position closest to scrollLeft. snaps[i] = li[i].offsetLeft - li[0].offsetLeft. */
export function nearestIndex(scrollLeft: number, snaps: number[]): number {
  let best = 0;
  snaps.forEach((s, i) => { if (Math.abs(s - scrollLeft) < Math.abs(snaps[best] - scrollLeft)) best = i; });
  return best;
}
/** scrollLeft to scroll to for one step; clamps at both ends. */
export function stepTarget(index: number, dir: 1 | -1, snaps: number[]): number {
  return snaps[Math.max(0, Math.min(snaps.length - 1, index + dir))];
}
```
`snaps` from `li.offsetLeft - firstLi.offsetLeft` needs no computed style (card 0 sits at the inset, which equals `scroll-padding-inline-start`) and matched the observed snap stops (0, 376, 752, 1128, 1504). Give the `<ol>` `position: relative` so `offsetLeft` is relative to the track.

**Component behaviour.** `onScroll` on the `<ol>` computes `nearestIndex(e.currentTarget.scrollLeft, snaps)` and sets state (React bails out when unchanged; five reads per event, no rAF needed). Buttons: `<button type="button" aria-disabled={...} aria-controls={trackId}>` with the click ignored when disabled (UI-SPEC: `aria-disabled`, not `disabled`); click calls `track.scrollTo({ left: stepTarget(index, dir, snaps) })` **without `behavior`**. Bars and counter are `aria-hidden="true"`. For N = 1 render no buttons, bars or counter.

**Reduced motion without JS `matchMedia`.** `scrollBy`/`scrollTo` with no `behavior` use the CSS `scroll-behavior` `[VERIFIED: Playwright, this session]`:

| Browser | `reducedMotion` | Position right after `scrollBy({ left: 324 })` | +60 ms | Settled |
|---------|-----------------|-----------------------------------------------|--------|---------|
| Chromium | no-preference | 16 | 110 | 340 |
| Chromium | reduce | 340 | 340 | 340 |
| WebKit | no-preference | 16 | 173 | 340 |
| WebKit | reduce | 340 | 340 | 340 |

So keep `scroll-behavior: smooth` inside `@media (prefers-reduced-motion: no-preference)` and never pass `behavior`. This also avoids `window.matchMedia`, which jsdom does not define.

**Keyboard focus (UI-SPEC says focus scrolls the card into view; the browser alone does not).** Probed `focus()` on each card link at 1440 px with `mandatory` snap `[VERIFIED: Playwright, Chromium and WebKit]`: card 4 (168 px visible) stayed at `scrollLeft` 0 and card 2 at 375 px stayed at 0 (the browser scrolls, then re-snaps back), so a focus ring lands on a clipped card. Adding `scroll-padding-inline-end` did not change this. The fix probed and working in both engines: a `focusin` handler on the track calling `li.scrollIntoView({ inline: "start", block: "nearest" })`, after which focusing cards 2 to 5 gives `scrollLeft` 376, 752, 1128, 1504 (1440 px) and 324, 648, 972, 1296 (375 px), and Tab traversal in Chromium follows the same stops. In React: `onFocus` on the `<ol>` (React maps it to `focusin`, so it bubbles), `e.target.closest("li")?.scrollIntoView(...)`. The scroll event then updates the counter.

### Pattern 6: Stretched link and 3-line clamp (D-20, D-24)
Put the clamp on the heading, the link inside it, and the stretched `::after` on the link `[VERIFIED: Chromium and WebKit, this session]`: h3 height 83 px (Chromium) and 81 px (WebKit) for a 149-character title at 22 px / 1.25 (three lines), the full title text stays in the `<a>` (accessible name), and clicks on the tile and on the meta row both followed the link.
```css
.card { position: relative; }
.title { margin: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }
.title a::after { content: ""; position: absolute; inset: 0; }   /* containing block is .card, so the heading's overflow does not clip it */
.card:has(a:focus-visible) { outline: var(--focus-ring); outline-offset: var(--focus-offset); border-radius: var(--radius-md); }
.title a:focus-visible { outline: none; }
```
Do not put `overflow: hidden` on the `<a>` itself or on `.card`.

### Pattern 7: Link element (D-10 versus UI-SPEC)
D-10 mandates a plain `<a>` for slugs newer than the build; the UI-SPEC adds "`next/link` when the slug existed at build". In phase 19 no `/work/<slug>` page exists yet (phase 20), and production-mode `<Link>` prefetches every card in view `[CITED: node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md:298 "Prefetching is only enabled in production"]`. **Recommendation: plain `<a href={`/work/${encodeURIComponent(a.slug)}`}>` everywhere in phase 19**; a built slug can move to `<Link>` in phase 20 when its page exists. This deviates from the UI-SPEC wording only in that the `Link` branch is deferred (Open Question 3). Plain `<a>` also needs no `next/link` mock in tests.

### Pattern 8: English-only `t()` keys (copy `VolunteerLocale`)
`export interface Locale extends Partial<VolunteerLocale> {` `[VERIFIED: src/locales/types.ts:75]`; `en.ts` ends `} satisfies Locale & VolunteerLocale;`; `nl.ts` ends `} satisfies Locale;` `[VERIFIED: grep this session]`. Add `export interface WorkLocale { ... }`, change to `extends Partial<VolunteerLocale>, Partial<WorkLocale>`, and `en` to `satisfies Locale & VolunteerLocale & WorkLocale`. `t(key, params)` replaces `{name}` placeholders and falls back to `en`, then to the key `[VERIFIED: src/locales/index.ts:60-100]`. Server pages call `t()` in `metadata` (volunteer page does, with `alternates.canonical`, `openGraph`, `twitter` `[VERIFIED: src/app/volunteer/page.tsx:9-27]`); mirror that for `/work`.

Keys (from the UI-SPEC Copywriting Contract, no em dash): `work.heading` "Our work", `work.intro` "From closed-door advocacy to public campaigns, check out our latest activities:" (verbatim), `work.allActivities` "All activities", `work.previous` "Previous activity", `work.next` "Next activity", `work.progress` "{current} / {total}", `work.campaign` "Campaign: {name}", plus `work.meta.title` "Our work | European Resolve" and `work.listIntro` "Roundtables, street actions, op-eds and campaigns for a safe, democratic Europe. Every activity, newest first, with what it achieved." The "→" is `<span aria-hidden="true">→</span>` outside the key. Nav label: reuse `work.heading` or add `work.nav`; Nav's other labels are literals today `[VERIFIED: src/components/layout/Nav.tsx:12-13]`, so a literal is also acceptable (D-11 says `t()`).

### Pattern 9: Nav and sitemap
`Nav.tsx` today: `<Link href="/about">About us</Link>` and `<Link href="/events">Events</Link>` `[VERIFIED: src/components/layout/Nav.tsx:12-13]`. **Measured on a real build, Chromium, this session** (header height; the header must stay at most 65 px, comment in `Nav.module.css`):

| Viewport | As is (2 links) | Add "Our work", keep "Events" | Swap "Events" for "Our work" | Swap plus nav side padding 1rem |
|----------|-----------------|-------------------------------|------------------------------|--------------------------------|
| 320 | 59 | 84 (wordmark wraps) | 84 (wordmark 134 px of 138, wraps) | **59** |
| 360 | 59 | 84 | 59 | 59 |
| 375 | 65 | 97 | 65 | not needed |
| 390 | 65 | 97 | 65 | not needed |
| 414 | 65 | 97 (65 with link gap 12 px) | 65 | not needed |

So the UI-SPEC default (add a third link, trim padding and gap) does not work: three links break the header from 320 to 390 px. **Recommend the swap D-30 states** (`"Our work"` to `/work` replaces `"Events"`), plus `padding-inline: var(--space-4)` on `.nav` inside the existing `@media (max-width: 22.5rem)` block. `/events` stays reachable by URL and from the event hub breadcrumbs (`register/page.tsx` links `/events`); phase 22 owns the cutover. `nav-css.test.ts` pins `.links a` `white-space: nowrap`, media `.links` `gap: 1rem`, media `.wordmark` `font-size: 1rem;`, base `.links` `gap: 2rem`, base `.wordmark` `font-size: 1.25rem` `[VERIFIED: src/__tests__/nav-css.test.ts:23-50]`: the swap plus padding change keeps all of them green. `components.test.tsx` "renders Events link" (about lines 96-100) must become an "Our work" test. Open Question 2 records the choice.

`sitemap.ts` returns a sync array `[VERIFIED: src/app/sitemap.ts:7-27]`; add `{ url: `${BASE_URL}/work`, lastModified: new Date(), priority: 0.9 }` and keep it sync (`profile.test.tsx` and `volunteer-copy.test.ts` call `sitemap().map(...)` synchronously). `profile.test.tsx` "has 7 unique URLs" (`expect(urls).toHaveLength(7)`, about lines 103-105) becomes 8.

### Pattern 10: Home becomes async
`Home` is a sync function today `[VERIFIED: src/app/page.tsx:12]`. It must `await loadActivitiesOrThrow()`. Existing tests render it synchronously: `about.test.tsx` lines 99, 116, 123, 157, 164 and `copy-sweep.test.tsx` line 74 (`["Home", async () => <Home />]`) `[VERIFIED: grep this session]`. Change them to `render(await Home())`, add `vi.mock("server-only", () => ({}))`, and stub `fetch` (the mounted carousel runs its refresh effect, so an un-stubbed `fetch` would hit the real API). A small local `stubWork()` helper per test file is enough (no shared fixtures module exists). The hero test `home.querySelector("h1 + p")` is unaffected because the section adds an `h2`.

### Anti-Patterns to Avoid
- **`return []` in a build loader** (copying `fetchRawEvents`): deploys an empty feed.
- **Filtering or formatting with "now" during render**: hydration mismatch.
- **`month: "short"`** anywhere in the tile or date text (WebKit differs).
- **`new Date(iso + "T00:00:00")`** (EventCard): local parse, off by a day east of Brussels.
- **Percentage `flex-basis` for the card inside a padded scroller**; use `cqw`.
- **Calling `window.matchMedia` or passing `behavior: "smooth"` from JS**: CSS already decides; jsdom has no `matchMedia`.
- **IntersectionObserver for the progress indicator**: see Alternatives.
- **Printing `campaign` (a slug) as a name** when the map has no entry.
- **Merging refreshed and build items** (EventTimeline's merge by date): D-17 says replace.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Carousel physics, swipe, snapping | A JS drag/inertia implementation or a carousel library | Native `overflow-x: auto` + `scroll-snap-type` | Touch, trackpad and keyboard come free; D-22b |
| Time-zone "today" | Offset arithmetic, DST tables | `Intl.DateTimeFormat(..., { timeZone: "Europe/Brussels" }).formatToParts` | DST and year boundaries handled by ICU (probed) |
| Date tile text | A month-name array | `formatToParts` with `month: "long"` | Same output build and browser (probed) |
| Smooth vs instant scrolling | `matchMedia` branching | CSS `scroll-behavior` inside `prefers-reduced-motion: no-preference` | `scrollTo` obeys it (probed) |
| Fetch timeout | `Promise.race` | `AbortController` (`fetchWithTimeout`, copied from `volunteer.ts`) | Cancels the request; repo convention |
| Build failure signal | `process.exit`, custom exit codes | `throw new Error(...)` in the loader | Next fails the build with exit 1 and prints the message (probed) |
| Whole-card link | JS click handler on the card | Stretched link (`::after` on the title link) | One focus stop, native semantics (probed) |

**Key insight:** every hard part exists in the browser or the repo; the phase is policy (throw vs keep), the end-of-track and focus corrections, and wiring.

## Common Pitfalls

### Pitfall 1: Last cards unreachable (UI-SPEC Open item 3)
**What goes wrong:** Without end padding, at 1440 px the scroll range is 560 px, "next" sticks after card 2, "5 / 5" never appears, and the next button never disables.
**How to avoid:** End padding from Pattern 5. **Warning signs:** counter stuck at "2 / 5" or jumping straight to "5 / 5". Manual check on the preview at 1440 px, 1024 px and 375 px.

### Pitfall 2: Keyboard focus on a half-visible card does not scroll
**What goes wrong:** Tabbing to card 4 leaves it clipped and the counter wrong (probed).
**How to avoid:** `focusin` handler with `scrollIntoView({ inline: "start", block: "nearest" })` (Pattern 5). `block: "nearest"` keeps the page from jumping vertically.

### Pitfall 3: Third nav link breaks the header
**What goes wrong:** Header grows to 84 to 97 px from 320 to 390 px, breaking the 4.0625rem clearance other pages rely on.
**How to avoid:** Swap, do not add (Pattern 9). Verify at 320 and 360 px on the preview.

### Pitfall 4: Existing tests render `<Home />` synchronously
See Pattern 10. Also `components.test.tsx` Nav test and `profile.test.tsx` sitemap count.

### Pitfall 5: `server-only` throws under Vitest
`node_modules/server-only/index.js` throws on import; only the `react-server` export condition maps to `empty.js` `[VERIFIED: node_modules/server-only/index.js:1-3 and package.json:15-16]`. `src/__tests__` has no test importing `events-server.ts` today. Put `vi.mock("server-only", () => ({}))` at the top of `work-build.test.ts` and of every test that imports `@/app/work/page` or `@/app/page`.

### Pitfall 6: jsdom lacks the scroll APIs
Probe `[VERIFIED: vitest + jsdom 29.1.1, this session]`: `Element.scrollTo`, `scrollBy`, `scrollIntoView`, `IntersectionObserver`, `ResizeObserver` and `window.matchMedia` are all `undefined`; `clientWidth`, `offsetLeft` and `getBoundingClientRect()` are 0; `scrollLeft` can be set and read back; a `scroll` event can be dispatched. Calling `scrollTo` or `scrollIntoView` unstubbed throws a TypeError. Stub them (Validation Architecture has the recipe, proven this session).

### Pitfall 7: Hydration mismatch from dates
See Pattern 3: no `new Date()` in render, noon-UTC anchor, long month only. Add a test with fixed instants (`2026-12-06T23:30:00Z` gives Brussels `2026-12-07`) through the `now` parameter, and run `TZ=Pacific/Kiritimati npx vitest run src/__tests__/work-lib` once.

### Pitfall 8: Campaign line shows a slug, or nothing is refreshed
`campaign` is a slug. A refreshed list can contain a campaign unknown to the build map. Show the line only when the map has the slug; refresh the map with `GET /campaigns` on `/work`.

### Pitfall 9: Preview build impossible until Phase 18 ships
`/activities` and `/campaigns` are `404` on production today, so every build of this phase fails closed (by design). Execution order: TDD work with stubbed `fetch` can proceed; the preview needs phase 18 deployed with SRC-10 preview CORS. For local build smokes use a fixture server (Validation Architecture). `NEXT_PUBLIC_BACKEND_URL` is inlined into the client bundle, so never deploy a build made against a local fixture URL.

### Pitfall 10: `--font-semibold` is not defined
`tokens.css` defines `--font-light: 300; --font-book: 400; --font-medium: 500; --font-bold: 700; --font-extrabold: 800;` and no `--font-semibold` `[VERIFIED: src/styles/tokens.css:105-109]`. Existing users: `AccountabilityReport.module.css` lines 61 and 100 (two headings, `font-size: var(--text-lg)`) and `LanguageSwitcher.module.css` line 33 (`.active`), all currently invalid declarations `[VERIFIED: grep and sed, this session]`. Adding the token changes those three elements (they gain weight 600 instead of the inherited weight). **Recommendation:** use `font-weight: 600` literals in the new modules (the existing page modules already use literals such as `font-weight: 600` in `page.module.css`), and leave the token alone in this phase, or add it in its own task with a visual check of those two components (UI-SPEC Open item 7 permits both).

### Pitfall 11: Safari and `list-style: none`
`[ASSUMED]` WebKit with VoiceOver drops list semantics from a list styled `list-style: none`; the UI-SPEC relies on list semantics ("item 2 of 5"). Add `role="list"` on the carousel `<ol>` and the `/work` `<ol>`. Not probed here (no VoiceOver); `eslint-config-next` does not enable `jsx-a11y/no-redundant-roles` to our knowledge `[ASSUMED]`, `npm run lint` will tell.

### Pitfall 12: Empty list after a refresh that shortens the list
After a replace, the stored index can exceed the new length: clamp at render. N changes bars and counter immediately (N = 1 hides the controls).

### Pitfall 13: Information only
The existing hero is `min-height: 90vh`, so the carousel starts below the fold until phase 23 (UI-SPEC Open item 11).

## Code Examples

### Loader tests (fail closed, FEED-05)
```ts
// src/__tests__/work-build.test.ts
import { describe, it, expect, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import { loadActivitiesOrThrow, loadCampaignsOrThrow } from "@/lib/work-build";

const ok = (body: unknown) => vi.fn(() => Promise.resolve({ ok: true, status: 200, json: async () => body }));
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it("throws when the backend is unreachable", async () => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("fetch failed"))));
  await expect(loadActivitiesOrThrow()).rejects.toThrow(/Refusing to build/);
});
it("throws on 503", async () => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 503, json: async () => ({ error: "activities_unavailable" }) })));
  await expect(loadActivitiesOrThrow()).rejects.toThrow();
});
it("throws on an empty list", async () => {
  vi.stubGlobal("fetch", ok({ activities: [] }));
  await expect(loadActivitiesOrThrow()).rejects.toThrow(/empty feed/);
});
it("throws when every row is dated in the future", async () => { /* fake time + one future row */ });
it("throws on empty campaigns", async () => {
  vi.stubGlobal("fetch", ok({ campaigns: [] }));
  await expect(loadCampaignsOrThrow()).rejects.toThrow();
});
```
Page level (mirrors `profile.test.tsx` `rejects.toThrow()`): `await expect(WorkPage()).rejects.toThrow()` and `await expect(Home()).rejects.toThrow()` with a failing `fetch` stub.

### Carousel test recipe (proven in jsdom this session)
```tsx
// src/__tests__/work-carousel.test.tsx (recipe; the probe used a stand-in component and passed)
const scrollTo = vi.fn();
const scrollIntoView = vi.fn();
Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo;
Element.prototype.scrollIntoView = scrollIntoView as unknown as typeof Element.prototype.scrollIntoView;

render(<ActivityCarousel initial={five} />);
const track = screen.getByRole("list");
[...track.children].forEach((li, k) =>
  Object.defineProperty(li, "offsetLeft", { value: 144 + 376 * k, configurable: true }),
);
fireEvent.scroll(track, { target: { scrollLeft: 760 } });       // nearest snap is 752
expect(screen.getByText("3 / 5")).toBeInTheDocument();            // probe: "3 / 5"
fireEvent.click(screen.getByRole("button", { name: "Next activity" }));
expect(scrollTo).toHaveBeenCalledWith({ left: 1128 });            // probe: { left: 1128 }
fireEvent.focus(screen.getByRole("link", { name: /fifth title/ }));
expect(scrollIntoView).toHaveBeenCalledWith({ inline: "start", block: "nearest" });
```
Assert disabled state with `toHaveAttribute("aria-disabled", "true")` and that a click on a disabled button calls nothing. Stub with `Element.prototype` assignments in `beforeEach` and restore in `afterEach`.

### Refresh test (copy `VolunteerClient.test.tsx` style)
Stub `fetch`, render `<ActivityList initial={[A]} campaignNames={{}} />` (or `renderHook(() => useFreshActivities([A], 5))`), then `await waitFor(...)`. Cases: non-empty replaces (new item appears, removed item disappears); `null` (reject, 503, bad envelope) keeps; `{ activities: [] }` keeps; only future-dated keeps; `vi.setSystemTime(new Date("2026-12-06T23:30:00Z"))` shows an item dated 2026-12-07 and hides one dated 2026-12-08; limit 5 slices after the filter.

### Copy and discovery test (copy `volunteer-copy.test.ts`)
Filter `Object.entries(en)` by `"work."`, assert no `"—"`; assert `tWithLocale(code, key) === en[key]` for `fr, nl, de, uk` (D-11 fallback); assert `/work` appears once in `sitemap()`; assert Nav has an "Our work" link to `/work`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Events: build fetch returns `[]` on failure | Work: build fetch throws | FEED-05 | Backend outage blocks deploys (accepted) |
| JS carousel libraries | Native scroll-snap + container query units | Baseline in Chromium and WebKit probed here | No dependency, native touch and keyboard |
| `matchMedia` for reduced motion | CSS `scroll-behavior` under the media query; `scrollTo` obeys it | probed | No JS branch, testable in jsdom |
| Local-midnight date parse | Noon-UTC anchor + `timeZone: "Europe/Brussels"` | D-18 | Same string build and browser |
| Thumbnails keyed by date, merged on refresh | No images in v1.3 | D-25 | Whole sharp path removed |

**Deprecated/outdated for this phase:** `EventCard`'s `formatDate` and `isEventUpcoming` (local time), `EventTimeline`'s merge-by-date and thumbnail map, `events-server.ts` `processEventThumbnails`.

## What the old research said that no longer applies (diff for reviewers)

| Old (2026-12-07) | Now |
|------------------|-----|
| Card = impact headline, title, place, campaign, partners, tags, source link, media links, thumbnail (old D-01 to D-06, Pattern 6) | Carousel card = four fields; `/work` row = tile, date, category, title, impact, summary, campaign name (D-20, D-26). No place, partners, tags or links |
| Wire type had `type`, `place`, `partners`, `sourceUrl`, `tags`, `mediaLinks`, `legacyThumbnail` (+ gaps G1 to G3) | Seven fields: `slug, title, date, category, impact, summary, campaign`. G1 to G3 moot; G4 (not deployed) and G5 (preview CORS) still hold |
| Pattern 5 and everything about `sharp`, `public/work-thumbnails/`, `.gitignore`, slug regex before `path.join`, `thumbnails` prop, "Photo credit" | Dropped entirely (D-25) |
| `safeHttpHost`, Pitfall 7, `target="_blank"` and tabnabbing rows, SRC-09 and `javascript:` rows | Dropped (no external links reach the browser, D-31) |
| Homepage `LatestWork`: 3 items, "See all our work", `work.latest.*`, Pitfall 4 ("slice again after the hook") | `ActivityCarousel`: 5 cards, "All activities →", progress, `work.*` keys; the slice-after-refresh rule becomes `useFreshActivities(initial, 5)` |
| `work.type.<value>` label mapping with raw-value fallback | Show `category` as returned; capitals come from CSS (`text-transform`), not stored text |
| Draft intro for `/work` (old D-09) | `/work` has no intro; home intro line is the user's verbatim copy |
| `<a>` everywhere because `/work/<slug>` pages do not exist | Still recommended for phase 19 (Pattern 7); now it is a recorded deviation from the UI-SPEC's Link-when-built wording |
| Nav "keeps Events", overflow estimated at about 385 px (Assumption A5) | Measured: three links break the header at 320 to 390 px; swap instead (Pattern 9) |
| OPSEC keyed off `delivery` type (SRC-06 original) | Backend rule for every row (D-32); nothing for the site to do |
| Sitemap test "7 URLs" | 8 URLs |
| Retained and re-verified: stack facts, `T[] | null` fetchers, throwing loaders (build probe re-run, exit 1), no memoisation, noon-UTC date handling (re-probed under four zones), `server-only` mock, `Home` async test changes, sitemap kept sync, English-only `t()` keys | unchanged |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Backend ships the seven-key `{ activities: [...] }` and `{ campaigns: [{ slug, name, ... }] }` shapes exactly as the 18 plans say, with `category` as canonical text and `campaign` as a slug | Wire Contract | Rename in `work.ts` types; row campaign line breaks if `campaign` becomes a name. Re-check 18-04 and 18-03 after phase 18 replanning |
| A2 | `cqw` and `container-type` behave like Chromium and WebKit in Firefox (Firefox 110+) | Pattern 5 | Wrong card width or inset in Firefox; check on a Firefox preview |
| A3 | Firefox scroll-snap end-of-range behaviour and focus re-snapping match Chromium and WebKit | Pattern 5, Pitfalls 1 to 2 | Same corrections still safe; the `focusin` handler is harmless if unnecessary |
| A4 | macOS WebKit 2248 under Playwright represents iOS Safari scroll-snap closely enough | Pattern 5 | Touch momentum and snap on a real iPhone could differ; verify on a device |
| A5 | `role="list"` is needed for VoiceOver on `list-style: none` lists | Pitfall 11 | Redundant role, no harm |
| A6 | Importing a hooks module into a server page breaks the build | Pattern 4 | None if the hook stays in its own client-only module |
| A7 | Cloudflare Pages keeps the previous deployment live when a build fails | FEED-05 | From milestone research; a failed build still deploys nothing new |
| A8 | `jsx-a11y/no-redundant-roles` is not enabled by `eslint-config-next` | Pitfall 11 | Lint failure on `role="list"`; drop the role then |
| A9 | The ultrawide (about 2560 px and wider) empty-space and scrolling-arrows effect of end padding is acceptable | Pattern 5 | Cosmetic only |

## Open Questions

1. **Empty `GET /campaigns` fails the build (FEED-05, locked text).** What we know: the 18 plans return `200 { campaigns: [] }` for an empty tab and 503 for failures (18-03-PLAN.md:36, 18-04-PLAN.md:31), so an empty list is a legitimate state, not an outage. What's unclear: whether unpublishing the last campaign should block deployment of the whole site. Recommendation: implement as locked (v1.3 launches with Run for Ukraine), and ask the owner whether campaigns should be allowed to be empty (activities with `campaign: null` still render).
2. **Nav: swap or add (UI-SPEC Open item 5, CONTEXT D-30 says swap).** Measured evidence favours the swap (Pattern 9). Confirm with the owner that `/events` loses its nav entry on the preview until phase 22.
3. **Link versus `<a>` for built slugs (Pattern 7).** Recommendation: plain `<a>` now, `<Link>` in phase 20. Needs a one-line owner or planner acknowledgement because the UI-SPEC wording differs.
4. **Visible end-of-track space (UI-SPEC Open item 3).** Recommendation: padded end (Pattern 5). Alternative (no padding, counter jumps to N at the end) is rejected on evidence; confirm the empty space after card 5 is acceptable visually.
5. **Phase 18 wire shape.** The plans are being rewritten; confirm `{ activities }`, the seven keys and the campaign slug/name split before the planner freezes tasks. Rows with an unknown category are skipped by the backend, so the site never needs a category fallback.
6. **Wording of FEED-01 and FEED-06** and the ROADMAP phase 19 success criteria 1 and 4 (CONTEXT Cross-Phase). Proposed text is in the Phase Requirements table.
7. **UI-SPEC `FIGMA-OPEN` values** (tile inner padding, row column width, section padding, badge padding): Figma was not reachable for the UI-SPEC. Build the defaults; changes are CSS-only.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | build, tests | yes | v26.0.0 | none needed |
| `node_modules` in this worktree | tests, build | yes (installed this session with `npm ci`) | next 16.3.0, vitest 4.1.5 | `npm ci` |
| Backend `GET /activities`, `/campaigns` (production) | build, refresh | **no** (`404`) | none | Local fixture server for smoke builds; preview waits for phase 18 |
| Backend `GET /positions` (production) | n/a | yes (`200`) | n/a | n/a |
| Real browsers for manual checks | scroll-snap, nav, focus | Chromium and WebKit in the Playwright cache outside the repo; Firefox failed to launch in the sandbox | n/a | Use Chrome, Safari, Firefox on the Cloudflare preview |

**Missing dependencies with no fallback:** deployed phase 18 routes, for preview verification only.
**Missing dependencies with fallback:** backend for local builds (fixture server below).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.5 + jsdom 29.1.1 + @testing-library/react 16.3.2 + jest-dom matchers `[VERIFIED: installed]` |
| Config file | `vitest.config.ts` (jsdom, `setupFiles: ["./vitest.setup.ts"]`, includes `src/**/*.test.{ts,tsx}` and `*.spec.*`, `@` alias) `[VERIFIED: file read]` |
| Quick run command | `npx vitest run src/__tests__/work` (substring filter; name every new test file `work-*.test.ts(x)`; filter semantics confirmed with `src/__tests__/volunteer`, 5 files, 79 tests) |
| Full suite command | `npm test && npm run typecheck && npm run lint` |
| Baseline | 20 files, 381 tests pass; lint and typecheck clean `[VERIFIED: this session]` |
| Style | Plain `describe/it` (Gherkin only in `events-page.spec.tsx`); no `next/link` mock needed when using plain `<a>` |

### TDD candidates versus standard work
| Piece | Mode | Why |
|-------|------|-----|
| `visibleActivities`, `brusselsToday`, `formatActivityDate`, `dateParts`, `campaignNames` | **TDD** | Pure, branchy, date edge cases |
| `fetchActivities` / `fetchCampaigns` (null vs list, envelope), loaders `loadActivitiesOrThrow` / `loadCampaignsOrThrow` | **TDD** | Fail-closed policy; stubbed `fetch` |
| `useFreshActivities` replace/keep rules (D-17), `/work` campaign-name refresh | **TDD** | Rules with many cases |
| `nearestIndex`, `stepTarget` | **TDD** | Pure, no DOM |
| Carousel component behaviour (counter, `aria-disabled`, `scrollTo` target, focus handling, N = 1 and N = 0) | **TDD** with the jsdom stubs | Logic, not pixels |
| Card, row, tile, badge rendering (fields present and absent, `<time datetime>`, `aria-hidden` tile, link name = full title, no campaign line without a map entry) | **TDD** (component tests) | Data to markup |
| Page-level rejects (`WorkPage`, `Home`), copy/sitemap/nav tests, `work.*` em dash guard, `month: "short"` guard | **TDD** | Cheap, regression-proof |
| CSS geometry, clamp, stretched link, focus ring, reduced motion, nav padding at 22.5rem | Standard (manual visual verification) | jsdom has no layout; probed in real browsers instead |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FEED-01 | Newest first; stable order for equal dates; row shows date, category, title, impact and summary only when filled, campaign name only when mapped; date equals the sheet date in any host zone | unit + component | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-list.test.tsx` (optionally `TZ=Pacific/Kiritimati npx vitest run src/__tests__/work-lib.test.ts`) | Wave 0 |
| FEED-01 | Tile parts and long-month guard; tile `aria-hidden`; `<time datetime>` carries the date once | unit + component | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-cards.test.tsx` | Wave 0 |
| FEED-02 | Refresh replaces the list (new appears, removed disappears), cards keyed by slug | component | `npx vitest run src/__tests__/work-list.test.tsx src/__tests__/work-carousel.test.tsx` | Wave 0 |
| FEED-03 | Future-dated hidden at build and on refresh at the Brussels date boundary | unit + component | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-list.test.tsx` | Wave 0 |
| FEED-04 | Nav "Our work" links to `/work`; `/work` once in the sitemap; sitemap total 8 | unit | `npx vitest run src/__tests__/work-copy.test.ts src/__tests__/components.test.tsx src/__tests__/profile.test.tsx` | components and profile exist (edit), work-copy Wave 0 |
| FEED-05 | Loaders and pages reject on null, 503, malformed, empty, nothing visible; refresh failure keeps the list; empty refresh keeps the list | unit + component | `npx vitest run src/__tests__/work-build.test.ts src/__tests__/work-page.test.tsx src/__tests__/work-list.test.tsx` | Wave 0 |
| FEED-05 | `next build` exits non-zero with the backend down; exits 0 with a fixture backend and writes `out/work.html` | smoke (manual/CI) | see Build smokes | n/a |
| FEED-06 | Homepage shows five latest with "All activities" to `/work`; refresh slices to 5 after filtering; counter, bars, buttons, `aria-disabled` at both ends, N = 1 hides controls; end padding and focus handling | component + pure | `npx vitest run src/__tests__/work-carousel.test.tsx src/__tests__/work-carousel-math.test.ts src/__tests__/about.test.tsx` | Wave 0 (about exists, edit) |
| FEED-06 | Scroll-snap reaches card 5, focus brings a clipped card into view, reduced motion is instant, 1.2 cards on mobile | manual (preview) | checklist below | n/a |
| D-11 | `work.*` keys exist, no em dash, other locales fall back to English | unit | `npx vitest run src/__tests__/work-copy.test.ts` | Wave 0 |

### Build smokes (commands, not tests)
- Failure path (FEED-05): `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:9 npm run build; test $? -ne 0`.
- Success path without phase 18: run a fixture server answering `/activities` with `{"activities":[{"slug":"a","title":"T","date":"2026-01-15","category":"Event","impact":null,"summary":null,"campaign":"r4u"}]}` and `/campaigns` with `{"campaigns":[{"slug":"r4u","name":"Run for Ukraine 2026"}]}` on a local port, then `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:<port> npm run build && test -f out/work.html`. The success-path command is **unverified** until phase 19 code exists (the failure-mechanism probe is verified). The URL is inlined into the client bundle: never deploy that output.

### Manual checks on the Cloudflare preview (no browser test dependency is added)
1. 1440 px: three and a half cards, four "next" clicks reach "5 / 5", next becomes `aria-disabled`; swipe or shift-wheel works.
2. 375 px: about 1.2 cards, arrows hidden, bars and counter kept, card 5 snaps to the left gutter.
3. Keyboard: Tab through cards, each focused card snaps to the start, ring surrounds the whole card.
4. Emulate `prefers-reduced-motion: reduce`: button clicks jump, no smooth scroll.
5. Nav at 320 and 360 px stays at most 65 px tall.
6. Safari: tile month text identical after hydration (no console hydration warning).
7. Longest title (the 15 February Shahed replica) clamps to three lines on card and row; full title is the link's accessible name.

### Sampling Rate
- **Per task commit:** the quick run command (`npx vitest run src/__tests__/work`), plus the edited legacy test file
- **Per wave merge:** `npm test && npm run typecheck && npm run lint`
- **Phase gate:** full suite green, both build smokes, manual preview checks, before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/work-lib.test.ts`: `formatActivityDate`, `dateParts`, `brusselsToday`, `visibleActivities`, fetchers, `campaignNames`
- [ ] `src/__tests__/work-build.test.ts` (with `vi.mock("server-only", () => ({}))`)
- [ ] `src/__tests__/work-carousel-math.test.ts`: `nearestIndex`, `stepTarget`
- [ ] `src/__tests__/work-carousel.test.tsx`, `work-list.test.tsx`, `work-cards.test.tsx`, `work-page.test.tsx`, `work-copy.test.ts`
- [ ] Edit `about.test.tsx` (5 renders) and `copy-sweep.test.tsx` (1 renderer) to `await Home()` with a `fetch` stub and the `server-only` mock
- [ ] Edit `components.test.tsx` Nav "Events" test; edit `profile.test.tsx` sitemap count 7 to 8
- [ ] Local `makeActivity(overrides)` builder in each test file (no shared fixtures module exists)
- [ ] Shared jsdom stubs for `Element.prototype.scrollTo` and `scrollIntoView` in the carousel test (not in `vitest.setup.ts`, to avoid masking other tests)
- [ ] Framework install: none (`npm ci` already done in this worktree)

## Security Domain

`security_enforcement` is absent from `.planning/config.json`, so it is enabled.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Public read-only data |
| V3 Session Management | no | None |
| V4 Access Control | no | Publish and OPSEC gating is the backend's (phase 18, D-32) |
| V5 Input Validation / Output Encoding | yes | Backend validates; the site renders text through React (escaped), no `dangerouslySetInnerHTML`, no Markdown on cards; `href` is built as `/work/` + `encodeURIComponent(slug)`, so no scheme or host can be injected |
| V6 Cryptography | no | None |
| V12 Files and Resources | no | No thumbnails, no files written during the build |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Takedown not effective (sensitive activity must disappear) | Information disclosure (OPSEC) | Replace-on-refresh (D-17) with `cache: "no-store"`; residual delay is the backend `max-age=60` plus the drive API cache (runbook in phase 22); the static HTML keeps the item until the refresh runs or the next rebuild |
| Empty or partial deploy during an outage | Denial of service (integrity of the public face) | Fail-closed loaders (FEED-05) |
| Stale or hostile string rendered as markup | Tampering / XSS | React text nodes only, `encodeURIComponent` on the slug, never inject HTML |
| Slug as path traversal or open redirect | Tampering | The `/work/` prefix plus encoding; backend slug regex `^[a-z0-9]+(-[a-z0-9]+)*$` is the primary control |
| Campaign slug printed as if it were a name | Information disclosure (minor) | Render the line only when the map has the slug |
| Third-party requests from the visitor | Information disclosure (GDPR) | None exist: no images, no external links |

## Sources

### Primary (HIGH confidence)
- Repo code read this session: `src/lib/volunteer.ts`, `src/components/ui/EventTimeline.tsx`, `src/app/events/page.tsx`, `src/app/page.tsx`, `src/app/volunteer/page.tsx`, `src/app/sitemap.ts`, `src/components/layout/Nav.tsx` and `Nav.module.css`, `src/styles/tokens.css`, `src/app/page.module.css`, `src/locales/types.ts`, `index.ts`, `en.ts`, `vitest.config.ts`, `vitest.setup.ts`, tests (`about`, `components`, `copy-sweep`, `nav-css`, `profile`, `volunteer-copy`, `volunteer-page`, `VolunteerClient`)
- Next 16.3.0 bundled docs: `docs/01-app/03-api-reference/04-functions/fetch.md`, `docs/01-app/03-api-reference/02-components/link.md` (prefetch only in production), `docs/01-app/02-guides/static-exports.md`
- Probes run this session: real Chromium 1208 and WebKit 2248 via `playwright-core@1.58` (scroll range, snap steps, focus behaviour, reduced motion, stretched link and clamp, `Intl` month names, nav height); `next build` (throwing page, exit 1; CSS passthrough of `cqw`, `container-type`, `-webkit-box-orient`); jsdom 29.1.1 under Vitest (missing APIs, scroll recipe); Node `Intl` under four host zones; `curl` of the production API routes
- Planning: 19-CONTEXT, 19-UI-SPEC, 19-FEEDBACK-homepage-design-a, 18-CONTEXT, 18-03-PLAN, 18-04-PLAN, REQUIREMENTS, ROADMAP, milestone research PITFALLS and ARCHITECTURE

### Secondary (MEDIUM confidence)
- 18 plans for the wire shape (plans, not shipped code)

### Tertiary (LOW confidence)
- Items in the Assumptions Log (Firefox, real iOS Safari, VoiceOver list semantics, lint rule set)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (nothing new; versions read from `node_modules`)
- Architecture and carousel behaviour: HIGH for Chromium and WebKit (probed), MEDIUM for Firefox and real iOS (not probed)
- Wire contract: MEDIUM (phase 18 is being replanned, nothing deployed)
- Pitfalls: HIGH (found in code, tests and probes)

**Research date:** 2026-12-14
**Valid until:** until phase 18 is replanned (re-check the wire contract then); otherwise 30 days
