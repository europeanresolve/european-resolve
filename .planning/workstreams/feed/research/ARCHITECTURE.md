# Architecture Research

**Domain:** Impact-first "Our work" feed (activities + light campaigns) on an existing Next.js 16 static export, fed from Drive sheets/docx through the self-hosted Fastify backend
**Researched:** 2026-12-07
**Confidence:** HIGH for codebase integration and Next.js export behaviour (read the code, ran local Next 16.3.0 builds); MEDIUM for Cloudflare Pages serving behaviour (official docs plus production evidence in this repo; the nested 404 still needs one preview check)

## Standard Architecture

### System Overview

```
 Staff (Drive)                       Internal network                    Public
┌──────────────────────┐   WebDAV   ┌───────────────────────────┐
│ work.xlsx            │◄──────────►│ mailbox-org-drive-rest-api│  internal only, API key
│  ├ sheet activities  │            │  GET /v1/{m}/work.xlsx/{s}│  { name,rowCount,items,nextCursor }
│  └ sheet campaigns   │            │  GET /v1/{m}/<slug>.docx  │  { name, markdown }
│ activities/<slug>.docx            │  ETag + stale-if-error    │
└──────────────────────┘            └─────────────┬─────────────┘
                                                  │ Bearer key (backend holds it)
                                    ┌─────────────▼─────────────┐
                                    │ backend/ (Fastify, Docker)│  https://api.european-resolve.org
                                    │  GET /positions  (exists) │
                                    │  GET /activities     NEW  │  list, no bodies
                                    │  GET /activities/:slug NEW│  row + Markdown body
                                    │  GET /campaigns      NEW  │
                                    └──────┬─────────────┬──────┘
                       build time (server) │             │ run time (browser, CORS allow-list)
                ┌──────────────────────────▼──┐   ┌──────▼──────────────────────────┐
                │ Cloudflare Pages `next build`│   │ Browser                          │
                │  /work            (feed)     │   │  ActivityFeed refresh on /work   │
                │  /work/[slug]     (SSG+OG)   │   │  /work/404 router: fresh slugs   │
                │  /work/404        (router)   │   │  (Cloudflare serves work/404.html│
                │  /campaigns/[slug]           │   │   for unbuilt /work/<slug>)      │
                │  sitemap.xml                 │   └──────────────────────────────────┘
                └──────────────┬───────────────┘
                               │ out/ (only promoted if build succeeds)
                ┌──────────────▼───────────────┐      ┌──────────────────────────────┐
                │ Cloudflare Pages (prod=main) │◄─────│ Deploy hook (GitHub Actions   │
                │ public/_redirects            │ POST │ cron + workflow_dispatch)     │
                └──────────────────────────────┘      └──────────────────────────────┘
```

The storage API is internal-only and Cloudflare's build runners are on the public internet, so **every build-time and run-time read goes through the backend**. There is no option to call the drive API directly from `next build` without exposing it, and that would reintroduce the hidden-column leak the backend's column mapping exists to prevent (`.planning/notes/forms-backend-architecture.md`: "Storage API stays internal").

### Component Responsibilities

