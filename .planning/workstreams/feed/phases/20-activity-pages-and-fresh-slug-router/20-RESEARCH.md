# Phase 20: Activity pages and fresh-slug router - Research

**Researched:** 2026-12-14
**Domain:** Next.js 16.3 static export on Cloudflare Pages: per-activity SSG pages, client router on a nested `404.html`, safe Markdown body, link-preview metadata, RSS, sitemap
**Confidence:** HIGH for code integration, Markdown safety, metadata merging and RSS mechanics (read the code and library source this session). MEDIUM for Cloudflare serving the nested `404.html` (official docs only; the wave 0 preview check is the proof and cannot be run from this session).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

Carried forward (not re-asked):
- Test-first: `workflow.tdd_mode` is on and the user passed `--tdd`, so plan behaviour tasks as `type: tdd` (failing test first).
- Wave 0 is the Cloudflare preview check from todo `work-404-router-spike`: `/work/not-built` is served `work/404.html` while built `/work/<slug>` pages keep their own HTML. A local Next 16.3 export already emits `out/work/404.html` with no postbuild copy (research ARCHITECTURE.md). The router UI is planned only after the preview check passes.
- Backend contract (phase 18): `GET /activities/:slug` returns only `slug`, `title`, `date`, `category`, `impact`, `summary`, `campaign` and `body` (18 D-24, 19 D-31). `body` is Markdown, or `null` when there is no `<slug>.docx` (18 D-07). Place, partners, tags, source link, media links and "our role" never reach the browser. `404` for unknown or unpublished slugs; `503` when the document can't be read (18 D-08), never an empty body. Image nodes are already stripped, alt text kept (18 D-09). Preview origins are allowed by CORS (18 D-10).
- Site patterns (phase 19): build-time loaders fail closed (throw), browser refresh degrades; `t()` keys under `work.*`, English UI, no `LanguageSwitcher` (19 D-11); dates as "5 December 2026" via `Intl.DateTimeFormat("en-GB", …, timeZone: "Europe/Brussels")` (19 D-18); cards link to `/work/<slug>`, with a plain `<a>` for slugs newer than the build (19 D-10); "today or earlier" filter (19 D-19).
- Body rendering: one shared server-compatible component built on the `react-markdown` already used in `src/components/ui/VolunteerClient.tsx`, with an element allowlist and the `http(s)`/`mailto` URL filter, used identically at build and in the browser. No `rehype-raw`, no `dangerouslySetInnerHTML`. `remark-gfm` added for tables (research SUMMARY, resolved disagreement 1).
- No photos in v1.3 (19 D-25, 18 D-26): every activity shows the date tile, with no photo and no photo credit. Photos are parked for v1.4 (IMG-01 to IMG-04). `og:image` stays the site default. Phase 22's D-06 to D-08 (legacy photos at the top of `/work/<slug>`) are superseded and are not inputs to this phase.
- The written feedback wins over the Figma frames where they differ (user, 2026-12-14). The frames still show role, address, partners, tags, links, photos and filter chips; none of those appear on the activity page.

Page layout (ACTP-01):
- **D-01:** The impact line is a large serif lead paragraph directly under the H1 title. When an activity has no impact line, there is no lead.
- **D-02 (amended 2026-12-14):** Meta line `Date · Category`, then the campaign name as plain text when the activity belongs to a campaign (phase 21 turns it into a link, CAMP-03). No place and no partners: they never reach the browser.
- **D-02a (new):** The date tile is the phase 19 component at size L (Figma "Tile/Day L", 160 px day), stacked above the H1. Figma has no activity-page frame, so stacking is the decision and the exact outer dimensions, padding and line height stay `FIGMA-OPEN`. Same accessibility rule as 19 D-25a: the date is read once. On the fresh-slug page the tile appears once the date is known.
- **D-03 (amended 2026-12-14):** Order of the article: breadcrumbs (Home > Our work > title) → date tile L → H1 → impact lead (when filled) → meta line and campaign name → body (D-05) → Share row. No photo or photo credit, no media links, no tags, no source link.
- **D-04 (superseded):** Source link labelled with its host. Dropped: the source link never reaches the browser.
- **D-05 (amended 2026-12-14):** With a `.docx` the page shows its full text and no summary. When `body` is `null` it shows the activity's `summary` as plain text instead, paragraphs split on blank lines, never Markdown. With neither, no body section and no placeholder.
- **D-21 (user, 2026-12-14):** Typography carry-over. Phase 19's Figma-locked styles (ActivityMeta 13px/500, category badge 12px/600, DateTile month and year 15px/600, `.allLink` weight 600) and the site Breadcrumbs (14px) carry over unchanged to `/work/<slug>` as documented exceptions. Only the roles phase 20 owns are subject to the size and weight limits: Display 44/28px, Heading 22/18px, Body 16px, weights 400 and 700, plus the tile-day numeral as a graphic exception.

Share links (ACTP-05):
- **D-06:** Targets, in this order: WhatsApp, LinkedIn, Facebook, Bluesky, Email, Copy link. No Telegram, no X.
- **D-07 (amended):** A row of icons labelled "Share", the last element of the article. Plain intent URLs; no SDKs, no third-party scripts, no cookies.
- **D-08:** Prefilled text is the activity title plus the page URL. Email: subject = title, body = title + URL.
- **D-09:** Icons reuse `public/icons/`; a matching `whatsapp.png` is added in the same style. Copy link is a small client component; without JS it degrades to nothing broken.

Fresh-slug fallback and refresh (ACTP-03):
- **D-10 (amended):** While loading, the fallback shows the page skeleton (breadcrumbs, tile-sized placeholder, placeholder bars for title and lead).
- **D-11:** Once loaded, a fresh activity looks identical to a pre-built one (same component). No "just published" note.
- **D-12:** Unknown slug (backend `404`): "We couldn't find this activity." plus a "See all our work" link to `/work`; breadcrumbs stay. The fallback page carries `noindex`.
- **D-13:** Backend down or timed out (`503`, network error): show baked-in content when there is any; when there is none (always the case on the fallback page), show a distinct message with a "Try again" button and a link to `/work`. Never claim the activity doesn't exist.
- **D-14:** Pre-built `/work/<slug>` pages also refresh from `GET /activities/:slug` on load. Success replaces the content. A failed refresh keeps the baked-in content silently. This deliberately trades "0 KB client JS on pre-built pages" for freshness (about 50 KB gzip body renderer on every activity page).
- **D-15:** If that refresh returns `404`, the pre-built page hides its content and shows the not-found state of D-12. Crawlers and link previews still see the baked HTML until the nightly rebuild.

Link previews (ACTP-02):
- **D-16:** The site default link-preview image lives at the placeholder path `public/og/default.png`. Phase 20 wires metadata to that path; a separate agent prepares the image (`20-OG-IMAGE-HANDOVER.md`). The image must exist before phase 22's merge.
- **D-17:** The default image applies site-wide: the root layout gets `openGraph` (and `metadataBase`) with the default image; pages that set their own image (Run for Ukraine hub, volunteer) keep theirs.
- **D-18:** `<title>` is `<Activity title> | European Resolve`; `og:title` is the activity title alone; `og:description` and meta description are the impact line, else the `summary`, else the title. Absolute URLs and a canonical on every activity page.

RSS (FEED-07):
- **D-19:** `/work/feed.xml` lists every published activity (no cap, same "today or earlier" filter as the feed): title, link to `/work/<slug>`, date, and as the description the impact line, else the `summary`, else the title. No full body.
- **D-20:** Autodiscovery `<link rel="alternate" type="application/rss+xml">` on `/work` and on every activity page.

### Claude's Discretion
- Exact dimensions of date tile L and the spacing around it (D-02a), within the phase 19 tile tokens.
- Exact body element allowlist (headings, lists, links, tables, blockquote, emphasis), heading remap (`h1` in a body becomes `h2` so the page keeps one H1), whether external links open in a new tab. Volunteer descriptions keep their narrower allowlist; the shared module may expose both.
- Whether future-dated slugs get pages: default to the same "today or earlier" rule as the feed (no pre-built page; the fallback applies the filter too). Flag it in the plan.
- Component and file names, skeleton styling, exact copy strings (all through `t()` `work.*` keys, no em dashes), fetch timeouts, how the RSS file is generated in a static export (route handler with `dynamic = "force-static"` or a build step).
- Test structure under TDD: XSS fixtures, same output at build and in the browser, metadata tests in the style of `src/__tests__/volunteer-page.test.tsx`, router state tests (loading, found, 404, 503 + retry), refresh-404 hides a pre-built page.

