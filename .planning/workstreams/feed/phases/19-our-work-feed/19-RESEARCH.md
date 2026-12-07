# Phase 19: Our work feed - Research

**Researched:** 2026-12-07
**Domain:** Next 16 static export (App Router), build-time fail-closed fetch plus client refresh, calendar-date display, vitest/RTL
**Confidence:** HIGH for site patterns and build behaviour (read from code, bundled Next 16.3.0 docs, and a local build probe); MEDIUM for the wire contract (Phase 18 is researched, not planned, and is missing the Phase 19 fields)

## Summary

Phase 19 is mostly a recombination of patterns the repo already has: `src/app/events/page.tsx` + `EventTimeline` (pre-built list, refresh on mount), `src/lib/volunteer.ts` `fetchPositions` (`T[] | null` distinguishes "unavailable" from "none", envelope check, `BACKEND_URL`), `events.ts` / `events-server.ts` (`server-only` split), `processEventThumbnails` (sharp at build), the `VolunteerLocale` pattern for English-only `t()` keys, and `volunteer-copy.test.ts` for copy and sitemap checks. The only genuinely new behaviour is the policy inversion: the build loader **throws** where today's events code returns `[]`.

A local probe on Next 16.3.0 (`output: "export"`) confirmed that a server component whose loader throws fails `next build` with exit code 1 and prints the error message, and that a module-level memo is shared by pages rendered in the same worker. The production site confirmed that files written into `public/` during prerender (today's `/events/<date>.jpg`) are deployed. Date handling is safe if the calendar date is anchored at noon UTC and formatted with `timeZone: "Europe/Brussels"`; today's `EventCard` pattern (local-midnight parse) shifts a day on hosts east of Brussels (probe: `Pacific/Kiritimati` prints "4 December" for `2026-12-05`).

The phase depends on three things Phase 18 has not settled: (1) the `GET /activities` shape in 18-RESEARCH has no `tags`, `mediaLinks` or `legacyThumbnail` (added to 18-CONTEXT as D-17 to D-20 after the research was written); (2) the type list differs between 18-RESEARCH (`event, advocacy, delivery, fundraising`) and 19-CONTEXT D-04 examples; (3) every legacy thumbnail today carries a photographer credit (6 of 6), but no credit column exists in the Phase 18 contract. Also, `GET https://api.european-resolve.org/activities` returns `404` today, so no preview build of this phase can pass until Phase 18 is deployed.

**Primary recommendation:** Build `src/lib/work.ts` (types, `T[] | null` fetchers, pure `visibleActivities` / `brusselsToday` / `formatActivityDate`), `src/lib/work-build.ts` (`server-only`: throwing loaders + slug-keyed thumbnails), and one client hook `useFreshActivities(initial)` shared by `ActivityFeed` (`/work`) and `LatestWork` (homepage). Test-first with plain vitest `describe/it` like the v1.2 volunteer tests.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Carried forward
- Build-time fetch fails closed (FEED-05): a failed fetch or an empty activities/campaigns list throws and fails the build. This deliberately differs from `/volunteer` (phase 16 D-11), which degrades. The browser refresh degrades (keeps the pre-built list).
- The backend (phase 18) is the trust boundary and owns the wire types; the site renders them without re-parsing (research SUMMARY, Architecture Approach). Card text fields are plain text, never Markdown.
- Campaign stats never appear on cards (CAMP-02, phase 21).
- UI patterns from phase 16: `t()` keys, `BACKEND_URL` from `NEXT_PUBLIC_*` with default `https://api.european-resolve.org` (phase 16 D-21), `AbortController` timeouts.

#### Card content and look
- **D-01:** The impact line is the card headline. The activity title sits beside it in a smaller style. When an activity has no impact line, the title becomes the headline.
- **D-02:** Full card: date, type badge, impact line, title, place, campaign name, partners line, tags, source link, media links, and a thumbnail when present. Migrated events keep what today's `EventCard` shows. Partners replace the organisers-grouped-by-role block with one plain line.
- **D-03:** Tags show as small chips you can't click: no tag pages, no filtering.
- **D-04:** Type shows as a badge whose value comes from a fixed list defined in phase 18 (for example delivery, roundtable, street action, conference, campaign update). The `delivery` value is what triggers the OPSEC check (SRC-06).
- **D-05:** Thumbnails only on migrated rows. The backend accepts a `legacy_thumbnail` value only for activities dated before the v1.3 launch date. Later rows that have one are logged and the image dropped. The site resizes them through the same `sharp` build step `processEventThumbnails` uses today. New activities stay text-only until v1.4. — **Reversibility:** reversible — the column and the cutoff check go away when v1.4 images ship.
- **D-06:** Cards with no thumbnail must still look finished (date and type as the visual anchor). Most new activities will have none.

#### Feed structure and copy
- **D-07:** One flat list, newest first, no year headings.
- **D-08:** Show every activity: no cap, no "show older", no pagination.
- **D-09:** Heading "Our work". Claude drafts a 1-2 sentence English intro about what European Resolve does and the results it brings (not "join our events"), with no em dashes. Flag it in the plan for the user to review, as in phase 16 D-19.
- **D-10:** The impact line and title link to `/work/<slug>` from phase 19 on, even though phase 20 builds those pages; nothing reaches production before phase 22. Slugs newer than the build use a plain `<a>`, not `<Link>`.
- **D-11:** UI text is English and ready for translation: every string goes through `t()` with `work.*` keys in `src/locales/types.ts` and `src/locales/en.ts`, other locales fall back to English, and the page has no `LanguageSwitcher`. Activity text shows as written.
- **D-12:** A failed browser refresh shows no message. The pre-built list stays, because the fail-closed build guarantees there is always one.

#### Homepage teaser (FEED-06)
- **D-13:** A new "Latest work" section below the existing hero. The statement, "More about us" and the divider stay as they are.
- **D-14:** Three compact items: date, type badge, and the impact line (or title) linking to `/work/<slug>`. No partners, tags, links or thumbnails.
- **D-15:** Wording: heading "Latest work", link "See all our work" to `/work`.
- **D-16:** The teaser is built with the page and also refreshes on load, so a new post shows on the homepage straight away. It applies the same rules as the feed: D-17, D-19, and keeping the pre-built list when a refresh fails.

#### Refresh, takedown and dates
- **D-17:** A successful, non-empty refresh replaces the whole list, so unpublished activities disappear on load (takedown). A failed refresh or an empty `200` keeps the pre-built list; an empty response is treated as suspect, in line with fail-closed. This differs from today's `EventTimeline`, which also keeps build-time thumbnails by date; new code keys thumbnails by slug.
- **D-18:** Dates show as "5 December 2026" (`Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" })`), so the build and the browser render the same string and hydration doesn't mismatch. Today's `EventCard` builds dates as `new Date(iso + "T00:00:00")` in local time; don't copy that.
- **D-19:** The "today or earlier" filter (FEED-03) runs at build and again on every refresh, using today's date in Europe/Brussels. A future-dated activity then appears on the day it becomes current, before the nightly rebuild. The backend may filter too; the site doesn't rely on it.

#### Cross-phase inputs (for phase 18)
Phase 18's activities sheet and `GET /activities` need these columns beyond SRC-01: `tags` (list), `media_links` (list of `http(s)` URLs, validated like SRC-09), `legacy_thumbnail` (with the D-05 date cutoff), and `type` restricted to a fixed list (D-04). Phase 18 planning must include them, or phase 19 drops those card fields.

### Claude's Discretion
- Component split and file names (for example `ActivityFeed`, `ActivityCard`, `LatestWork`), and how `src/lib/work.ts` and `work-build.ts` divide shared versus build-only code.
- Layout, spacing and styles within the existing tokens and CSS Modules. Card visual hierarchy within D-01 and D-06.
- Fetch timeout values, and whether build loaders are memoised per worker.
- How the build fails (throw with a clear message), on top of Next's own failure when the slug list is empty.
- Test structure under TDD: unit tests for the filter, replace and date logic, and component tests for card and teaser rendering.

### Deferred Ideas (OUT OF SCOPE)
- Tag pages and tag filtering. Tags show only, for now (D-03); filters and search are out of scope for v1.3.
- Year grouping or "show older" on `/work`, if the list grows long.
- A LanguageSwitcher and translated UI strings for `/work`.

#### Reviewed Todos (not folded)
- `work-404-router-spike.md`: belongs to phase 20 (already tagged `resolves_phase: 20`).
- `drive-api-sheets-tracer-first.md`: keyword match only; it concerns v1.2 positions and is not related to this phase.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FEED-01 | Visitor can browse `/work`: activities newest first, each card showing date, title, impact line (when present), type, place and campaign | `visibleActivities` sorts date desc (stable, keeps backend tie order); `ActivityCard` field map below; campaign name joined from `GET /campaigns` by slug (activities carry only the slug) |
| FEED-02 | Activities published after the last build appear on `/work` when the page loads, without a rebuild | `useFreshActivities` hook (EventTimeline pattern, `cache: "no-store"` like `VolunteerClient`); depends on Phase 18 SRC-10 preview CORS |
| FEED-03 | Only activities dated today or earlier are listed | `brusselsToday()` + string compare `a.date <= today`, applied at build and inside the refresh effect (never during render) |
| FEED-04 | Nav shows "Our work" linking to `/work`, and `/work` is in the sitemap | `Nav.tsx` one link; `sitemap.ts` one static entry (keep `sitemap()` sync: two tests call `sitemap().map`) |
| FEED-05 | Build fails when activities or campaigns cannot be fetched or come back empty; failed browser refresh keeps pre-built list | `loadActivitiesOrThrow` / `loadCampaignsOrThrow` in `work-build.ts`; probe proves a throw fails `next build` with exit 1 |
| FEED-06 | Homepage shows the three newest activities with a link to `/work` | `Home` becomes `async`, passes `(await loadActivitiesOrThrow()).slice(0, 3)` to `LatestWork`, which slices again after refresh (Pitfall 4); existing `render(<Home />)` tests must change (Pitfall 1) |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Static export (`output: "export"`): pages are pre-rendered HTML; no server runtime, no redirects from code.
- Every push to `main` deploys. Release rule: phases 19 to 22 stay on the feature branch, verified on a Cloudflare preview, one merge at the end of phase 22 (STATE.md).
- CSS Modules + tokens only (no Tailwind, no CSS-in-JS); camelCase class names; one module per component, co-located.
- Named exports for components (default export only for pages); no barrel files; `@/` alias; `import type` for types.
- TypeScript strict; Prettier defaults; double quotes; semicolons.
- No payment processing (not touched here).
- GDPR: data minimisation. Relevant here: no third-party requests from the visitor's browser for thumbnails (see Security).
- Accessibility: `alt` on images, keyboard-focusable links, amber focus ring, `prefers-reduced-motion`.
- User-facing copy: **no em dash (—)**. Applies to `work.*` locale strings and the intro.
- Work through GSD commands (planning artifacts in sync).
- Error-handling convention ("API failures return empty arrays, never throw") is **deliberately reversed for build loaders** by FEED-05; it still applies to the browser refresh.
- CLAUDE.md lists `sharp ^0.34.5`; `package.json` has `"sharp": "^0.35.3"` (lockfile 0.35.3) `[VERIFIED: package.json:26, package-lock.json:7846-7847]`. Use what is installed.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Validate rows, publish flag, OPSEC, URL checks, sort | API / Backend (Phase 18) | — | Backend is the trust boundary; site does not re-parse |
| Fetch + fail-closed decision at build | Frontend build (server components during `next build`) | — | Only the build can refuse to deploy |
| Legacy thumbnail download + resize | Frontend build (`work-build.ts`, sharp) | CDN / Static (`out/`) | Visitors never contact the original host |
| "Today or earlier" filter | Frontend build | Browser (refresh) | D-19: runs in both, Brussels date |
| Refresh on load, takedown by replace | Browser / Client | — | D-17; degrades silently |
| Date display string | Shared pure function (build + browser) | — | Same output both sides avoids hydration mismatch |
| Campaign name on card | Frontend build (join by slug) | — | `GET /activities` returns campaign slug only |

## Standard Stack

### Core (all installed; nothing added)
| Library | Version (lockfile) | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.3.0 | App Router static export | Project framework `[VERIFIED: package-lock.json:6808-6809]` |
| react / react-dom | ^19.2.6 | Server page + client refresh component | Project framework |
| server-only | 0.0.1 | Guard `work-build.ts` from client bundles | Already used by `events-server.ts` `[VERIFIED: package-lock.json:7785-7786]` |
| sharp | 0.35.3 | Resize legacy thumbnails at build | Already used by `processEventThumbnails` `[VERIFIED: package-lock.json:7846-7847]` |
| Intl.DateTimeFormat (platform) | Node 26 ICU 78.3 / browsers | Date display and Brussels "today" | No date library needed; probe below |

### Supporting (dev, installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | 4.1.5 | Test runner (jsdom) | All tests `[VERIFIED: package-lock.json:8970-8971]` |
| @testing-library/react | ^16.3.2 | Render, `screen`, `waitFor` | Component + page tests |
| @amiceli/vitest-cucumber | ^6.5.0 | Gherkin specs | Only `events-page.spec.tsx` uses it; v1.2 tests use plain `describe/it`. Use plain vitest. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `Intl` | date-fns-tz / Temporal | Adds a dependency for two one-liners; Temporal not needed |
| Hook in `src/lib` | SWR (Next docs' example for client fetching) | New dependency; one `useEffect` is enough |

**Installation:** none. The worktree has no `node_modules`; run `npm ci` before the first test run.

## Package Legitimacy Audit

No external packages are installed by this phase. All libraries above are already in `package.json` / `package-lock.json`.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none new) | — | — | — | — | — | — |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Wire Contract (Phase 18 to Phase 19)

### What Phase 18 research proposes `[VERIFIED: 18-RESEARCH.md:296-319]` (verbatim)
```ts
export type Activity = {
  slug: string;              // isValidSlug
  date: string;              // YYYY-MM-DD
  title: string;
  type: ActivityType;        // lower-cased
  place: string | null;
  impact: string | null;
  campaign: string | null;   // published campaign slug
  partners: string[];        // ";"-separated cell, trimmed, empties dropped
  sourceUrl: string | null;  // http(s) only, else null + warn
};
export type ActivityDetail = Activity & { body: string | null };
export type CampaignStat = { value: number; unit: string | null; label: string };
export type Campaign = {
  slug: string; name: string; status: CampaignStatus; beneficiary: string | null;
  asOf: string | null;       // YYYY-MM-DD
  stats: CampaignStat[];     // sorted by Order (missing last), then row
};
// GET /activities        200 { activities: Activity[] }  date desc, ties keep sheet order
// GET /activities/:slug  200 { activity: ActivityDetail } | 404 { error: "not_found" } | 503 { error: "activities_unavailable" }
// GET /campaigns         200 { campaigns: Campaign[] }   sheet order        | 503 { error: "campaigns_unavailable" }
```
`ActivityType` and `CampaignStatus` lists are proposals: `"event" | "advocacy" | "delivery" | "fundraising"` and `"active" | "completed"`. Carried-forward rules: failures are `503` with a stable error code, never an empty list (P15 D-14); `Cache-Control: public, max-age=60` on `200`, `no-store` on failures; GET never 403s on a missing Origin (build fetches send none) `[VERIFIED: 18-CONTEXT.md:25-26]`. `GET /activities` returning `503` on failure is not explicitly written in the list-route comment above but follows P15 D-14.

### Gaps Phase 19 depends on (flag to Phase 18 planning)
| # | Gap | Evidence | What Phase 19 assumes | If unresolved |
|---|-----|----------|----------------------|---------------|
| G1 | `tags`, `mediaLinks`, `legacyThumbnail` absent from the 18-RESEARCH shape | grep of 18-RESEARCH/PATTERNS/VALIDATION finds none; 18-CONTEXT D-17 to D-20 (lines 54-57) require them | `tags: string[]`, `mediaLinks: string[]`, `legacyThumbnail: string \| null` (camelCase per the `GET /positions` convention) `[ASSUMED]` | Phase 19 drops those card fields (CONTEXT says so) |
| G2 | Type list mismatch | 18-RESEARCH A1 `event, advocacy, delivery, fundraising` vs 19-CONTEXT D-04 examples `delivery, roundtable, street action, conference, campaign update`; live events today use `Street Action`, `Charity run` | Site types `type` as `string` and maps labels through `t("work.type.<value>")` with raw-value fallback | Badge shows raw lower-case value |
| G3 | No photo credit for legacy thumbnails | Live events API: 6 of 7 events have `thumbnail_url`, all 6 have `image_credit` (e.g. "Anastasiia Varvarina", "Iryna Slota"); `EventCard` renders `Photo: {credit}` | Proposed `legacy_thumbnail_credit` column / `legacyThumbnailCredit: string \| null` `[ASSUMED]` | Migrated photos lose attribution; D-02 "keep what EventCard shows" not met. Needs owner decision |
| G4 | Not deployed | `curl https://api.european-resolve.org/activities` returned `404`; `/positions` returned `200` (this session) | Phase 18 deployed before any Phase 19 preview build | Every preview build fails (by design) |
| G5 | Preview CORS (SRC-10) | 18-CONTEXT D-10 | Refresh works from `*.european-resolve.pages.dev` | Refresh silently fails on preview; pre-built list stays (success criterion 2 untestable) |

The site does not depend on error codes: any non-2xx, network error, timeout or bad envelope is `null`.

## Architecture Patterns

### System Architecture Diagram

```
                    BUILD (next build, Cloudflare Pages)
GET /activities ──┐
GET /campaigns  ──┼──> work.ts fetchers (T[] | null)
                  │         │
                  │         v
                  │   work-build.ts loaders ── null / [] / nothing visible? ──> throw ──> build exits 1
                  │         │                                                   (previous deploy stays live)
                  │         v ok
                  │   visibleActivities(list, brusselsToday())  (filter date <= today, sort desc)
                  │         │
                  │         ├──> /work page ──> processLegacyThumbnails (sharp, keyed by slug,
                  │         │        │            failures skipped) ──> public/work-thumbnails/<slug>.jpg
                  │         │        v
                  │         │   <ActivityFeed initial thumbnails campaignNames/>  ──> out/work.html
                  │         └──> / (Home) ──> <LatestWork initial/> ──────────────> out/index.html
                  
                    BROWSER (after hydration)
useFreshActivities(initial):
  useEffect ──> fetchActivities({cache:"no-store"})
                 ├─ null (fail) ─────────────> keep initial (no message, D-12)
                 └─ list ──> visibleActivities(list, brusselsToday())
                              ├─ [] ──> keep initial (suspect, D-17)
                              └─ non-empty ──> replace whole list (takedown)
  card thumbnail = thumbnails[slug] (build map) ; campaign name = campaignNames[slug] (build map)
```

### Recommended Project Structure
```
src/
├── lib/
│   ├── work.ts                 # types, fetchActivities/fetchCampaigns (T[] | null), brusselsToday,
│   │                           # visibleActivities, formatActivityDate, safeHttpHost. No server-only, no hooks.
│   ├── work-build.ts           # import "server-only"; loadActivitiesOrThrow, loadCampaignsOrThrow,
│   │                           # processLegacyThumbnails (sharp)
│   └── useFreshActivities.ts   # client hook shared by ActivityFeed and LatestWork
├── app/
│   ├── work/page.tsx + page.module.css   # NEW server page
│   ├── page.tsx + page.module.css        # MOD: async, "Latest work" section below hero
│   └── sitemap.ts                        # MOD: static /work entry
├── components/
│   ├── layout/Nav.tsx                    # MOD: "Our work" link
│   └── ui/
│       ├── ActivityFeed.tsx (+ .module.css)   # 'use client', <ol> of cards
│       ├── ActivityCard.tsx (+ .module.css)   # no hooks; full card (D-01, D-02, D-06)
│       └── LatestWork.tsx (+ .module.css)     # 'use client', 3 compact items + "See all our work"
├── locales/types.ts, en.ts               # MOD: WorkLocale interface + keys
└── __tests__/
    ├── work.test.ts            # pure functions + fetchers
    ├── work-build.test.ts      # loaders throw (vi.mock("server-only"))
    ├── work-page.test.tsx      # /work page render + rejects
    ├── ActivityFeed.test.tsx   # refresh replace/keep rules, card fields
    ├── LatestWork.test.tsx     # 3 items, link, refresh
    └── work-copy.test.ts       # sitemap, nav, keys without em dash, locale fallback
.gitignore                      # MOD: public/work-thumbnails/
```

### Pattern 1: Shared fetchers return `T[] | null` (copy `fetchPositions`)
`fetchPositions` is the template `[VERIFIED: src/lib/volunteer.ts:1-50]`: `export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.european-resolve.org";`, `const API_TIMEOUT_MS = 10_000;`, a local `fetchWithTimeout(url, init, timeoutMs)` with `AbortController`, `if (!res.ok) return null;`, an envelope check `!("positions" in body) || !Array.isArray(...)` returning `null`, and `catch { return null; }`. The client call passes `{ cache: "no-store" }` `[VERIFIED: src/components/ui/VolunteerClient.tsx:137]`.

Import `BACKEND_URL` from `@/lib/volunteer` (read only) and keep a local `fetchWithTimeout` copy in `work.ts`. Do not refactor `volunteer.ts`: the v1.2 branch is still changing it (STATE.md Blockers) and a shared `backend.ts` would add a merge conflict for no gain.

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
Recommendation on memoising: **don't** in Phase 19. Only two pages call the loaders (≤3 requests per build). A module-level `cached ??= promise` also caches a *rejection* for the life of `next dev`, so one backend blip breaks the dev server until restart. Phase 20 (many slug pages) can add a memo that clears on rejection.

Probe evidence `[VERIFIED: local next build --webpack, Next 16.3.0, this session]` (pasted):
```
Generating static pages using 5 workers (0/4) ...
LOADER CALL pid 16529 calls 1
Error occurred prerendering page "/". Read more: https://nextjs.org/docs/messages/prerender-error
Error: work: backend returned no activities, refusing to deploy an empty feed
Export encountered an error on /page: /, exiting the build.
⨯ Next.js build worker exited with code: 1 and signal: null
EXIT=1
```
The success run produced `out/work.html` (no trailing slash; the repo config has no `trailingSlash`) `[VERIFIED: next.config.ts]`. Turbopack refused the probe only because of a symlinked `node_modules`; not relevant to the real repo.

Next 16 `fetch` in a statically prerendered route runs once during `next build` by default (`auto no cache`); do not set `force-cache` (it would persist in `.next/cache` across local builds) `[CITED: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/fetch.md:52-58]`. Server Components run during `next build` for a static export `[CITED: node_modules/next/dist/docs/01-app/02-guides/static-exports.md:53-62]`.

### Pattern 3: One refresh hook for feed and teaser
```ts
// src/lib/useFreshActivities.ts   (imported only by 'use client' components)
import { useEffect, useState } from "react";
import { fetchActivities, visibleActivities, brusselsToday, type Activity } from "./work";

export function useFreshActivities(initial: Activity[]): Activity[] {
  const [list, setList] = useState(initial); // render the build list as-is: identical to server HTML
  useEffect(() => {
    let live = true;
    fetchActivities({ cache: "no-store" }).then((fresh) => {
      if (!live || fresh === null) return;               // failed refresh: keep (D-12)
      const visible = visibleActivities(fresh, brusselsToday());
      if (visible.length > 0) setList(visible);           // empty is suspect: keep (D-17)
    });
    return () => { live = false; };
  }, []);
  return list;
}
```
Keep the hook out of `work.ts`: server pages import `work.ts`, and a module importing `useEffect` into the server graph fails the build ("This React Hook only works in a Client Component") `[ASSUMED]`. `LatestWork` receives the 3-item build slice and renders `useFreshActivities(initial).slice(0, 3)` (Pitfall 4).

### Pattern 4: Dates (D-18, D-19)
```ts
// src/lib/work.ts
const DISPLAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" });
const ISO_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" });

// Noon UTC is the same calendar day in every zone within ±12h, so Brussels formatting never shifts it.
export function formatActivityDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : DISPLAY.format(d); // Intl throws RangeError on Invalid Date
}
export function brusselsToday(now: Date = new Date()): string {
  const p = ISO_DAY.formatToParts(now);
  const get = (t: string) => p.find((x) => x.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function visibleActivities(list: Activity[], today: string): Activity[] {
  return list.filter((a) => a.date <= today).sort((a, b) => b.date.localeCompare(a.date)); // stable: backend tie order kept
}
```
Probe `[VERIFIED: node 26, this session]` (pasted):
```
America/Los_Angeles 5 December 2026 2027-01-01 local-midnight-parse: 5 December
Pacific/Kiritimati 5 December 2026 2027-01-01 local-midnight-parse: 4 December
UTC 5 December 2026 2027-01-01 local-midnight-parse: 5 December
```
(columns: host zone, `formatActivityDate("2026-12-05")`, `brusselsToday(2026-12-31T23:30Z)`, the EventCard-style local-midnight parse formatted in Brussels.) `T00:00:00Z` also works for Brussels (UTC+1/+2) but noon is robust if the zone ever changes. `formatToParts` avoids depending on `en-CA` rendering `YYYY-MM-DD`. Wire dates are `YYYY-MM-DD` strings, so `a.date <= today` is a correct string comparison.

Hydration rule: never call `brusselsToday()` or `new Date()` during render. The build list is already filtered; the browser filters only inside the effect.

### Pattern 5: Legacy thumbnails keyed by slug (D-05)
Current code `[VERIFIED: src/lib/events-server.ts:30-64]`: dynamic `import("sharp")`, `mkdir(path.join(process.cwd(), "public/events"), { recursive: true })`, per item `fetchWithTimeout(event.thumbnail_url, THUMBNAIL_TIMEOUT_MS)` (`const THUMBNAIL_TIMEOUT_MS = 15_000;`), `sharp(buffer).resize(800).jpeg({ quality: 80 }).toFile(outputPath)`, `map[event.date] = \`/events/${event.date}.jpg\``, each failure skipped, sharp missing skips all. `public/events/` is gitignored `[VERIFIED: .gitignore]`, and the production site serves the build-written file (`GET https://european-resolve.org/events/2025-12-12.jpg` → `200 image/jpeg 97938`, this session).

Recommendation: write `processLegacyThumbnails(activities): Promise<Record<string, string>>` in `work-build.ts` with the same body, keyed by `slug`, output `public/work-thumbnails/<slug>.jpg`, URL `/work-thumbnails/<slug>.jpg`, plus a `.gitignore` line. Leave `events-server.ts` untouched (Phase 22 deletes it; editing a live page's code buys nothing). Skip any slug not matching `^[a-z0-9]+(-[a-z0-9]+)*$` before building a file path (the regex is the backend's `isValidSlug` `[VERIFIED: 18-RESEARCH.md:367]`). Thumbnail failures never fail the build. Avoid `public/work/`: it would share a path prefix with the `/work` route and Phase 20's `/work/[slug]` and `/work/404` output `[ASSUMED: possible Next public/page conflict check; recommendation holds either way]`.

On client refresh: pass the build map as a prop (`thumbnails: Record<string, string>`) and look up `thumbnails[a.slug]` in the card. A refreshed item keeps its thumbnail if its slug was built; an item without a built thumbnail shows none. **Never render `legacyThumbnail` (a `drive.google.com` URL today) in the browser.** Only `/work` processes thumbnails; the teaser shows none (D-14).

### Pattern 6: Card field map (D-01, D-02, D-06)
| Field | Source | Render |
|-------|--------|--------|
| date | `date` | `<time dateTime={date}>{formatActivityDate(date)}</time>` |
| type badge | `type` | label `t("work.type." + type)`, fall back to `type` when `t()` returns the key (it does for missing keys `[VERIFIED: src/locales/index.ts:69-90]`) |
| headline | `impact ?? title` | `<h2><a href={\`/work/${slug}\`}>…</a></h2>` (one link per card) |
| title | `title` when `impact` present | smaller text beside/below |
| place | `place` | text, omit when null |
| campaign | `campaignNames[campaign]` | plain text (no link until phase 21); omit when slug unknown |
| partners | `partners.join(", ")` | one line with a `t("work.partners")` label; omit when empty |
| tags | `tags` | non-interactive chips (EventCard `.tags/.tag` styles) |
| source | `sourceUrl` | external link, `target="_blank" rel="noopener noreferrer"`, only if `^https?://` |
| media links | `mediaLinks` | "Featured by: host, host" as in `EventCard` `media_features`; host via a try/catch helper (EventCard's bare `new URL(url)` throws on bad input) |
| thumbnail | `thumbnails[slug]` | `<img alt={title} width={800} height={533} loading="lazy">` (+ credit if G3 resolved) |

Markup: `<ol>` of `<li><article>`, dates in `<time datetime>` `[CITED: research/FEATURES.md:41]`. D-10: use plain `<a>` for all activity links in Phase 19. The `/work/<slug>` pages do not exist until Phase 20, so `<Link>` would prefetch a 404 RSC payload for every visible card (D-08: no cap). Plain `<a>` satisfies D-10 for new slugs; Phase 20 may switch built slugs to `<Link>`.

### Pattern 7: English-only `t()` keys (copy `VolunteerLocale`)
`export interface Locale extends Partial<VolunteerLocale> {` and `} satisfies Locale & VolunteerLocale;` in `en.ts`; other locales `} satisfies Locale;` `[VERIFIED: src/locales/types.ts:75, src/locales/en.ts:440, src/locales/nl.ts:370]`. Add `export interface WorkLocale { ... }`, change to `extends Partial<VolunteerLocale>, Partial<WorkLocale>`, and `en` to `satisfies Locale & VolunteerLocale & WorkLocale`. Server pages call `t()` directly (`src/app/volunteer/page.tsx` does, including in `metadata`).

Proposed keys: `work.meta.title`, `work.meta.description`, `work.nav`, `work.title` ("Our work"), `work.intro`, `work.partners`, `work.source`, `work.featuredBy`, `work.type.<value>` per fixed type, `work.latest.heading` ("Latest work"), `work.latest.seeAll` ("See all our work"). Draft intro for user review (D-09, no em dash): "What European Resolve has done, newest first: deliveries to Ukraine's defenders, advocacy in Brussels, and the campaigns behind them." `[ASSUMED]`, flag in plan.

### Anti-Patterns to Avoid
- **`return []` in a build loader** (copying `fetchRawEvents`): deploys an empty feed (milestone PITFALLS 3).
- **Filtering or formatting with "now" during render**: server HTML and first client render differ, hydration mismatch.
- **`new Date(iso + "T00:00:00")`** (EventCard): local-time parse, off by a day east of Brussels.
- **Merging refreshed items with build items** (EventTimeline's thumbnail merge by date): D-17 says replace; thumbnails come from the slug map.
- **Hotlinking `legacyThumbnail`**: third-party request from every visitor, unresized image.
- **Re-validating rows on the site**: the backend owns validation; the site checks only the envelope (plus cheap render-time URL scheme checks).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Time-zone "today" | offset arithmetic, DST tables | `Intl.DateTimeFormat(..., { timeZone: "Europe/Brussels" }).formatToParts` | DST and year boundaries handled by ICU |
| Image resize | canvas / manual | `sharp` (installed, same settings as events) | Proven in production today |
| Fetch timeout | `Promise.race` | `AbortController` (`fetchWithTimeout` copy) | Cancels the request; repo convention |
| Build failure signal | custom exit codes, `process.exit` | `throw new Error(...)` in the loader | Next fails the build with exit 1 and prints the message (probe) |

**Key insight:** every hard part already exists in the repo; the phase is policy (throw vs keep) plus wiring.

## Common Pitfalls

### Pitfall 1: Existing tests render `<Home />` synchronously
**What goes wrong:** `Home` becomes `async`. `render(<Home />)` in `src/__tests__/about.test.tsx` (lines 99, 116, 123, 157, 164) and `copy-sweep.test.tsx` line 74 (`["Home", async () => <Home />]`) stop working (React does not render async components on the client).
**How to avoid:** change them to `render(await Home())` and stub `fetch` (`vi.stubGlobal("fetch", ...)` as in `volunteer-page.test.tsx`). Same for `components.test.tsx` Nav tests if the Nav assertion set changes (it keeps "Events" until phase 22).
**Warning signs:** "async Client Component" / "A component suspended" errors in vitest.

### Pitfall 2: `server-only` throws under vitest
**What goes wrong:** `node_modules/server-only/index.js` is `throw new Error("This module cannot be imported from a Client Component module. ...")`; the `react-server` condition maps to `empty.js`, which vitest does not use `[VERIFIED: server-only/package.json exports, index.js]`. No existing test imports a `server-only` module.
**How to avoid:** `vi.mock("server-only", () => ({}))` at the top of `work-build.test.ts` and of any test that imports `@/app/work/page` or `@/app/page`.

### Pitfall 3: Nav overflow at narrow widths during phases 19 to 21
**What goes wrong:** the 320px backstop (`nav-css.test.ts`, "Header must stay at most 65px tall") was tuned for two links. "About us", "Our work", "Events" plus the wordmark is roughly 385px at the 22.5rem breakpoint sizes (estimate) `[ASSUMED]`.
**How to avoid:** accept on the preview (Events goes in phase 22, nothing reaches production before then) but check 320px and 360px on the preview, and do not change the tested CSS values. Note it in verification.

### Pitfall 4: Teaser after refresh shows fewer than three, or stale order
**What goes wrong:** passing `slice(0, 3)` as `initial` is right for the server HTML, but the hook replaces it with the full refreshed list, so the teaser shows every activity unless it slices again after the hook.
**How to avoid:** `LatestWork` receives the build list (sliced or full) and renders `useFreshActivities(initial).slice(0, 3)`. Passing the 3-item slice keeps the homepage payload small; the refresh brings the full list anyway.

### Pitfall 5: Hydration mismatch from dates
**What goes wrong:** formatting without `timeZone`, or computing "today" in render.
**How to avoid:** Pattern 4; a test with `TZ`-independent assertions (fixed instants like `2026-12-06T23:30:00Z` → Brussels `2026-12-07`) via `vi.setSystemTime` or the `now` parameter.

### Pitfall 6: Preview build impossible until Phase 18 ships
**What goes wrong:** `NEXT_PUBLIC_BACKEND_URL` defaults to production, whose `/activities` is 404 today; the build fails (correctly).
**How to avoid:** order execution so Phase 18 is deployed first, or run the local smoke build against a fixture server (Validation Architecture). Cloudflare preview env can set `NEXT_PUBLIC_BACKEND_URL` if a staging backend exists `[ASSUMED]`.

### Pitfall 7: Bad URL crashes the client tree
**What goes wrong:** `new URL(url).hostname` (EventCard) throws on malformed input; after a refresh this unmounts the feed.
**How to avoid:** a small `safeHttpHost(url): string | null` with try/catch that also requires `http:`/`https:`; skip the link when null. Same idea as `VolunteerClient`'s `/^(https?:|mailto:)/i.test(url) ? url : ""` `[VERIFIED: src/components/ui/VolunteerClient.tsx:24]`.

### Pitfall 8: Sitemap made async too early
**What goes wrong:** `profile.test.tsx:91` and `volunteer-copy.test.ts:19` call `sitemap().map(...)` synchronously.
**How to avoid:** add `{ url: \`${BASE_URL}/work\`, priority: ... }` statically; Phase 20 makes it async for slugs.

## Code Examples

### Loader test (build fails closed)
```ts
// src/__tests__/work-build.test.ts
import { describe, it, expect, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import { loadActivitiesOrThrow, loadCampaignsOrThrow } from "@/lib/work-build";

const ok = (body: unknown) => vi.fn(() => Promise.resolve({ ok: true, status: 200, json: async () => body }));
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("build loaders fail closed (FEED-05)", () => {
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
  it("throws on empty campaigns", async () => {
    vi.stubGlobal("fetch", ok({ campaigns: [] }));
    await expect(loadCampaignsOrThrow()).rejects.toThrow();
  });
});
```
Page level, mirroring `profile.test.tsx:86` (`await expect(TeamMemberPage(...)).rejects.toThrow();`): `await expect(WorkPage()).rejects.toThrow()` and `await expect(Home()).rejects.toThrow()` with a failing `fetch` stub.

### Refresh test (copy `VolunteerClient.test.tsx` style)
```ts
// stub fetch, render <ActivityFeed initial={[A]} thumbnails={{}} campaignNames={{}} />, then:
await waitFor(() => expect(screen.getByText("New impact line")).toBeInTheDocument());
expect(screen.queryByText("Taken down impact line")).toBeNull(); // replace, not merge
```
Cases: non-empty → replace; `null` (reject / 503) → keep; `{ activities: [] }` → keep; only future-dated → keep; future item hidden, today item shown with `vi.setSystemTime(new Date("2026-12-06T23:30:00Z"))` (Brussels 7 Dec).

### Copy test (copy `volunteer-copy.test.ts`)
Filter `Object.entries(en)` by `"work."`, assert no `"—"`, assert `tWithLocale(code, key) === en[key]` for `fr, nl, de, uk`, assert `/work` appears once in `sitemap()`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Events: build fetch returns `[]` on failure | Work: build fetch throws | This milestone (FEED-05) | Backend outage blocks deploys (accepted, STATE.md) |
| Thumbnails keyed by date, merged on refresh | Keyed by slug, looked up from a build map | D-17 | Two events on one date can no longer collide |
| Local-midnight date parse | Noon-UTC anchor + `timeZone: "Europe/Brussels"` | D-18 | Same string on build and browser |
| Next 14 `fetch` cached by default | Next 15+/16 `auto no cache` (fetch once at build for static routes) | Next 15 | No stale fetch cache between builds unless `force-cache` |

**Deprecated/outdated:** `EventCard`'s `formatDate` and `isEventUpcoming` (local time); `EventTimeline`'s merge-by-date. Do not copy.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Wire names `tags`, `mediaLinks`, `legacyThumbnail` (camelCase) | Wire Contract G1 | Rename in `work.ts` types and card; small |
| A2 | Photo credit field `legacyThumbnailCredit` will be added, or the owner accepts dropping credits | G3 | Attribution lost on migrated photos |
| A3 | Importing a hooks module into a server page breaks the build | Pattern 3 | None if followed; hook lives in its own client-only module anyway |
| A4 | `public/work/` could conflict with `/work` routes | Pattern 5 | None; recommendation uses `public/work-thumbnails/` |
| A5 | Three-link nav overflows at 320/360px | Pitfall 3 | Preview-only cosmetic issue |
| A6 | Draft intro copy | Pattern 7 | User edits it (D-09) |
| A7 | Cloudflare Pages keeps the previous deployment live when a build fails | FEED-05 | From milestone research; if wrong, a failed build would still not deploy anything new |
| A8 | A staging backend URL may exist for previews | Pitfall 6 | Otherwise previews wait for Phase 18 on production |

## Open Questions

1. **Type list (G2).** What we know: Phase 18 proposes `event, advocacy, delivery, fundraising`; 19 D-04 gives different examples. Recommendation: site treats `type` as `string`, adds `work.type.*` keys for whatever list Phase 18 locks, falls back to the raw value.
2. **Legacy photo credit (G3).** What we know: all 6 current thumbnails have credits. Recommendation: ask the user; if yes, Phase 18 adds `legacy_thumbnail_credit` and the card renders `Photo: …` like EventCard.
3. **Execution order.** Phase 18 is unplanned and undeployed. Recommendation: Phase 19 TDD work (stubbed fetch) can proceed in parallel; preview verification waits for Phase 18 deploy plus SRC-10.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | build, tests | ✓ | v26.0.0 (ICU 78.3) | — |
| node_modules in this worktree | tests, build | ✗ | — | `npm ci` (lockfile present) |
| Backend `GET /activities`, `/campaigns` (prod) | build, refresh | ✗ (`/activities` → 404) | — | Local fixture server for smoke builds; preview waits for Phase 18 |
| Backend `/positions` (prod) | — | ✓ (200) | — | — |
| sharp | thumbnails | in lockfile (0.35.3) | — | Thumbnails skipped if import fails (existing behaviour) |

**Missing dependencies with no fallback:** deployed Phase 18 routes, for preview verification only.
**Missing dependencies with fallback:** `node_modules` (`npm ci`); backend for local builds (fixture server).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.5, jsdom, @testing-library/react 16, jest-dom matchers |
| Config file | `vitest.config.ts` (includes `src/**/*.test.{ts,tsx}`, `src/**/*.spec.{ts,tsx}`; `@` alias) |
| Quick run command | `npx vitest run src/__tests__/work` (matches all `work*` test files) |
| Full suite command | `npm test && npm run typecheck && npm run lint` |
| Build smoke | see below |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FEED-01 | Newest first; card shows date, title, impact (headline when present), type, place, campaign name | unit + component | `npx vitest run src/__tests__/work.test.ts src/__tests__/ActivityFeed.test.tsx` | ❌ Wave 0 |
| FEED-01 | Date string equals sheet date in any host zone | unit | `npx vitest run src/__tests__/work.test.ts` (optionally `TZ=Pacific/Kiritimati npx vitest run src/__tests__/work.test.ts`) | ❌ Wave 0 |
| FEED-02 | Refresh replaces list (new item appears, removed item disappears) | component | `npx vitest run src/__tests__/ActivityFeed.test.tsx` | ❌ Wave 0 |
| FEED-03 | Future-dated hidden at build and on refresh, Brussels date | unit + component | `npx vitest run src/__tests__/work.test.ts src/__tests__/ActivityFeed.test.tsx` | ❌ Wave 0 |
| FEED-04 | Nav "Our work" → `/work`; `/work` once in sitemap | unit | `npx vitest run src/__tests__/work-copy.test.ts src/__tests__/components.test.tsx` | ❌ Wave 0 (components.test.tsx exists, add case) |
| FEED-05 | Loaders and pages reject on null / 503 / empty / nothing visible; refresh failure keeps list | unit + component | `npx vitest run src/__tests__/work-build.test.ts src/__tests__/work-page.test.tsx src/__tests__/ActivityFeed.test.tsx` | ❌ Wave 0 |
| FEED-05 | `next build` exits non-zero with backend down | smoke (manual/CI) | `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:9 npm run build; test $? -ne 0` | n/a |
| FEED-06 | Homepage shows 3 newest with dates/badges and "See all our work" → `/work`; refreshes | component | `npx vitest run src/__tests__/LatestWork.test.tsx src/__tests__/about.test.tsx` | ❌ Wave 0 |
| D-11 | `work.*` keys: no em dash, other locales fall back to English | unit | `npx vitest run src/__tests__/work-copy.test.ts` | ❌ Wave 0 |

**Build smoke (success path) without Phase 18:** run a fixture server, e.g. `node -e 'require("http").createServer((q,r)=>{r.setHeader("content-type","application/json");r.end(q.url.startsWith("/campaigns")?JSON.stringify({campaigns:[{slug:"r4u",name:"Run for Ukraine 2026"}]}):JSON.stringify({activities:[{slug:"a",date:"2026-01-15",title:"T",type:"event",place:null,impact:null,campaign:"r4u",partners:[],sourceUrl:null,tags:[],mediaLinks:[],legacyThumbnail:null}]}))}).listen(4010)' &` then `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:4010 npm run build && test -f out/work.html`. Note the URL gets inlined into that local client bundle; don't deploy it.

### Sampling Rate
- **Per task commit:** quick run command (the files the task touches)
- **Per wave merge:** full suite command
- **Phase gate:** full suite green, both build smokes (fail and success), then preview checks (success criteria 1 to 4, 320/360px nav) before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `npm ci` in the worktree
- [ ] `src/__tests__/work.test.ts`: `formatActivityDate`, `brusselsToday`, `visibleActivities`, fetchers (null vs list, envelope check)
- [ ] `src/__tests__/work-build.test.ts`: with `vi.mock("server-only", () => ({}))`
- [ ] `src/__tests__/work-page.test.tsx`, `ActivityFeed.test.tsx`, `LatestWork.test.tsx`, `work-copy.test.ts`
- [ ] Update `about.test.tsx` and `copy-sweep.test.tsx` to `await Home()` with a fetch stub (and `vi.mock("server-only")`)
- [ ] Shared fixture builder `makeActivity(overrides)` (pattern from `events-page.spec.tsx` `makeEvent`), local to each test file (no shared fixtures module exists)

## Security Domain

`security_enforcement` is absent from `.planning/config.json`, so enabled.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Public read-only data |
| V3 Session Management | no | — |
| V4 Access Control | no | Publish/OPSEC gating is backend (Phase 18) |
| V5 Input Validation / Output Encoding | yes | Backend validates; site renders text through React (escaped), no `dangerouslySetInnerHTML`, no Markdown on cards; `href` only for `^https?://` |
| V6 Cryptography | no | — |
| V12 Files and Resources | yes | Thumbnail file path built only from slugs matching `^[a-z0-9]+(-[a-z0-9]+)*$` |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| `javascript:` or malformed URL in source/media link | Tampering / XSS | Backend http(s) check (SRC-09, D-18) + site scheme check before rendering `href` |
| Path traversal via slug in thumbnail filename | Tampering | Slug regex check before `path.join`; write only under `public/work-thumbnails/` |
| Visitor IP leaked to third-party image host | Information disclosure (GDPR) | Never render `legacyThumbnail`; serve only build-resized copies |
| Takedown not effective | Information disclosure (OPSEC) | Replace-on-refresh (D-17) with `cache: "no-store"`; residual delay = backend max-age 60 s + drive API 5 min cache (runbook, Phase 22) |
| Empty/partial deploy during outage | Denial of service (integrity of public face) | Fail-closed loaders (FEED-05) |
| Reverse tabnabbing on external links | Tampering | `target="_blank" rel="noopener noreferrer"` (EventCard convention) |

## Sources

### Primary (HIGH confidence)
- Repo code read this session: `src/lib/events-server.ts`, `src/lib/events.ts`, `src/lib/volunteer.ts`, `src/components/ui/EventTimeline.tsx`, `EventCard.tsx`, `VolunteerClient.tsx`, `src/app/events/page.tsx`, `src/app/page.tsx`, `src/app/volunteer/page.tsx`, `src/app/sitemap.ts`, `src/components/layout/Nav.tsx` + `.module.css`, `src/locales/index.ts`, `types.ts`, `en.ts`, `nl.ts`, `next.config.ts`, `vitest.config.ts`, `vitest.setup.ts`, `.gitignore`, `package.json`, `package-lock.json`, tests (`volunteer-page`, `VolunteerClient`, `volunteer-copy`, `events-page.spec`, `events`, `copy-sweep`, `about`, `components`, `nav-css`, `redirects`, `profile`)
- Next 16.3.0 bundled docs: `docs/01-app/02-guides/static-exports.md`, `docs/01-app/03-api-reference/04-functions/fetch.md`
- Local probes: `next build --webpack` (throwing loader, memo per worker), Node `Intl` under four host zones
- Planning: 19-CONTEXT, 18-CONTEXT, 18-RESEARCH (wire shapes lines 294-319), milestone ARCHITECTURE, FEATURES, PITFALLS

### Secondary (MEDIUM confidence)
- Live checks: events Apps Script API (credits, hosts), `api.european-resolve.org` route status, production thumbnail URL

### Tertiary (LOW confidence)
- None used for recommendations beyond the Assumptions Log

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (nothing new; versions from lockfile)
- Architecture: HIGH (existing patterns + build probe)
- Wire contract: MEDIUM (Phase 18 not planned; gaps G1 to G5)
- Pitfalls: HIGH (found in code and tests)

**Research date:** 2026-12-07
**Valid until:** until Phase 18 is planned (re-check the wire contract then); otherwise 30 days