| Component | New / Modified | Responsibility | Implementation (copy from) |
|-----------|----------------|----------------|----------------------------|
| `backend/src/activities.ts` | NEW | `parseActivities(rows, log)`: map only known columns, validate slug/date, drop drafts, skip bad rows with a warning; `registerActivities(app, readers, allowed)` for `GET /activities` and `GET /activities/:slug` | `backend/src/positions.ts` (header normalisation, `readRequiredString`, `isValidDateOnly`, duplicate-key skip, 503 envelope, `cache-control: public, max-age=60`, `applyAllowedOriginCors`) |
| `backend/src/campaigns.ts` | NEW | `parseCampaigns`, `GET /campaigns` | same |
| `backend/src/services/storage.ts` | MODIFIED | add `readDocument(storage, path) → { name, markdown } \| null` (404 → null) next to `readSheet`; also assert `nextCursor === null` in `readSheet` so truncation fails loudly | existing `readSheet` |
| `backend/src/config.ts`, `app.ts`, `server.ts` | MODIFIED | env `ACTIVITIES_SHEET_PATH`, `CAMPAIGNS_SHEET_PATH`, `ACTIVITY_DOCS_PATH`; inject readers through `buildApp` opts like `readPositions` | existing `positionsPath` wiring |
| `src/lib/work.ts` | NEW (site) | wire types `Activity`, `ActivityDetail`, `Campaign`; `fetchActivities()`, `fetchActivity(slug)`, `fetchCampaigns()` returning `T \| null` (null = unavailable), envelope shape check | `src/lib/volunteer.ts` `fetchPositions` (null vs `[]` already distinguishes "unavailable" from "none") |
| `src/lib/work-build.ts` | NEW (site, `server-only`) | `loadActivitiesOrThrow()`, `loadCampaignsOrThrow()`: call the `work.ts` fetchers, throw on null or empty, memoise per worker | `src/lib/events-server.ts` (but fail closed, see Pattern 2) |
| `src/app/work/page.tsx` | NEW | pre-baked feed, passes `initialActivities` to client | `src/app/events/page.tsx` |
| `src/components/ui/ActivityFeed.tsx` | NEW (`'use client'`) | refresh on mount, replace state only when fresh list is non-empty | `EventTimeline.tsx` |
| `src/components/ui/ActivityCard.tsx` | NEW (server-safe) | plain-text card: date, title, impact line, place, campaign link | `EventCard.tsx` |
| `src/app/work/[slug]/page.tsx` | NEW | `generateStaticParams` + `generateMetadata` (OG) + body | `src/app/about/team/[slug]/page.tsx` |
| `src/components/ui/ActivityBody.tsx` | NEW | one Markdown renderer (react-markdown + remark-gfm, element allowlist, `urlTransform`), used by both the SSG page and the 404 router | `VolunteerClient.tsx` Markdown policy, moved to a shared module (see STACK.md) |
| `src/app/work/404/page.tsx` | NEW | client router for slugs created after the last build, `robots: noindex` | none (new pattern) |
| `src/app/campaigns/[slug]/page.tsx` | NEW | campaign header + results line + its activities (filtered from the same list) | `[slug]` pattern |
| `src/components/layout/Nav.tsx` | MODIFIED | "Events" → "Our work" `/work` | |
| `src/app/sitemap.ts` | MODIFIED | add `/work`, each `/work/<slug>`, each `/campaigns/<slug>` (async, uses `loadActivitiesOrThrow`) | |
| `src/app/events/2026-run-for-ukraine/**/page.tsx` (4 files) | MODIFIED | breadcrumb `href: "/events"` → `/work` (avoid a 301 hop), label key | |
| `public/_redirects` + `src/__tests__/redirects.test.ts` | MODIFIED | `/events` and `/events/` → `/work` 301; tests that no `/events` splat exists and the hub is not a source | existing guard tests |
| `src/app/events/page.tsx`, `page.module.css`, `EventTimeline`, `EventCard`, `src/lib/events*.ts`, `events.test.ts`, `events-page.spec.tsx` | DELETED at cutover | Apps Script source retired | |
| `.github/workflows/rebuild.yml` | NEW | `schedule` cron + `workflow_dispatch` → `curl -X POST "$CF_DEPLOY_HOOK"` | `ci.yml` |

Note on the existing `legacy-links.test.ts`: it guards `/#team` / `/#about` hash links only. The file that parses `_redirects` is `src/__tests__/redirects.test.ts`; that is the one to extend.

## Recommended Project Structure

```
backend/src/
├── activities.ts           # NEW parse + routes (GET /activities, /activities/:slug)
├── activities.test.ts      # NEW fixture rows: hidden column, draft, bad slug, dup slug, datetime cell
├── campaigns.ts            # NEW parse + route
├── campaigns.test.ts       # NEW
├── services/storage.ts     # MOD readDocument(), nextCursor assert
├── config.ts / app.ts / server.ts   # MOD env + injection
└── fixtures/               # sheet JSON + docx markdown fixtures

src/
├── lib/
│   ├── backend.ts          # NEW (optional, tiny): BACKEND_URL + fetchWithTimeout, 3rd copy otherwise
│   ├── work.ts             # NEW types + client-safe fetchers (T | null)
│   └── work-build.ts       # NEW server-only, fail-closed build loaders
├── app/
│   ├── work/
│   │   ├── page.tsx        # NEW feed
│   │   ├── page.module.css
│   │   ├── [slug]/page.tsx # NEW SSG activity page + OG
│   │   └── 404/page.tsx    # NEW fresh-slug router (exports out/work/404.html)
│   ├── campaigns/[slug]/page.tsx   # NEW
│   ├── events/2026-run-for-ukraine/ # UNCHANGED location, breadcrumbs MOD
│   └── events/page.tsx     # DELETED at cutover
└── components/ui/
    ├── ActivityFeed.tsx    # NEW client
    ├── ActivityCard.tsx    # NEW
    ├── ActivityBody.tsx    # NEW shared Markdown renderer
    └── WorkRouter.tsx      # NEW client part of /work/404
```