### Deferred Ideas (OUT OF SCOPE)
- Telegram share target: considered and declined for now.
- Per-activity link-preview images (1200x630): v1.4 (IMG-03).
- Full body in RSS items: not chosen; the impact line is the summary.
- Photos and photo credit on activity pages: v1.4 (IMG-01 to IMG-04).
- Site search.
- Not in this phase: campaign pages, the campaign link on activity pages (CAMP-03) and JSON-LD (ACTP-06), all phase 21; `/events` redirects and migration (phase 22); photos (v1.4).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ACTP-01 | `/work/<slug>` shows title, date, impact line, body, breadcrumbs (place, partners, source link superseded by CONTEXT, 2026-12-14) | `ActivityArticle` shared by both render paths; `fetchActivity` wire shape (verified live); summary fallback; Page Layout in 20-UI-SPEC |
| ACTP-02 | Link preview: title, impact line, site default image, absolute URLs, canonical | `generateMetadata` recipe; Next replaces (does not merge) `openGraph` per segment, so every page that sets `openGraph` must set `images` itself (Pitfall 1) |
| ACTP-03 | Fresh slug served by fallback; unknown slug shows not-found; fallback not indexed | `src/app/work/404/page.tsx` -> `out/work/404.html`; `WorkRouter` state machine; `robots: { index: false }`; wave 0 preview check |
| ACTP-04 | Body renders headings, lists, links, tables; raw HTML and non-`http(s)`/`mailto` links never rendered, same rules at build and in browser | Shared `ActivityBody` on react-markdown 10.1.0 + remark-gfm 4.0.1; `allowedElements` runs before `components` (read in library source), so the `h1` remap needs `h1` allowed |
| ACTP-05 | Plain share links, no third-party scripts or cookies | `ShareLinks` + `CopyLinkButton`; intent URLs from UI-SPEC; canonical URL, never `location.href` |
| ACTP-07 | Every pre-built `/work/<slug>` page is in the sitemap | `sitemap.ts` becomes async over `loadActivitiesOrThrow()`; two existing tests call it synchronously and must be updated |
| FEED-07 | RSS at `/work/feed.xml` | `src/app/work/feed.xml/route.ts` with `dynamic = "force-static"` emits `out/work/feed.xml` (Next docs); hand-built RSS 2.0 with an XML escaper |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Static export (`output: "export"`), Cloudflare Pages; no server runtime; redirects only via `public/_redirects` (this phase adds none).
- Every push to `main` deploys: all phase 20 work stays on the feature branch `ZioHimself/feed`, verified on a Cloudflare preview.
- CSS Modules + design tokens only (no Tailwind, no CSS-in-JS); co-located `Component.module.css`; camelCase classes; no barrel files; named exports for components (default exports only for pages).
- TypeScript strict; Prettier defaults; semicolons; double quotes; arrow functions preferred; `import type` for types; `@/` alias.
- Graceful degradation in the browser, fail closed at build (phase 19 pattern).
- Accessibility: skip link exists; `aria-label` on nav landmarks; focus ring amber 2px/2px offset; `alt` on images; `prefers-reduced-motion` respected.
- English copy only this phase; no em dash in user-facing copy; Ukrainian register rules apply only when keys are later translated.
- Tests: vitest + jsdom + Testing Library; `@/` alias in `vitest.config.ts`.
- GSD workflow enforcement: file changes go through GSD commands (this research is run from `/gsd-plan-phase`).

## Summary

The phase is mostly assembly of parts that already exist: `react-markdown@10.1.0` (installed), the phase 19 `DateTile`/`ActivityMeta`/`Breadcrumbs`, the `fetchWithTimeout` + `T | null` fetch pattern in `src/lib/work.ts`, the fail-closed loaders in `src/lib/work-build.ts`, and the `team/[slug]` page as the SSG template. The single new dependency is `remark-gfm@4.0.1` (legitimacy `OK`). The backend contract was checked against the live API today: `GET /activities/kyiv-street-action` returns `{"activity":{…,"body":null}}` with `cache-control: public, max-age=60` and CORS reflecting the production origin.

Three findings change how the plan should be shaped. (1) Next replaces, not merges, `openGraph` and `twitter` per segment, so D-17's root-layout default image does not reach any page that defines its own `openGraph` (`/work`, `/volunteer`, every activity page). Each of those must carry `images` itself, and `volunteer-page.test.tsx:106` currently asserts the opposite. (2) Making `sitemap.ts` async breaks two existing tests that call it synchronously (`profile.test.tsx` and `volunteer-copy.test.ts`), and `work-copy.test.ts` pins "exactly the nine work.* keys", so every new `work.*` key needs that test updated in the same task. (3) `scripts/work-build-smoke.mjs` serves only `/activities` and `/campaigns`; the fixture server has no `/activities/:slug`, so the fixture build would fail closed on the first activity page until the script is extended. That script is also the best home for the local half of wave 0 and for the "built output is correct" checks (og tags, `out/work/404.html`, `feed.xml`, sitemap).

The Cloudflare half of wave 0 (nearest `404.html` served for `/work/not-built`, built slugs unaffected, router can read `location.pathname`) cannot be proven from here. Official docs state the nearest-`404.html` rule; the HTTP status for a nested 404 is not stated on the page, only shown by example. Treat it as a human-gated checkpoint on the branch preview before any router UI is planned.

**Primary recommendation:** Build `ActivityArticle` (pure, server-safe, no hooks) as the single renderer; wrap it in one client `ActivityPage` (pre-built, D-14/D-15 refresh) and one client `WorkRouter` (fresh slug, D-10 to D-13) that share a `fetchActivity()` returning `ok | not_found | unavailable`; put the Markdown policy in one shared module; give every metadata producer explicit `images`; extend the build smoke script to prove the exported files.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Activity page HTML (baked, SEO, link-preview tags) | CDN / Static (build-time SSG) | API / Backend (data source at build) | Crawlers and link scrapers do not run JS; tags must be in the baked HTML (ACTP-02) |
| Slug list for `generateStaticParams`, sitemap, RSS | Build (Frontend Server, build-time only) | API / Backend | Same fail-closed loader (`loadActivitiesOrThrow`) so the three outputs cannot disagree |
| Body Markdown rendering and URL filtering | Browser / Client and Build (same module) | none | One allowlist module used in both places; the browser needs it for refresh and fresh slugs |
| Fresh-slug resolution | Browser / Client | API / Backend (`GET /activities/:slug`) | Static host has no server logic; Cloudflare serves `work/404.html` and the browser does the rest |
| Takedown on a pre-built page (D-15) | Browser / Client | API / Backend (returns 404) | Crawlers keep seeing baked HTML until the nightly rebuild (accepted) |
| Share intent URLs | CDN / Static (links in HTML) | Browser (Copy link only) | No SDKs; links work without JS |
| RSS feed | Build (route handler `force-static`) | API / Backend | Static file in `out/` |
| Slug validation before fetching | Browser / Client | API / Backend (authoritative) | The router receives arbitrary paths; reject early, backend revalidates |
| Publish gate (opsec, published flag, unpublished = 404) | API / Backend | none | The site never sees unpublished rows |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.3.0 installed (`^16.2.6`) | App Router, `output: "export"`, `generateStaticParams`, Metadata API, `force-static` route handlers | Already the framework [VERIFIED: node_modules/next/package.json:3 `"version": "16.3.0"`] |
| react / react-dom | 19.2.6 | UI; `cache()` available for request-level memoisation | [VERIFIED: node_modules/react/package.json:7] [VERIFIED: `node -e` printed `typeof R.cache` = function] |
| react-markdown | 10.1.0 (installed) | Markdown to React elements, no HTML string, no `dangerouslySetInnerHTML` | Already shipped in `VolunteerClient.tsx`; allowlist + `urlTransform` is the sanitiser [VERIFIED: node_modules/react-markdown/package.json:146] |
| remark-gfm | 4.0.1 (NEW) | GFM tables (Word tables), autolinks, strikethrough | The documented react-markdown plugin for tables; drive API emits GFM tables [VERIFIED: npm view remark-gfm version = 4.0.1, modified 2025-02-10; dependency on unified ^11 matches react-markdown 10] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest + jsdom + @testing-library/react | 4.1.5 / 29.1.1 / 16.3.2 | Unit and component tests | All behaviour tasks (TDD) [CITED: package.json devDependencies] |
| sharp | installed | Generating `public/icons/whatsapp-sig.png` (56x56, Paper background) from an SVG glyph in a one-off script | Only if the executor draws the icon; see Open Question 3 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-built RSS string | `feed` npm package | STACK.md ruled out any RSS library for v1.3; RSS 2.0 with five elements is 40 lines plus an escaper |
| `rehype-sanitize` / DOMPurify | allowlist + `urlTransform` | Redundant: react-markdown never builds an HTML string (STACK.md) |
| Root-layout-only default OG image | explicit `images` per page | Not an option: Next replaces `openGraph` wholesale (Pitfall 1) |