### Structure Rationale

- **`work.ts` vs `work-build.ts`:** the same split as `events.ts` / `events-server.ts`, but the split now encodes *failure policy*, not just "server-only imports": browser fetchers degrade (`null`), build loaders throw.
- **Campaign pages read the activities list**, not a per-campaign endpoint. One list, filtered by `campaign` slug, keeps the backend at three routes.
- **No shared types package.** `Position` is already duplicated in `backend/src/positions.ts` and `src/lib/volunteer.ts`; follow that (backend `npm` project is deliberately separate from the site build). A backend test that snapshots the response shape is enough to catch drift.

## Architectural Patterns

### Pattern 1: Raw → wire type lives in the backend; the site's wire type is its display type

**What:** `RawEvent`/`EventDisplay` existed because the Apps Script returned raw sheet rows and the site had to map them. With the backend as the trust boundary, the raw side is `unknown[]` sheet rows inside `backend/`, and `parseActivities` produces the public shape. The site does not re-parse; it checks the envelope (`Array.isArray(body.activities)`, as `fetchPositions` does) and renders.

**Shapes (recommended):**

```typescript
// backend/src/activities.ts (and copied into src/lib/work.ts)
export type Activity = {
  slug: string;            // explicit sheet column, ^[a-z0-9]+(-[a-z0-9]+)*$, unique, not "404"
  date: string;            // YYYY-MM-DD (accept ISO datetime cells, slice like positions' deadline)
  title: string;
  impact: string | null;   // the one-line impact: "4 stations delivered to units in Y"
  summary: string | null;  // card text, plain
  place: string | null;
  campaign: string | null; // campaign slug; unknown slug → null + log.warn
  hasBody: boolean;        // optional: lets the card decide whether to link "Read more"
};
export type ActivityDetail = Activity & { body: string | null }; // Markdown from <slug>.docx
export type Campaign = {
  slug: string;
  title: string;
  summary: string | null;
  results: string | null;  // text line from the campaigns sheet, e.g. "€X raised, N stations delivered"
};
// GET /activities        → { activities: Activity[] }   sorted date desc, published rows only
// GET /activities/:slug  → { activity: ActivityDetail } | 404 { error: "not_found" }
// GET /campaigns         → { campaigns: Campaign[] }
```

Column mapping rules (from `parsePositions`): normalise headers, require `slug`, `date`, `title`, and a `published` (or `status`) column; **never spread a row**, build the object field by field, so hidden internal columns cannot leak. Campaign results are a text column, not a sum over activities (avoids double counting; see PITFALLS 10).

**Trade-offs:** one place to validate, the site stays thin; the price is a copied type in two packages.

### Pattern 2: Fail-closed at build, degrade at run time

**What:** Two policies for the same fetch.

- **Build:** `loadActivitiesOrThrow()` throws if the backend is down, returns non-200, the envelope is wrong, or the list is empty. `next build` fails, Cloudflare Pages keeps the previous deployment live. Nothing is wiped.
- **Browser:** `ActivityFeed` and the 404 router swallow failures and keep pre-baked data (current `EventTimeline` behaviour: replace only when `fresh.length > 0`).

**Verified (local Next 16.3.0, Turbopack and webpack):** with `output: "export"`, a `[slug]` route whose `generateStaticParams()` returns `[]` fails the build: `Page "/work/[slug]" returned an empty array from "generateStaticParams()". With "output: export", at least one route must be generated.` (with or without `dynamicParams = false`). So the events-style "return `[]`" would not silently wipe `/work/<slug>`; it would break the build in a less readable way, and `/work` and `sitemap.xml` could still render empty if they were fetched separately. Make the throw explicit with a clear message, and don't rely on the accidental guard.

**Consequences to accept:**
- While the backend is down, *every* push to `main` fails to deploy (team page fixes included). This is the right default for a "credible public face". If it ever bites, the escape hatch is a one-line env check (`WORK_ALLOW_STALE_BUILD`), not built now.
- A legitimately empty published list also fails the build. After migrating the events history this cannot happen in practice.
- Campaigns: same constraint for `/campaigns/[slug]`. Run for Ukraine guarantees at least one.

**Example:**

```typescript
// src/lib/work-build.ts
import "server-only";
import { fetchActivities, type Activity } from "./work";

let cached: Promise<Activity[]> | undefined; // per build worker; Next runs several
export function loadActivitiesOrThrow(): Promise<Activity[]> {
  cached ??= fetchActivities().then((list) => {
    if (!list || list.length === 0) {
      throw new Error("work: backend returned no activities, refusing to deploy an empty feed");
    }
    return list;
  });
  return cached;
}
```

### Pattern 3: Pre-bake plus nested 404 router for fresh slugs

**What:** `/work/[slug]` is SSG for every slug known at build (real HTML, OG tags, SEO). A slug published after the last build has no file; Cloudflare Pages serves the nearest `404.html` up the tree, which is `out/work/404.html`, a small client page that reads `window.location.pathname`, calls `GET /activities/:slug`, and renders through the same `ActivityBody`. Not found → "not found" message. HTTP status stays 404 until the next rebuild (accepted trade-off in the decision note).

**Verified locally (Next 16.3.0, both bundlers):** `src/app/work/404/page.tsx` next to `src/app/work/[slug]/page.tsx` exports `out/work/404.html` alongside `out/work/<slug>.html` and the root `out/404.html`. Next does not reserve a nested `404` segment in the App Router, so no postbuild copy is needed. (Item 1 of todo `work-404-router-spike` is answered.)

**Cloudflare docs (MEDIUM):** "Pages will then attempt to find the closest 404 page … it will continue to look up the directory tree for a matching `404.html` file, ending in `/404.html`", example `/static/missing.js` returns 404 with `static/404.html`. A top-level `404.html` (we have one) disables SPA fallback, which is what we want. Still to verify on a preview: `/work/not-built` gets `work/404.html`, `/work/<built>` still gets its page.

**Implementation rules:**
- Read the slug from `window.location.pathname` inside `useEffect`, not from `params` (the page was built for the literal path `/work/404`). Hydrating Next HTML at a different URL already works in production: the root `404.html` is served for arbitrary URLs today.
- Validate the slug client-side with the same regex before fetching; reject `404`.
- The backend must reject `404` (and anything failing the regex) as a slug, otherwise a real activity would collide with the router page.
- `export const metadata = { robots: { index: false } }` on the router page; it is not in the sitemap.
- Feed cards for slugs that are *not* in the pre-built set (known only from the browser refresh) should use a plain `<a href>`, not `<Link>`: client navigation would request a missing RSC payload. Next falls back to a hard navigation in that case, but a plain anchor avoids depending on it.

**Rejected:** `/work/* /work#:splat` redirect. Cloudflare docs: "Redirects are always followed, regardless of whether or not an asset matches the incoming request", so it would shadow every pre-built page, and fragments never reach the server (every share previews as `/work`).

### Pattern 4: Slugs are data, not derived

**What:** `slug` is a required sheet column, typed by staff once. Never derive it from title (title edits would move the URL) or row number (sorting would). Backend validates format, uniqueness (second duplicate skipped with a warning, like duplicate position titles), and the reserved list. Body document is found by convention at `${ACTIVITY_DOCS_PATH}/<slug>.docx`; missing document → `body: null`, card only. The convention removes a free-text path column, so a cell can never point the backend at another mount (for example the forms folder).

**Renames:** policy is "never rename a published slug". If one must change, add a static `/work/<old> /work/<new> 301` line to `_redirects` (and rename the docx). The 2,000-static-rule budget is irrelevant at this scale. A "previous slugs" column is not worth building.

## Data Flow

### Build (Cloudflare Pages, push to `main`, preview branch, or deploy hook)

```
next build
 ├─ /work            → loadActivitiesOrThrow() → GET /activities → ActivityCard[] + ActivityFeed(initial)
 ├─ /work/[slug]     → generateStaticParams: loadActivitiesOrThrow().map(slug)
 │                     page + generateMetadata: GET /activities/:slug (N calls, drive API caches per file version)
 │                     → ActivityBody(markdown) server-rendered, OG title = title, description = impact ?? summary
 ├─ /work/404        → static shell, no fetch
 ├─ /campaigns/[slug]→ loadCampaignsOrThrow() + loadActivitiesOrThrow().filter(campaign === slug)
 └─ sitemap.xml      → same loaders
 any throw ─────────→ build fails → previous deployment stays live
```