**Installation:**
```bash
npm install remark-gfm@^4.0.1
```

**Version verification:** `npm view remark-gfm version` returned `4.0.1`, `time.modified` 2025-02-10, no `postinstall` script. `react-markdown` latest on npm is `10.1.0` (matches installed).

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| remark-gfm | npm | latest 4.0.1 published 2025-02-10 (long-established package) | ~82.7M/wk | github.com/remarkjs/remark-gfm | OK | Approved |

`gsd-tools query package-legitimacy check --ecosystem npm remark-gfm` returned `"verdict": "OK"`, `"postinstall": null`, `"deprecated": false`. The name is documented in the react-markdown README as the table plugin (official docs), not only discovered by search.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
                       BUILD (next build, fails closed)
 GET /activities ──► loadActivitiesOrThrow() ──┬─► generateStaticParams  ─► /work/[slug] x N
 (visible = date <= today)                     ├─► sitemap.ts (async)    ─► out/sitemap.xml  (+ /work/<slug>)
                                               └─► feed.xml/route.ts     ─► out/work/feed.xml
 GET /activities/:slug ─► loadActivityOrThrow(slug)  (React cache(): page + generateMetadata share one call)
 GET /campaigns        ─► loadCampaignsOrThrow()     (campaign name for the meta line)
        │
        ▼
   out/work/<slug>.html   (baked ActivityPage: article HTML + og/twitter/canonical/RSS link)
   out/work/404.html      (static WorkRouter shell in Loading state, robots noindex)

                       SERVE (Cloudflare Pages)
 GET /work/<built>        ─► work/<built>.html ─► hydrate ─► ActivityPage effect:
                                                   fetchActivity(slug, no-store)
                                                     ok          ─► replace content in place (D-14)
                                                     not_found   ─► NotFound state, title/breadcrumbs change (D-15)
                                                     unavailable ─► keep baked content, show nothing
 GET /work/<not built>    ─► no file ─► nearest 404.html up the tree = work/404.html (HTTP 404, body = router)
                                      ─► WorkRouter effect: slugFromPathname(location.pathname)
                                           null (bad path, "404", extra segment) ─► NotFound, no fetch
                                           slug ─► fetchActivity + fetchCampaigns (campaigns failure = no campaign line)
                                                     ok & date <= today ─► ActivityArticle (same as pre-built, D-11)
                                                     ok & future / not_found ─► NotFound (D-12)
                                                     unavailable ─► Unavailable + "Reload activity" (D-13) ─► Loading again
 GET /work/feed.xml       ─► static file
```

### Recommended Project Structure
```
src/
├── app/
│   ├── layout.tsx                    # MOD: metadataBase + site default openGraph/twitter (D-17)
│   ├── sitemap.ts                    # MOD: async, adds /work/<slug> (ACTP-07)
│   └── work/
│       ├── page.tsx                  # MOD: add images + RSS alternate (D-20, D-17)
│       ├── [slug]/page.tsx           # NEW: generateStaticParams, generateMetadata, page
│       ├── 404/page.tsx              # NEW: noindex shell + <WorkRouter labels=...>
│       └── feed.xml/route.ts         # NEW: force-static RSS
├── components/ui/
│   ├── ActivityArticle.tsx(+css)     # NEW: pure render of the found state (no hooks)
│   ├── ActivityBody.tsx(+css)        # NEW: react-markdown wrapper, shared policy
│   ├── ActivityPage.tsx              # NEW 'use client': baked content + refresh (D-14/15)
│   ├── WorkRouter.tsx                # NEW 'use client': fresh-slug state machine
│   ├── ActivityStates.tsx(+css)      # NEW: Skeleton, NotFound, Unavailable
│   ├── ShareLinks.tsx(+css)          # NEW: server-safe links
│   ├── CopyLinkButton.tsx            # NEW 'use client'
│   ├── DateTile.tsx(+css)            # MOD: size "l"
│   ├── ActivityMeta.tsx(+css)        # MOD: left-aligned variant
│   └── VolunteerClient.tsx           # MOD: import shared Markdown policy
├── lib/
│   ├── markdown.ts                   # NEW: urlTransform + element lists (shared, no React)
│   ├── work.ts                       # MOD: ActivityDetail, fetchActivity, slugFromPathname, isVisible
│   ├── work-build.ts                 # MOD: loadActivityOrThrow(slug)
│   ├── work-rss.ts                   # NEW: buildRss(), escapeXml() (pure, testable)
│   └── seo.ts                        # NEW: BASE_URL, OG_IMAGE, ogImages() shared by layout and pages
├── locales/types.ts, en.ts           # MOD: work.* keys (UI-SPEC copy table)
public/icons/whatsapp-sig.png         # NEW (56x56, Paper #f5f2eb background)
public/og/default.png                 # NOT this phase's artwork (handover); path only
scripts/work-build-smoke.mjs          # MOD: /activities/:slug fixtures + out/ assertions
```

### Pattern 1: Result type for the by-slug fetch (distinguishes the three UI outcomes)
**What:** `fetchActivity(slug, init)` never throws and returns `{ status: "ok", activity } | { status: "not_found" } | { status: "unavailable" }`. Only an HTTP 404 is `not_found`. Everything else (503, any non-2xx, network error, abort, non-JSON, wrong envelope or field types) is `unavailable`. This is what lets D-13 never claim the activity does not exist.
**When to use:** browser refresh, router, and (wrapped to throw) the build loader.
**Example:**
```typescript
// src/lib/work.ts (addition). Wire shape verified live 2026-12-14:
// {"activity":{"slug":"kyiv-street-action",...,"campaign":"charging-stations","body":null}}
export type ActivityDetail = Activity & { body: string | null };
export type ActivityResult =
  | { status: "ok"; activity: ActivityDetail }
  | { status: "not_found" }
  | { status: "unavailable" };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/; // same rule as the backend, plus "404" rejected

export const isRoutableSlug = (s: string): boolean => SLUG.test(s) && s !== "404";

export async function fetchActivity(
  slug: string,
  init: RequestInit = {},
): Promise<ActivityResult> {
  if (!isRoutableSlug(slug)) return { status: "not_found" }; // never reaches the network
  try {
    const res = await fetchWithTimeout(
      `${BACKEND_URL}/activities/${encodeURIComponent(slug)}`,
      init,
      API_TIMEOUT_MS,
    );
    if (res.status === 404) return { status: "not_found" };
    if (!res.ok) return { status: "unavailable" };
    const json: unknown = await res.json();
    const a = (json as { activity?: unknown } | null)?.activity;
    return isActivityDetail(a, slug)
      ? { status: "ok", activity: a }
      : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
```
`isActivityDetail` checks `typeof` for `slug === requested slug`, `title`, `date`, `category` (string), `impact`/`summary`/`campaign`/`body` (string or null). Build only the known fields into the returned object (never spread the response) so a backend regression cannot widen what the page holds.

### Pattern 2: Fail-closed per-slug build loader with one call per slug
**What:** `loadActivityOrThrow(slug)` wraps `fetchActivity`; anything but `ok` throws a message containing "Refusing to build" (same convention the smoke script greps). Wrap it in React `cache()` so `generateMetadata` and the page component (two separate calls per slug) hit the backend once. `cache()` is available from `react` here [VERIFIED: `typeof R.cache` = function].
**Why not rely on fetch memoisation:** `fetchWithTimeout` passes an `AbortController` `signal`; do not rely on framework fetch dedupe for requests that carry a signal. [ASSUMED: React/Next skip fetch dedupe when a signal is present; `cache()` makes this moot.]
**Example:**
```typescript
// src/lib/work-build.ts (addition)
import { cache } from "react";
export const loadActivityOrThrow = cache(async (slug: string): Promise<ActivityDetail> => {
  const r = await fetchActivity(slug);
  if (r.status !== "ok") {
    throw new Error(`work: GET /activities/${slug} ${r.status}. Refusing to build.`);
  }
  return r.activity;
});
```
Consequence to document for the runbook (phase 22): one unreadable `<slug>.docx` (backend 503, 18 D-08) now fails the whole build and every deploy, previous deployment stays live. That is the intended fail-closed outcome.

### Pattern 3: One article component, two stateful shells
**What:** `ActivityArticle` takes `{ activity, campaignName?, labels, shareUrl }` and renders breadcrumbs excluded (breadcrumbs belong to the shell because the not-found state drops the title crumb). It contains no hooks, so the baked HTML and the first client render are identical (hydration-safe: no `brusselsToday()` in render, same rule as `useFreshActivities`).
- `ActivityPage` (pre-built): `useState(initial)`; effect runs `fetchActivity(slug, { cache: "no-store" })` and `fetchCampaigns`; `ok` -> `setState(fresh)` (same element keys, no remount, scroll preserved); `not_found` -> gone state; `unavailable` -> nothing.
- `WorkRouter` (fresh): state `loading | found | not_found | unavailable`, plus an `attempt` counter for "Reload activity"; a stale-response guard (`let live = true` as in `useFreshActivities`, or compare attempt ids).
- A shared `NotFound`/`Unavailable` pair is used by both shells.

### Pattern 4: Reading the slug on the router page
**What:** Read `window.location.pathname` inside `useEffect` only. The HTML was prerendered for `/work/404`; `params` does not exist on that route and `usePathname()` risks CSR bailout/hydration mismatch in export. [CITED: .planning/workstreams/feed/research/ARCHITECTURE.md Pattern 3]
```typescript
// src/lib/work.ts
export function slugFromPathname(pathname: string): string | null {
  const m = /^\/work\/([^/]+?)\/?$/.exec(pathname); // one segment, one optional trailing slash
  if (!m) return null;
  let slug: string;
  try { slug = decodeURIComponent(m[1]); } catch { return null; }
  return isRoutableSlug(slug) ? slug : null; // "404", "a.b", "../x", "%2e%2e" all null
}
```
Cloudflare serves the nearest `404.html` for any unmatched path under `/work/`, including `/work/a/b`, `/work/x.png` and `/work/x/` [CITED: developers.cloudflare.com/pages/configuration/serving-pages/ "it will continue to look up the directory tree"]. `null` -> NotFound with no fetch.

### Pattern 5: Metadata for an activity page (D-18) with explicit images
```typescript
// src/app/work/[slug]/page.tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await loadActivityOrThrow(slug);
  const description = a.impact?.trim() || a.summary?.trim() || a.title;
  const url = `${BASE_URL}/work/${a.slug}`;
  return {
    title: `${a.title} | European Resolve`,
    description,
    alternates: {
      canonical: url,
      types: { "application/rss+xml": [{ url: `${BASE_URL}/work/feed.xml`, title: t("work.meta.title") }] },
    },
    openGraph: { title: a.title, description, url, siteName: "European Resolve",
                 type: "article", locale: "en_BE", images: ogImages(a.title) },
    twitter: { card: "summary_large_image", title: a.title, description, images: [OG_IMAGE_URL] },
  };
}
```
`alternates.types` accepts `string | URL | AlternateLinkDescriptor[]` (Next type, `AlternateURLs.types`) [VERIFIED: node_modules/next/dist/lib/metadata/types/alternative-urls-types.d.ts:17-18 `types?: { [types: string]: null | string | URL | AlternateLinkDescriptor[]; }`], so a `title` on the autodiscovery link is supported (descriptor shape `{ url, title }` is an [ASSUMED] reading of `AlternateLinkDescriptor`; confirm in the type file).

### Anti-Patterns to Avoid
- **Relying on the root layout for the default image.** Overwritten by any page-level `openGraph` (Pitfall 1).
- **`next/link` for slugs newer than the build.** Cards already use plain `<a>` (`activityHref`); keep that, and breadcrumbs use `<a>`.
- **`usePathname`/`useParams`/`useSearchParams` on the router page.** Use `window.location` in an effect.
- **Rendering `<title>` from a client component** to retitle the fallback: React 19 hoists it and can leave two `<title>` tags next to Next's. Set `document.title` in the effect.
- **Throwing in the browser fetch path** (breaks the degrade rule) or returning `[]`/`null` in the build path (breaks fail-closed).
- **Using `location.href` for share URLs.** Always `BASE_URL + /work/<slug>` (UI-SPEC).
- **Spreading the API response into component props.** Build the known eight fields explicitly.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Markdown to safe markup | a regex/HTML sanitiser, `dangerouslySetInnerHTML` | react-markdown `allowedElements` + `unwrapDisallowed` + `urlTransform` (+ remark-gfm) | The library builds React elements; raw HTML nodes never become DOM (read in `lib/index.js:359-409`) |
| GFM tables | pipe-table parser | `remarkPlugins={[remarkGfm]}` | Edge cases: alignment, escaped pipes |
| URL scheme safety | blocklist of `javascript:` | allowlist regex `/^(https?:\|mailto:)/i` returning `""`, and `components.a` that drops the `<a>` when `href` is empty | Existing, tested pattern in `VolunteerClient.tsx` |
| Date formatting / "today" in Brussels | custom date maths | `formatActivityDate`, `dateParts`, `brusselsToday`, `visibleActivities` in `src/lib/work.ts` | Already tested; avoids the WebKit/Node month-name hydration mismatch |
| Fetch with timeout | new helper | `fetchWithTimeout` in `src/lib/work.ts` | Exists |
| Campaign name lookup | new map logic | `campaignNames`, `campaignName` (`Object.hasOwn`), `useFreshCampaignNames` | Prototype-key safe already |
| Template substitution | `String.replace` with `$` patterns | `fillTemplate` | Function replacer, safe with `$&` in names |
| Share SDKs | Facebook/LinkedIn/WhatsApp widgets | Plain intent URLs (UI-SPEC) | Third-party scripts and cookies are out of scope (D-07) |
| XML escaping for RSS | inline `.replace` chains scattered in the route | one `escapeXml()` in `work-rss.ts` that escapes `& < > " '` and strips C0 control characters (XML 1.0 forbids them) | Sheet text is staff-typed; a stray control character makes the whole feed invalid |
| RSS date | manual weekday/month tables | `new Date(\`${date}T12:00:00Z\`).toUTCString()` | Valid RFC 822-style date; noon UTC never shifts the calendar day (same reason as `anchor()` in `work.ts`) |

**Key insight:** every risky behaviour in this phase (HTML safety, slug safety, date logic, XML safety) is already solved by one shared function somewhere. The failure mode is a second, slightly different implementation on the build path vs the browser path (Pitfall 1 of the milestone research).

## Common Pitfalls

### Pitfall 1: The site-wide default OG image only reaches pages that define no `openGraph`
**What goes wrong:** D-17 puts `openGraph.images` in the root layout. Pages with their own `openGraph` (`/work`, `/volunteer`, every activity page) silently lose it.
**Why it happens:** "Metadata objects exported from multiple segments in the same route are shallowly merged … nested fields such as openGraph and robots … are overwritten by the last segment to define them." [CITED: nextjs.org/docs/app/api-reference/functions/generate-metadata, "Merging"]. The docs example ends "Note the absence of openGraph.d[escription]".
**How to avoid:** One `src/lib/seo.ts` exporting `BASE_URL`, `OG_IMAGE_URL` (`https://european-resolve.org/og/default.png`) and an `ogImages(alt)` helper. The layout, `/work`, `/volunteer` and `generateMetadata` for activities all use it. Add `twitter.images` and `card: "summary_large_image"` wherever an image is set. Update `volunteer-page.test.tsx:106` (`expect(metadata.openGraph).not.toHaveProperty("images");`) when /volunteer gets the default image, or explicitly leave /volunteer alone and record that D-17 is applied to the layout, `/work` and activity pages only (planner decision, see Open Question 1).
**Warning signs:** built `out/work/<slug>.html` has `og:title` but no `og:image`.

### Pitfall 2: Existing tests that break (plan these in the same tasks)
**What goes wrong:** Three existing suites fail the moment the matching production change lands.
- `src/__tests__/work-copy.test.ts`: "has exactly the nine work.* keys" compares `Object.keys(EXPECTED)` to every `work.*` key in `en`. Each new key (share, notFound, unavailable, reload, loading, tableLabel, breadcrumbHome, meta strings) must be added to `EXPECTED` with its verbatim copy and the em-dash check keeps guarding them.
- `src/__tests__/profile.test.tsx` lines 90-113: `const urls = sitemap().map((e) => e.url);` at describe time and `expect(urls).toHaveLength(8);`. With an async sitemap it must `await` inside `beforeAll`/`it`, stub `fetch`, and `vi.mock("server-only", () => ({}))`; the count becomes `8 + N` for N fixture activities.
- `src/__tests__/volunteer-copy.test.ts` line 19: `sitemap().map(...)` synchronously. Same fix.
**How to avoid:** the sitemap task owns all three test edits. Keep `/work` listed exactly once (existing assertion).

### Pitfall 3: The build smoke fixture has no `/activities/:slug`
**What goes wrong:** `scripts/work-build-smoke.mjs` `startFixtureServer` answers only `bodies = { "/activities": …, "/campaigns": … }` and returns 404 for everything else. Once `generateStaticParams` exists, `loadActivityOrThrow("fixture-1")` gets a 404 and the build (correctly) refuses; the `pass` mode would fail.
**How to avoid:** add a handler for `/activities/<slug>` returning `{ activity: { …, body } }` (include one body with a table, a heading, and a `javascript:` link; one `body: null`; leave `fixture-future` answering 200 too, since the real backend does not date-filter), and extend the checks: `out/work/fixture-1.html` exists with absolute `og:image` and canonical; `out/work/fixture-future.html` does not exist; `out/work/404.html` exists and contains `noindex`; `out/work/feed.xml` lists seven items and not the future one; `out/sitemap.xml` contains `/work/fixture-1` and not `/work/404`. [VERIFIED: scripts/work-build-smoke.mjs:34-51 `const bodies = { "/activities": { activities }, "/campaigns": { campaigns } };`]

### Pitfall 4: `allowedElements` runs before `components`, so remapping `h1` needs `h1` allowed
**What goes wrong:** An allowlist of `h2,h3,h4` (as written in UI-SPEC "after the remap") removes Word "Heading 1" (`#`) entirely instead of remapping it, and `unwrapDisallowed` turns it into loose text.
**Why it happens:** In `post()` the `visit(tree, transform)` pass removes elements whose `node.tagName` is not in `allowedElements`; only then `toJsxRuntime(tree, { components })` maps names. [VERIFIED: node_modules/react-markdown/lib/index.js:346-356 and 388-393, `let remove = allowedElements ? !allowedElements.includes(node.tagName) …`]
**How to avoid:** `allowedElements` includes `h1` to `h6`; `components` maps `h1 -> h2`, `h2 -> h3`, `h3..h6 -> h4`. Test: `# A`, `## B`, `### C`, `#### D` render `h2,h3,h4,h4` and the page still has one `h1`.

### Pitfall 5: Nested 404 router edge cases (everything under `/work/` lands there)
**What goes wrong:** `/work/a/b`, `/work/foo.png`, `/work/foo/`, `/work/%2e%2e`, `/work/404` all serve the router. Naive code fetches `/activities/a/b` or hangs on "Loading".
**How to avoid:** `slugFromPathname` above; `null` shows NotFound without a network call. Router state starts as Loading in the static HTML (no flash of "not found"). `/work/404` itself answers 200 (it is a real route) so it must be `noindex` and absent from the sitemap. Cloudflare redirects `/work/404.html` to `/work/404` (extension-less) [CITED: Cloudflare serving-pages "`/contact.html` will be redirected to `/contact`"]. In `next dev`, a slug missing from `generateStaticParams` is an error with `output: "export"`, so the fresh-slug path cannot be exercised through dev; test it with Testing Library (set `window.history.pushState({}, "", "/work/some-slug")`) and on the preview.

### Pitfall 6: Hydration mismatch on activity pages
**What goes wrong:** `ActivityPage` is a client component whose HTML is prerendered at build and hydrated in the browser. Anything time- or locale-dependent in render mismatches.
**How to avoid:** render only from props and the fixed `en-GB` Brussels formatter (`formatActivityDate`, long month only; see the comment in `work.ts` about "Sep" vs "Sept"). Read `brusselsToday()` only in the effect. Copy link and the clipboard check render only after an effect sets `canCopy`.

### Pitfall 7: Stale browser cache on the by-slug refresh
**What goes wrong:** The backend sends `cache-control: public, max-age=60` for 200 responses [VERIFIED: live curl 2026-12-14, `cache-control: public, max-age=60`]. A reload within 60 s can show the previous body, and a takedown within the window would not show.
**How to avoid:** pass `{ cache: "no-store" }` for browser calls, as `useFreshActivities` already does (asserted by `work-refresh.test.tsx`). Build calls pass no init.

### Pitfall 8: Link-preview traps (PITFALLS.md 7 applied)
- All URLs absolute (`https://european-resolve.org/...`); canonical without trailing slash, matching Cloudflare's pretty URLs.
- The image file does not exist yet: `public/og/default.png` is absent from `public/og/` (only `run-for-ukraine-2026.png`) [VERIFIED: `ls public/og`]. Do not write a test that requires the file; test the path string. Add a pre-merge gate to phase 22 (the file must exist). Previews on the branch will reference the production origin and 404 until merge (UI-SPEC Open item 6 for share URLs applies equally to `og:image`).
- Scrapers cache failed scrapes (Facebook, LinkedIn): fresh slugs served by the 404 router return HTTP 404 and no tags, so a link shared before the nightly rebuild gets no preview. Document for editors (runbook, phase 22).
- Impact lines are one sentence per the content guide, but nothing enforces a length. Trim to a safe length for `description` only if the planner wants a guard (Open Question 4).

### Pitfall 9: `whatsapp-sig.png` and the immutable cache header
`public/_headers` sets `Cache-Control: public, max-age=31536000, immutable` for `/icons/*-sig.png`. [VERIFIED: public/_headers lines `/icons/*-sig.png` / `  Cache-Control: public, max-age=31536000, immutable`.] A corrected `whatsapp-sig.png` later will not refresh for returning visitors. Get the icon right the first time, or version the filename on change.

### Pitfall 10: RSS served from a static file
Route handlers in a static export produce a file named by the route folder (`app/data.json/route.ts` -> `data.json`) [CITED: nextjs.org/docs/app/guides/static-exports "Route Handlers"], so `src/app/work/feed.xml/route.ts` -> `out/work/feed.xml`. The `Content-Type` set on the `Response` is not stored in a static file; Cloudflare chooses the type from the extension. [ASSUMED: `.xml` is served as `application/xml` or `text/xml`; confirm with `curl -I` on the preview.] The static `feed.xml` segment wins over `[slug]`, and the slug regex excludes `.`, so there is no collision with an activity.

### Pitfall 11: Sitemap and static params must come from the same list
`generateStaticParams`, `sitemap.ts`, and `feed.xml` must all call `loadActivitiesOrThrow()` (already visible-filtered). Do not reimplement the date filter in the sitemap.

## Code Examples

### Shared Markdown policy (moved out of `VolunteerClient.tsx`)
```typescript
// src/lib/markdown.ts (no React import: pure data and one function)
export const VOLUNTEER_ELEMENTS = ["p", "ul", "ol", "li", "strong", "em", "a"] as const; // verbatim from VolunteerClient.tsx:13-21

export const ACTIVITY_ELEMENTS = [
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "a", "strong", "em",
  "blockquote", "hr", "br", "table", "thead", "tbody", "tr", "th", "td",
] as const; // h1..h6 allowed so the remap in ActivityBody can run (Pitfall 4)

// Verbatim from VolunteerClient.tsx:23-25
export function urlTransform(url: string): string {
  return /^(https?:|mailto:)/i.test(url) ? url : "";
}
```
```tsx
// src/components/ui/ActivityBody.tsx  (NO "use client": usable from server and client trees)
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ACTIVITY_ELEMENTS, urlTransform } from "@/lib/markdown";

export const ActivityBody = ({ markdown, tableLabel }: { markdown: string; tableLabel: string }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    allowedElements={[...ACTIVITY_ELEMENTS]}
    unwrapDisallowed
    urlTransform={urlTransform}
    components={{
      h1: ({ children }) => <h2>{children}</h2>,
      h2: ({ children }) => <h3>{children}</h3>,
      h3: ({ children }) => <h4>{children}</h4>,
      h4: ({ children }) => <h4>{children}</h4>,
      h5: ({ children }) => <h4>{children}</h4>,
      h6: ({ children }) => <h4>{children}</h4>,
      a: ({ href, children }) => (href ? <a href={href}>{children}</a> : <>{children}</>),
      table: ({ children }) => (
        <div role="region" aria-label={tableLabel} tabIndex={0}><table>{children}</table></div>
      ),
    }}
  >
    {markdown}
  </ReactMarkdown>
);
```
Source: pattern from `PositionDescription` in `src/components/ui/VolunteerClient.tsx` (read this session) plus the react-markdown `allowedElements`/`components` order verified in `lib/index.js`. Both `PositionDescription` and `ActivityBody` import `urlTransform` from the one module; the existing `VolunteerClient.test.tsx` must stay green.

### Share URLs (D-06 to D-08, UI-SPEC)
```typescript
// src/components/ui/ShareLinks.tsx (pure helper, unit-testable)
export function shareTargets(title: string, url: string) {
  const e = encodeURIComponent;
  const text = `${title} ${url}`;
  return [
    { key: "whatsapp", href: `https://wa.me/?text=${e(text)}`, external: true },
    { key: "linkedin", href: `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}`, external: true },
    { key: "facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`, external: true },
    { key: "bluesky", href: `https://bsky.app/intent/compose?text=${e(text)}`, external: true },
    { key: "email", href: `mailto:?subject=${e(title)}&body=${e(`${title}\n\n${url}`)}`, external: false },
  ] as const; // Copy link is the sixth, client-only
}
```
URL formats are from `20-UI-SPEC.md` (Share row); third-party endpoints can change, so include them in the human UAT list (open each once from the preview).

### RSS route
```typescript
// src/app/work/feed.xml/route.ts
import { loadActivitiesOrThrow } from "@/lib/work-build";
import { buildRss } from "@/lib/work-rss";
export const dynamic = "force-static";
export async function GET() {
  const items = await loadActivitiesOrThrow(); // newest first, today or earlier
  return new Response(buildRss(items), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
```
`buildRss` emits `<rss version="2.0" xmlns:atom=...>`, channel title `t("work.meta.title")`, link `${BASE_URL}/work`, description `t("work.listIntro")`, `atom:link rel="self"`, `lastBuildDate` = newest item date (deterministic), and per item `title`, `link`, `guid isPermaLink="true"`, `pubDate`, `description` (impact, else summary, else title).

### Async sitemap
```typescript
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const activities = await loadActivitiesOrThrow();
  return [
    /* existing static entries unchanged */,
    ...activities.map((a) => ({ url: `${BASE_URL}/work/${a.slug}`, lastModified: a.date, priority: 0.7 })),
  ];
}
```

### Router state test setup (existing conventions)
```typescript
// pathname for the router: jsdom supports same-origin pushState
window.history.pushState({}, "", "/work/fresh-slug");
vi.stubGlobal("fetch", vi.fn(async (url: string) => /* by url: /activities/fresh-slug, /campaigns */));
render(<WorkRouter labels={labels} />);
await screen.findByRole("heading", { level: 1, name: "Fresh title" });
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `pages/` + `getStaticPaths` fallback `blocking` | App Router `generateStaticParams` + `output: "export"`; unbuilt paths need a host-level 404 handler | Next 13+ | The nested `404.html` router replaces ISR fallback |
| `params` as a plain object | `params: Promise<...>` | Next 15+ | Pages and `generateMetadata` `await params` (team page already does) |
| Fetch dedupe across `generateMetadata` and page | explicit `cache()` for non-fetch or signal-carrying work | React 19 | Use `cache()` around `loadActivityOrThrow` |

**Deprecated/outdated:** `rehype-raw`, DOMPurify, and `dangerouslySetInnerHTML` are explicitly not used (STACK.md "What NOT to Use").

## Runtime State Inventory

Not a rename/refactor/migration phase. None of the five categories applies: no stored data is renamed, no live-service config, OS registration or secret changes, and no stale build artifacts carry an old name. One adjacent note: the stale local `out/` and `.next/` directories can break `npm run typecheck`; `scripts/work-build-smoke.mjs` already cleans them in `finally`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | build, tests | yes | v26.0.0 locally (CI uses 24) | none needed |
| npm | `npm install remark-gfm`, scripts | yes | 11.12.1 | none |
| Production backend `api.european-resolve.org` | build, smoke against real data | yes | `GET /activities` 200 in 0.95 s; one published activity `kyiv-street-action` (2026-11-02, `body: null`, campaign `charging-stations`) | fixture server in `scripts/work-build-smoke.mjs` |
| curl | wave 0 matrix | yes | /usr/bin/curl | none |
| gh | PR/preview lookup | yes | /opt/homebrew/bin/gh | none |
| Cloudflare Pages branch preview | wave 0 (nearest 404, status, content-type of feed.xml) | not testable from here | by precedent `https://ziohimself-volunteer-form.european-resolve.pages.dev` for branch `ZioHimself/volunteer-form` (12-03-SUMMARY) | human-verify checkpoint; branch alias for this branch is [ASSUMED] `ziohimself-feed.european-resolve.pages.dev` |
| wrangler | local emulation of Pages `404.html` handling | not installed | `npx wrangler pages dev out` was the earlier-research suggestion (.planning/research/PITFALLS.md:138) | optional; the preview is the real proof |

**Missing dependencies with no fallback:** none for planning; the preview check is a human gate.
**Missing dependencies with fallback:** wrangler (optional).

### Wave 0 (from todo `work-404-router-spike`) as a concrete matrix
Build a minimal `src/app/work/404/page.tsx` (client effect writing `location.pathname` into the DOM, `noindex`) and `src/app/work/[slug]/page.tsx`, push the branch, then on the preview:
```bash
P=https://<branch-alias>.european-resolve.pages.dev
curl -sI $P/work/kyiv-street-action        # 200, the baked page (production backend has this slug today)
curl -sI $P/work/not-built-yet             # 404 status AND body is work/404.html (look for the router marker)
curl -s  $P/work/not-built-yet | grep -c "<router marker>"
curl -sI $P/work/not-built-yet/            # trailing slash: still the router?
curl -sI $P/work/a/b                       # nested path: router (slugFromPathname -> null)
curl -sI $P/work/404                       # 200 (real route), must be noindex
curl -sI $P/work/feed.xml                  # after the RSS task: note the content-type
curl -sI $P/nonexistent-top-level          # root 404.html, not the router
```
Then open `$P/work/not-built-yet` in a browser and confirm the marker shows `/work/not-built-yet` (item 3: client reads `location.pathname`). Record the observed status and content-type in the wave 0 summary. If `/work/not-built-yet` returns 200 or the root 404, the router design falls back to the postbuild-copy option in PITFALLS.md and the router plans change.

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.5, jsdom 29.1.1, @testing-library/react 16.3.2, jest-dom matchers (`vitest.setup.ts`) |
| Config file | `vitest.config.ts` (`@vitejs/plugin-react`, `environment: "jsdom"`, include `src/**/*.test.{ts,tsx}` and `*.spec.*`, alias `@` -> `./src`) |
| Quick run command | `npx vitest run src/__tests__/<file>` |
| Full suite command | `npm test` (`vitest run`), plus `npm run typecheck` and `npm run lint` |
| Build proof | `node scripts/work-build-smoke.mjs pass` and `... fail` (full `next build` against a fixture server; cleans `.next` and `out`) |

Existing conventions to follow (read this session): server pages are tested by `render(await Page())` with `vi.mock("server-only", () => ({}))` and a URL-routed `fetch` stub (`work-page.test.tsx`); only `Date` is faked (`vi.useFakeTimers({ toFake: ["Date"] })`) so `waitFor` and the abort timer keep running; `next/link` is mocked to an `<a>` where used; CSS contracts are asserted by reading the `.module.css` file and checking for substrings (`work CSS contract` block); copy is pinned in `work-copy.test.ts`.

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ACTP-01 | Article order: breadcrumbs, tile, one H1, lead only when impact, meta, campaign name only when mapped, body, Share last; no place/partners/source | component | `npx vitest run src/__tests__/activity-article.test.tsx` | Wave 0 |
| ACTP-01 | `body: null` + summary renders paragraphs split on blank lines, never Markdown; neither renders no body element | component | same file | Wave 0 |
| ACTP-01 | `DateTile size="l"` renders aria-hidden tile; CSS has 25rem, 3 / 2, 10rem, below-30rem rule | component + css contract | `npx vitest run src/__tests__/components.test.tsx` (extend) | exists, extend |
| ACTP-02 | `generateMetadata`: title `X | European Resolve`, `og:title` X, description impact > summary > title, absolute canonical/url/image, `summary_large_image`, RSS alternate | unit | `npx vitest run src/__tests__/activity-page.test.tsx` | Wave 0 |
| ACTP-02 | Root layout exports `metadataBase` and default `openGraph.images`; `/work` and activity pages carry their own `images` (shallow-merge guard) | unit | `npx vitest run src/__tests__/seo.test.ts` | Wave 0 |
| ACTP-02 | Built `out/work/<slug>.html` has absolute og:image and canonical | build smoke | `node scripts/work-build-smoke.mjs pass` | exists, extend |
| ACTP-03 | `slugFromPathname` table (valid, trailing slash, `404`, `a/b`, `a.b`, `%2e%2e`, empty) | unit | `npx vitest run src/__tests__/work-lib.test.ts` (extend) | exists, extend |
| ACTP-03 | Router states: loading (aria-busy, status text), found (identical article), 404, future-dated = not found, 503 + Reload returns to loading then found, focus moves to H1 after reload, no fetch for bad path | component | `npx vitest run src/__tests__/work-router.test.tsx` | Wave 0 |
| ACTP-03 | Fallback page metadata `robots` has `index: false`; built `out/work/404.html` exists and contains noindex | unit + build smoke | `work-router.test.tsx`; smoke | Wave 0 |
| ACTP-03 | Cloudflare serves `work/404.html` for unbuilt slug, status, built pages unaffected | manual preview | curl matrix above | manual-only (hosted behaviour) |
| ACTP-03 / D-14 / D-15 | Pre-built page: baked content visible immediately; refresh `ok` replaces in place; `unavailable` keeps baked silently; `not_found` shows not-found state, title and breadcrumb change | component | `npx vitest run src/__tests__/activity-refresh.test.tsx` | Wave 0 |
| ACTP-04 | XSS fixtures: `<script>`, `<img onerror>`, `[x](javascript:...)`, `[x](data:...)`, `[x](vbscript:...)`, uppercase `JaVaScRiPt:` render no `<script>`, no `on*` attribute, no `javascript:`/`data:` href; link text kept | unit | `npx vitest run src/__tests__/activity-body.test.tsx` | Wave 0 |
| ACTP-04 | Tables wrapped in focusable labelled region; headings remapped (`#` -> h2, `##` -> h3, `###`+ -> h4); lists, blockquote, hr | unit | same file | Wave 0 |
| ACTP-04 | Same markdown gives identical markup via `renderToStaticMarkup` and Testing Library `render` (parity build vs browser) | unit | same file | Wave 0 |
| ACTP-04 | No `dangerouslySetInnerHTML` and no `rehype-raw` anywhere in `src/` or `package.json` | source grep test | `npx vitest run src/__tests__/activity-body.test.tsx` | Wave 0 |
| ACTP-04 | Volunteer descriptions keep the narrow allowlist | regression | `npx vitest run src/__tests__/VolunteerClient.test.tsx` | exists |
| ACTP-05 | `shareTargets`: order, exact URL formats, `encodeURIComponent` of title with `&`, `#`, newline, quotes; canonical URL, not `location.href`; external links `target=_blank rel="noopener noreferrer"`; Email in place | unit | `npx vitest run src/__tests__/share-links.test.tsx` | Wave 0 |
| ACTP-05 | Copy link: absent without `navigator.clipboard`; success status "Link copied" then clears after 3 s; failure message; focus stays | component (fake timers for `setTimeout`) | same file | Wave 0 |
| ACTP-07 | Async sitemap lists every visible `/work/<slug>`, excludes future-dated, excludes `/work/404`, `/work` exactly once | unit | `npx vitest run src/__tests__/profile.test.tsx` and `volunteer-copy.test.ts` (both updated) | exists, update |
| FEED-07 | RSS parses as XML (jsdom `DOMParser`, no `parsererror`), one item per visible activity, newest first, description fallback order, escapes `& < > "`, strips control chars, absolute links | unit | `npx vitest run src/__tests__/work-rss.test.ts` | Wave 0 |
| FEED-07 | `out/work/feed.xml` exists, excludes future activity | build smoke | `node scripts/work-build-smoke.mjs pass` | extend |
| copy | New `work.*` keys pinned verbatim, no em dash, English fallback in other locales | unit | `npx vitest run src/__tests__/work-copy.test.ts` (update EXPECTED) | exists, update |
| fail-closed | A 404/503 for any slug in the list refuses the build ("Refusing to build") | unit + smoke | `work-lib.test.ts` / `work-build.test.ts`; `node scripts/work-build-smoke.mjs fail` | exists, extend |

### Sampling Rate
- **Per task commit:** the single vitest file(s) the task touches (`npx vitest run <file>`), plus `npm run typecheck` when types change.
- **Per wave merge:** `npm test`, `npm run lint`, `npm run typecheck`.
- **Phase gate:** full suite green; `node scripts/work-build-smoke.mjs pass` and `fail` both PASS; preview curl matrix recorded; visual checks from UI-SPEC "UI Considerations" backstop rows (320px and 1280px, 200-character URL, 300-character impact) done by a human on the preview before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `src/__tests__/activity-body.test.tsx`: ACTP-04 (XSS fixtures, remap, tables, parity, source greps)
- [ ] `src/__tests__/activity-article.test.tsx`: ACTP-01
- [ ] `src/__tests__/activity-page.test.tsx`: ACTP-02 metadata, `generateStaticParams`, page render with stubbed fetch
- [ ] `src/__tests__/activity-refresh.test.tsx`: D-14 / D-15
- [ ] `src/__tests__/work-router.test.tsx`: ACTP-03 states
- [ ] `src/__tests__/share-links.test.tsx`: ACTP-05
- [ ] `src/__tests__/work-rss.test.ts`: FEED-07
- [ ] `src/__tests__/seo.test.ts`: layout `metadataBase`, default image, shallow-merge guard
- [ ] Update `work-copy.test.ts` EXPECTED, `profile.test.tsx` and `volunteer-copy.test.ts` (async sitemap), `volunteer-page.test.tsx:106` (if /volunteer gets the default image), `components.test.tsx` (tile L)
- [ ] Extend `scripts/work-build-smoke.mjs` (fixture `/activities/:slug`, out/ assertions)
- [ ] Framework install: `npm install remark-gfm@^4.0.1`. No other framework gaps; vitest, jsdom and Testing Library are installed.

## Security Domain

> `security_enforcement` is not set to false in `.planning/config.json`, so this section applies.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Public read-only pages, no accounts |
| V3 Session Management | no | No sessions or cookies (explicit requirement: no cookies on share) |
| V4 Access Control | yes (server side) | Backend returns 404 for unpublished slugs and withholds the non-public columns; the site only adds takedown-on-load (D-15) |
| V5 Input Validation | yes | Slug regex + `encodeURIComponent` before fetching; response field type checks (`isActivityDetail`); Markdown allowlist + `urlTransform`; `escapeXml` for RSS |
| V6 Cryptography | no | None (HTTPS only; no secrets on the site) |
| V14 Configuration | yes | No third-party scripts; `rel="noopener noreferrer"` on `_blank`; no `dangerouslySetInnerHTML` (source-grep test) |

### Known Threat Patterns for static Next.js + Markdown from a shared Drive

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Stored XSS via `.docx` (raw HTML, `javascript:`/`data:` links) | Tampering / Elevation | react-markdown without `rehype-raw`; `allowedElements` + `unwrapDisallowed`; `urlTransform` allowlist; identical module at build and in browser; fixture tests |
| Path traversal through the router (`/work/..%2f..`) | Tampering | `slugFromPathname` rejects anything but the slug pattern; `encodeURIComponent`; backend compares against parsed slugs only (activities.ts: "never put into a path") |
| XML injection / invalid feed from sheet text | Tampering / DoS | `escapeXml` + control-char strip; feed parsed in a test |
| Info disclosure of internal columns | Information disclosure | Backend maps eight known fields; the site builds objects field by field and never spreads the response |
| Link-preview poisoning / wrong preview | Spoofing | Absolute canonical and OG URLs from constants, not from `location` |
| Reverse tabnabbing on share links | Spoofing | `target="_blank" rel="noopener noreferrer"` |
| Takedown not taking effect | Repudiation / Disclosure | D-15 client takedown on load; documented delay until nightly rebuild for crawlers (runbook, phase 22) |
| Clickjacking / CSP | n/a | No CSP exists on the site today and none is introduced here (out of scope) |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Cloudflare returns HTTP 404 with the body of `work/404.html` for an unbuilt `/work/<slug>` (docs show the example `static/missing.js` -> `static/404.html` and say the nearest file is used; the status for a nested page is inferred) | Environment Availability, Pitfall 5 | If the status were 200 or the root 404 were served, the router design changes (postbuild copy, or a different mechanism). Wave 0 settles it. |
| A2 | React/Next skip fetch dedupe when a request carries an `AbortController` signal, so `cache()` is needed for the metadata/page double read | Pattern 2 | Low: `cache()` is harmless if dedupe already worked |
| A3 | Cloudflare serves `feed.xml` with an XML content type from the extension | Pitfall 10 | Some feed readers are strict about `Content-Type`; verify with `curl -I` on the preview |
| A4 | The branch preview alias is `ziohimself-feed.european-resolve.pages.dev` | Environment Availability | Only the curl host in wave 0; the user knows the real URL |
| A5 | `AlternateLinkDescriptor` accepts `{ url, title }`, so the RSS autodiscovery link can carry a title | Pattern 5 | If not, drop the title; the link still works |
| A6 | `react-dom/server` `renderToStaticMarkup` imports cleanly in vitest jsdom for the build/browser parity test | Validation Architecture | If it fails, compare `renderToString` from `react-dom/server.browser` or snapshot both paths from `render()`; test-tooling risk only |
| A7 | Third-party share endpoints (WhatsApp, LinkedIn, Facebook, Bluesky) still accept the URL formats in UI-SPEC | Code Examples | A dead link in the Share row; check once by hand on the preview |
| A8 | A published activity with a future `date` returned by a refresh should be treated as not found (consistent with the feed filter), on both the fallback and pre-built pages | Open Question 2 | Only matters for editors who change an already-published date into the future |
| A9 | `type: "article"` for `og:type` on activity pages is acceptable (existing pages use `website`) | Pattern 5 | Cosmetic; previews work with either |

## Open Questions

1. **Does D-17 reach `/work` and `/volunteer`?**
   - What we know: layout-level `openGraph` is overwritten by any page that defines its own (Next docs). `/work` and `/volunteer` define theirs without images; `volunteer-page.test.tsx:106` asserts `not.toHaveProperty("images")`.
   - What's unclear: whether "site-wide" in D-17 means these two pages must show the default image too.
   - Recommendation: yes, add the shared `ogImages()` to `/work` (RSS alternate is being added there anyway) and `/volunteer`, update the volunteer test. If the user wants minimum scope, apply to layout, `/work` and activity pages only, and record `/volunteer` as an exception.

2. **Future-dated activity returned by a refresh.**
   - What we know: the backend does not filter by date; the feed, sitemap and RSS do. UI-SPEC treats future-dated slugs as not found on the fallback.
   - What's unclear: whether a pre-built page whose refresh returns a future date should also show not found.
   - Recommendation: use one `isVisible(activity, today)` rule everywhere (fallback and pre-built refresh), flag it in the plan.

3. **WhatsApp icon production.** UI-SPEC wants `whatsapp-sig.png`, 56x56, opaque Paper (#f5f2eb), Resolve Black glyph, sized like the other `-sig` glyphs. No source for the glyph exists in the repo.
   - Recommendation: a small task that renders an SVG glyph with `sharp` into the PNG (same palette), reviewed visually next to `linkedin-sig.png`; no new package.

4. **Description length guard.** The content guide asks for one sentence but nothing enforces it. Decide whether `generateMetadata` clamps (for example 200 characters at a word boundary) or trusts the editors. The RSS item description and the lead clamp (3 lines, CSS) are unaffected.

5. **`og:type`.** `article` is proposed (A9); `website` keeps parity with the other pages. Planner's call, no requirement depends on it.

## Sources

### Primary (HIGH confidence)
- Repo files read this session: `src/lib/work.ts`, `src/lib/work-build.ts`, `src/lib/useFreshActivities.ts`, `src/app/work/page.tsx`, `src/app/sitemap.ts`, `src/app/layout.tsx`, `src/app/robots.ts`, `src/app/about/team/[slug]/page.tsx`, `src/app/volunteer/page.tsx`, `src/app/events/2026-run-for-ukraine/layout.tsx`, `src/components/ui/{DateTile,ActivityMeta,Breadcrumbs,ActivityRow,ActivityList,ActivityCard,VolunteerClient}.tsx`, `src/locales/{index,types,en}.ts`, `src/__tests__/{work-page,volunteer-page,work-refresh,work-copy,profile,volunteer-copy,copy-sweep}`, `scripts/work-build-smoke.mjs`, `public/_headers`, `public/_redirects`, `next.config.ts`, `package.json`, `vitest.config.ts`, `vitest.setup.ts`
- `backend/src/activities.ts` lines 26-36, 163-251 (wire types, 404/503 bodies, `{ activity: { ...activity, body } }`) and `backend/src/sheetRows.ts:123-124` (slug rule) read this session
- `node_modules/react-markdown/lib/index.js` lines 313-409 (order of `allowedElements`, `urlTransform`, `components`)
- Live backend probe, 2026-12-14: `GET /activities`, `GET /activities/kyiv-street-action` (200, `cache-control: public, max-age=60`, ACAO for the production origin)
- npm registry via `npm view` and `gsd-tools query package-legitimacy check`: remark-gfm 4.0.1 OK
- [Next.js generate-metadata, Merging](https://nextjs.org/docs/app/api-reference/functions/generate-metadata): nested `openGraph` is overwritten, not merged
- [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports): Route Handlers (`app/data.json/route.ts` -> `data.json`, `force-static`), unsupported features
- [Cloudflare Pages serving](https://developers.cloudflare.com/pages/configuration/serving-pages/): nearest `404.html` up the tree; `.html` redirects to extension-less; SPA fallback only without a top-level 404

### Secondary (MEDIUM confidence)
- `.planning/workstreams/feed/research/{ARCHITECTURE,STACK,PITFALLS,SUMMARY}.md`: local Next 16.3.0 export of `work/404/page.tsx`, bundle sizes (react-markdown + remark-gfm about 50.6 KB gzip), reserved slug 404
- `.planning/todos/pending/work-404-router-spike.md`, `.planning/notes/work-feed-architecture.md`
- `20-UI-SPEC.md` (approved design contract, share URL formats, state table, copy keys)

### Tertiary (LOW confidence)
- Third-party share endpoint formats (A7), Cloudflare content-type for `.xml` (A3), branch alias (A4)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, one new package verified, everything else installed and read.
- Architecture: HIGH for build-side and component split; MEDIUM for the Cloudflare nested-404 behaviour until wave 0.
- Pitfalls: HIGH for metadata merge, test breakage and smoke fixture (read the exact lines); MEDIUM for hosting-dependent items (RSS content type, status code).

**Research date:** 2026-12-14
**Valid until:** 2026-12-28 (Next and Cloudflare behaviours move; the wave 0 check supersedes the hosting assumptions)