Several pages fetch the same list; a per-worker memo keeps it to a handful of calls. A sheet edit mid-build can make pages disagree for one build; the next rebuild converges. Acceptable.

### Browser

```
/work            → pre-baked list → useEffect fetchActivities() → replace if non-empty (new items appear before rebuild)
/work/<built>    → static HTML, no fetch needed (optional refresh of body is not worth it)
/work/<fresh>    → Cloudflare serves work/404.html (HTTP 404) → WorkRouter → GET /activities/:slug → ActivityBody | "not found"
/campaigns/<s>   → static; may reuse ActivityFeed filtered by campaign for fresh items
```

CORS: browser calls carry `Origin: https://european-resolve.org`; preview deploy origins need `EXTRA_ALLOWED_ORIGINS` on the backend (same as the volunteer form). Build-time calls have no Origin and need nothing.

### Images (decide in requirements)

Drive API Markdown image links are root-relative to the **storage API** (`/v1/{mount}/{doc}/images/n.png`, `documentImageUrlBase` in the drive API's `src/content/images.ts`), which browsers and Cloudflare cannot reach, and they only exist when the drive API has `images.mount` configured. Two options:

1. **v1.3 text-only (recommended for the first pass):** backend strips image nodes from the Markdown (keep alt text as plain text), OG uses the site default image. Zero new routes.
2. **Images phase (deferrable):** backend adds `GET /activities/:slug/images/:file` (whitelist `^\d+\.(png|jpe?g|gif|webp)$`, proxy bytes with cache headers) and rewrites Markdown `src` to it; build downloads each image through that route, re-encodes with `sharp` (strips EXIF location, PITFALLS 6) into `public/work/<slug>/<n>.jpg` and rewrites to the local path; first image becomes the OG image. The browser router path uses the backend URL directly. Follows the existing `processEventThumbnails` approach (writing into `public/` during render; `public/events/` is gitignored, add `public/work/`).

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| mailbox-org-drive-rest-api | backend only, `readSheet` / new `readDocument`, Bearer key | Exposes hidden sheets/columns: map known columns only. `stale-if-error` hides Drive outages (good). Parse failure is a 500 (backend → 503 → build fails, good). Mammoth leaves some `w:vanish` hidden text visible: staff must not rely on hidden text in the docx. `nextCursor` exists in the sheet shape: assert null. |
| Cloudflare Pages build | public HTTPS to `api.european-resolve.org` | Backend must not IP-restrict Cloudflare build runners. `NEXT_PUBLIC_BACKEND_URL` already defaults to production; preview builds read production data (read-only, fine). |
| Cloudflare Pages serving | `_redirects`, nearest `404.html`, pretty URLs (`/work/x` → `work/x.html`) | Redirects run before assets. Top-most rule wins per source. Default code is 302, so always write 301 (already tested). |
| Cloudflare deploy hook | `POST` secret URL from a GitHub Actions `schedule` + `workflow_dispatch` | The repo is **public**: GitHub disables scheduled workflows after 60 days without repository activity. Add `workflow_dispatch` as the manual "publish now" button and note the 60-day rule in the runbook. Deploy hooks build regardless of watch-path settings. Keep the hook URL only in repo secrets (it is a write capability). |

### `_redirects` rules (cutover)

Add exactly:

```
# v1.3: the events timeline became Our work. No /events splat: the Run for Ukraine hub
# stays at /events/2026-run-for-ukraine/ and printed /r4u/:slug links point there.
/events /work 301
/events/ /work 301
```

- Order does not matter for correctness: both are static exact-path rules, and neither can match `/events/2026-run-for-ukraine`, its sub-pages, `/r4u/:slug`'s destination, or old `public/events/*.jpg` thumbnails. Only a splat (`/events/*`) or placeholder (`/events/:x`) could catch the hub; ban them in the test. Put the block after the `/r4u` rule to keep the file readable.
- Both forms are needed: Cloudflare docs do not say `/foo` matches `/foo/`, and this repo's own test records that "the trailing-slash form 404ed in production without its own rule".
- `/events.html` is redirected by Pages to `/events` first, then hits the rule.
- Extend `redirects.test.ts`: contains both lines; no source starting with `/events/` contains `*` or `:`; no source equals or prefixes `/events/2026-run-for-ukraine`; the existing "every rule is from/to/301", "no duplicate source", "same-origin destination" guards already apply.
- Delete `src/app/events/page.tsx` in the same change, so `/events` has no HTML of its own (the redirect would win anyway; deleting avoids a stale orphan in `out/`).

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| backend ↔ site | JSON over HTTPS, copied types | Site never sees sheet rows. Backend changes merge to `main` independently (site build ignores `backend/`), but must be **deployed and configured** before the site's production build, because the build now fails closed. |
| SSG page ↔ 404 router | same `ActivityBody`, same slug regex, same `fetchActivity` | One renderer, one allowlist: the two render paths cannot drift (PITFALLS 1). |
| feed ↔ campaign page | same `Activity[]`, filtered | No per-campaign endpoint. |
| backend startup | env vars | `server.ts` exits if `positionsPath` is unset. For the new paths, prefer a 503 from the route when unset over refusing to start, so a misconfigured deploy cannot take the volunteer form down with it. |

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Tens of activities (v1.3 reality) | As above. N+3 backend calls per build, drive API caches per file version (default TTL 300 s). |
| Hundreds | Build time grows linearly with docx reads; still fine. Consider paging the feed UI (client-side slice), not the API. |
| Thousands | Out of scope for an NGO site. Would need `nextCursor` paging in `readSheet` and an archive split. |

### Scaling Priorities

1. First "bottleneck" is human: rebuild cadence vs freshness. Nightly cron + manual dispatch covers it.
2. Second is per-build docx conversion time; the drive API's per-version cache already handles it.

## Anti-Patterns

### Anti-Pattern 1: Copying `fetchRawEvents()`'s `return []` into build code
**What people do:** reuse the graceful-degradation convention at build time.
**Why it's wrong:** an outage during a 03:00 cron rebuild deploys an empty feed and drops every shared page.
**Do this instead:** throw at build, degrade only in the browser (Pattern 2).

### Anti-Pattern 2: `/events/*` splat or `/work/*` fallback redirect
**What people do:** one splat to "catch everything old" or to route fresh slugs.
**Why it's wrong:** redirects beat assets on Cloudflare; it shadows the hub or every pre-built activity page.
**Do this instead:** two exact `/events` rules; nested `work/404.html` router.

### Anti-Pattern 3: Spreading sheet rows or passing drive Markdown through untouched
**What people do:** `{ ...row }` or forwarding image links as-is.
**Why it's wrong:** hidden internal columns leak; image links point at the internal storage API.
**Do this instead:** field-by-field mapping; strip or proxy images in the backend.

### Anti-Pattern 4: Derived or positional slugs
**What people do:** slugify the title or use the row index.
**Why it's wrong:** a typo fix or a sort moves the URL; printed and shared links break.
**Do this instead:** explicit `slug` column, validated, never renamed without a 301 line.

### Anti-Pattern 5: Moving the Run for Ukraine hub in this milestone
**Why it's wrong:** `/r4u/:slug` printed links and the hub's own sub-routes would need a redirect migration; decided as deferred.
**Do this instead:** campaign page `/campaigns/run-for-ukraine-2026` links *to* the hub; hub breadcrumbs point to `/work`.

## Suggested Build Order (phases from 18)

Release rule (same as v1.2): backend-only phases may merge to `main` as they finish; everything a visitor sees stays on a feature branch, verified on a Cloudflare preview, and lands in one merge at cutover.

| Phase | Name | Scope | Depends on | Merge |
|-------|------|-------|------------|-------|
| **18** | Activities and campaigns API | `backend/`: `activities.ts`, `campaigns.ts`, `readDocument`, `nextCursor` assert, env + injection, fixture tests (hidden column, draft, bad/duplicate/reserved slug, datetime cell, unknown campaign), image stripping. Drive API mount config for the work folder. Content policy columns (`published`, OPSEC check) agreed here. | drive API docx endpoint (shipped) | `main` + image deploy |
| **19** | `/work` feed | `work.ts`, `work-build.ts` (fail closed), `/work` page, `ActivityFeed`, `ActivityCard`, nav label, sitemap entry. Seed the sheet with a few real rows. | 18 deployed | feature branch |
| **20** | Activity pages and fresh-slug router | Wave 0: preview check of nested 404 (two curls + one browser load). Then `/work/[slug]` with `generateMetadata` (title, impact as description, canonical, OG), shared `ActivityBody` (react-markdown + remark-gfm, allowlist moved out of `VolunteerClient`), `/work/404` router, sitemap slugs. | 19 | feature branch |
| **21** | Campaign pages | `/campaigns/[slug]` with results line and filtered activities, campaign chip on cards, Run for Ukraine campaign row linking to the hub. | 18, 19 (20 for links) | feature branch |
| **22** | Cutover and rebuilds | Migrate event-sheet rows into the activities sheet (row-count diff; add impact lines where known); `_redirects` `/events` + `/events/` 301 and guard tests; hub breadcrumbs → `/work`; delete events page/components/libs/tests; `rebuild.yml` cron + dispatch with deploy-hook secret; runbook (rename policy, 60-day cron rule, "publish now"); single merge to `main`. | 19-21 | **the** merge to `main` |
| **23** (deferrable) | Activity images | backend image proxy route + Markdown rewrite, build download + `sharp` re-encode into `public/work/`, first image as OG image. Needs drive API `images.mount`. | 20, 22 | own preview + merge |

**Ordering rationale:**
- 18 first: every later phase consumes its DTOs, and the site build fails closed, so the backend must be live before any site phase can even build on a preview.
- 19 before 20: the feed establishes `work.ts`/`work-build.ts` and the fail-closed policy that pages and sitemap reuse.
- The 404 spike is wave 0 of 20, not its own phase: Next export output is already verified locally; only Cloudflare serving remains, a 15-minute preview check.
- 21 is small and independent of 20 except for links; it can run in parallel with 20 if two people work.
- 22 last because removing `/events` is only safe once `/work` holds the migrated history, and the deploy hook only matters once production reads the backend.
- 23 is separable: text-only cards and the default OG image are a complete product; images add a new public route and EXIF handling.

**Research flags:**
- Phase 20: run the preview check before planning the router UI (MEDIUM until done).
- Phase 22: content migration needs the owner's input (which rows get impact lines); not a technical research gap.
- Phase 23: needs a look at drive API `images.mount` deployment config and image sizes.
- Phases 18, 19, 21: standard patterns copied from positions/events; no further research.

## Sources

- Codebase (read directly, HIGH): `backend/src/positions.ts`, `backend/src/services/storage.ts`, `backend/src/app.ts`, `backend/src/config.ts`, `backend/src/server.ts`, `src/lib/events.ts`, `src/lib/events-server.ts`, `src/lib/volunteer.ts`, `src/app/events/page.tsx`, `src/components/ui/EventTimeline.tsx`, `src/app/about/team/[slug]/page.tsx`, `src/app/sitemap.ts`, `src/components/layout/Nav.tsx`, `public/_redirects`, `src/__tests__/redirects.test.ts`, `src/__tests__/legacy-links.test.ts`, `.gitignore`, `.planning/notes/work-feed-architecture.md`, `.planning/notes/forms-backend-architecture.md`, `.planning/todos/pending/work-404-router-spike.md`
- Drive API (read directly, HIGH): `mailbox-org-drive-rest-api/README.md` (response shapes, ETag, stale-if-error, hidden columns, images mount), `src/content/images.ts` (`documentImageUrlBase` → `/v1/{mount}/{path}/images`), `src/content/docx-read.ts`
- Local experiment (HIGH): minimal Next 16.3.0 app with `output: "export"`, built with Turbopack and webpack: `app/work/404/page.tsx` → `out/work/404.html`; empty `generateStaticParams()` fails the build.
- Cloudflare Pages docs (MEDIUM; GSD seam rates webfetch LOW, corroborated by repo production history): https://developers.cloudflare.com/pages/configuration/serving-pages/ (nearest 404.html, top-level 404 disables SPA fallback), https://developers.cloudflare.com/pages/configuration/redirects/ (top-most wins, redirects beat assets, splat semantics, 302 default, 2,000 static / 100 dynamic limit)
- Sibling research in this folder: STACK.md (react-markdown already installed, add remark-gfm), PITFALLS.md (fail-closed build, slug, images, OPSEC); this file is consistent with both.
