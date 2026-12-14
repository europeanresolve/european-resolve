# Phase 20: Activity pages and fresh-slug router - Context

**Gathered:** 2026-12-07
**Updated:** 2026-12-14 (homepage design A feedback, applied the way phases 18 and 19 applied it)
**Status:** Ready for planning

<domain>
## Phase Boundary

Every activity gets its own shareable page at `/work/<slug>`: pre-built for slugs known at build time, and rendered in the browser by a fallback at `src/app/work/404/page.tsx` (exported as `out/work/404.html`) for slugs published after the last build. The page renders the Markdown body safely, has correct link previews, plain share links, and appears in the sitemap. The phase also ships the RSS feed at `/work/feed.xml`.

Requirements: ACTP-01 to ACTP-05, ACTP-07, FEED-07 (`.planning/workstreams/feed/REQUIREMENTS.md`). Visitor-facing: stays on the feature branch, verified on a Cloudflare Pages preview, reaches `main` only in phase 22's single merge.

Not in this phase: campaign pages, the campaign link on activity pages (CAMP-03) and JSON-LD (ACTP-06), all phase 21; `/events` redirects and migration (phase 22); photos (v1.4).

**Supersedes the roadmap wording.** ACTP-01 and ROADMAP success criterion 1 still list "place, partners, source link". Since 2026-12-14 those fields never reach the browser (19 D-31, 18 D-24), so the page shows what D-02 to D-05 below say. Reword ACTP-01 and the criterion when the roadmap is next edited; until then this file wins.

</domain>

<decisions>
## Implementation Decisions

### Carried forward (not re-asked)
- Test-first: `workflow.tdd_mode` is on and the user passed `--tdd`, so plan behaviour tasks as `type: tdd` (failing test first).
- Wave 0 is the Cloudflare preview check from todo `work-404-router-spike`: `/work/not-built` is served `work/404.html` while built `/work/<slug>` pages keep their own HTML. A local Next 16.3 export already emits `out/work/404.html` with no postbuild copy (research ARCHITECTURE.md). The router UI is planned only after the preview check passes.
- Backend contract (phase 18): `GET /activities/:slug` returns only `slug`, `title`, `date`, `category`, `impact`, `summary`, `campaign` and `body` (18 D-24, 19 D-31). `body` is Markdown, or `null` when there is no `<slug>.docx` (18 D-07). Place, partners, tags, source link, media links and "our role" never reach the browser. `404` for unknown or unpublished slugs; `503` when the document can't be read (18 D-08), never an empty body. Image nodes are already stripped, alt text kept (18 D-09). Preview origins are allowed by CORS (18 D-10).
- Site patterns (phase 19): build-time loaders fail closed (throw), browser refresh degrades; `t()` keys under `work.*`, English UI, no `LanguageSwitcher` (19 D-11); dates as "5 December 2026" via `Intl.DateTimeFormat("en-GB", …, timeZone: "Europe/Brussels")` (19 D-18); cards link to `/work/<slug>`, with a plain `<a>` for slugs newer than the build (19 D-10); "today or earlier" filter (19 D-19).
- Body rendering: one shared server-compatible component built on the `react-markdown` already used in `src/components/ui/VolunteerClient.tsx`, with an element allowlist and the `http(s)`/`mailto` URL filter, used identically at build and in the browser. No `rehype-raw`, no `dangerouslySetInnerHTML`. `remark-gfm` added for tables (research SUMMARY, resolved disagreement 1).
- No photos in v1.3 (19 D-25, 18 D-26): every activity shows the date tile, with no photo and no photo credit. Photos are parked for v1.4 (IMG-01 to IMG-04). `og:image` stays the site default. Phase 22's D-06 to D-08 (legacy photos at the top of `/work/<slug>`) are superseded and are not inputs to this phase.
- The written feedback wins over the Figma frames where they differ (user, 2026-12-14). The frames still show role, address, partners, tags, links, photos and filter chips; none of those appear on the activity page.

### Page layout (ACTP-01)
- **D-01:** The impact line is a large serif lead paragraph directly under the H1 title. When an activity has no impact line, there is no lead.
- **D-02 (amended 2026-12-14):** Meta line `Date · Category`, then the campaign name as plain text when the activity belongs to a campaign (phase 21 turns it into a link, CAMP-03). No place and no partners: they never reach the browser.
- **D-02a (new):** The date tile is the phase 19 component at size L (Figma "Tile/Day L", 160 px day), stacked above the H1. Figma has no activity-page frame, so stacking is the decision and the exact outer dimensions, padding and line height stay `FIGMA-OPEN`, as for size M in `19-UI-SPEC.md`; settle them against the Figma "Components" page when planning. Same accessibility rule as 19 D-25a: the date is read once. On the fresh-slug page the tile appears once the date is known.
- **D-03 (amended 2026-12-14):** Order of the article: breadcrumbs (Home > Our work > title) → date tile L → H1 → impact lead (when filled) → meta line and campaign name → body (D-05) → Share row. No photo or photo credit, no media links, no tags, no source link.
- **D-04 (superseded):** ~~Source link labelled with its host.~~ Dropped: the source link never reaches the browser (19 D-31, 18 D-27).
- **D-05 (amended 2026-12-14):** With a `.docx` the page shows its full text and no summary (the full text replaces it, per the feedback). When `body` is `null` it shows the activity's `summary` as plain text instead, paragraphs split on blank lines, never Markdown, so migrated rows without a document still have text. With neither, no body section and no placeholder. — **Reversibility:** reversible — the fallback is one conditional in the page component.
- **D-21 (new, user, 2026-12-14, during /gsd-ui-phase):** Typography carry-over. Phase 19's Figma-locked styles (ActivityMeta 13px/500, category badge 12px/600, DateTile month and year 15px/600, `.allLink` weight 600) and the site Breadcrumbs (14px) carry over unchanged to `/work/<slug>` as documented exceptions. Only the roles phase 20 owns are subject to the size and weight limits: Display 44/28px, Heading 22/18px, Body 16px, weights 400 and 700, plus the tile-day numeral as a graphic exception. — **Reversibility:** reversible — changing an inherited style is a CSS-only edit in the phase 19 module.

### Share links (ACTP-05)
- **D-06:** Targets, in this order: WhatsApp, LinkedIn, Facebook, Bluesky, Email, Copy link. No Telegram (user's explicit choice after being asked), no X.
- **D-07 (amended 2026-12-14):** A row of icons labelled "Share", the last element of the article. Plain intent URLs; no SDKs, no third-party scripts, no cookies.
- **D-08:** Prefilled text is the activity title plus the page URL (the link preview already carries the impact line). Email: subject = title, body = title + URL.
- **D-09:** Icons reuse `public/icons/` (`linkedin.png`, `facebook.png`, `bluesky.png`, `email-sig.png`/`link-sig.png` style). A matching `whatsapp.png` is added in the same style. Copy link is a small client component; without JS it degrades to nothing broken (the other links still work).

### Fresh-slug fallback and refresh (ACTP-03)
- **D-10 (amended 2026-12-14):** While loading, the fallback shows the page skeleton: breadcrumbs, a placeholder block the size of the date tile, and placeholder bars for title and lead, so the layout doesn't jump.
- **D-11:** Once loaded, a fresh activity looks identical to a pre-built one (same component). No "just published" note.
- **D-12:** Unknown slug (backend `404`): "We couldn't find this activity." plus a "See all our work" link to `/work`; breadcrumbs stay. The fallback page carries `noindex`.
- **D-13:** Backend down or timed out (`503`, network error): show baked-in content when there is any; when there is none (always the case on the fallback page), show a distinct message, e.g. "This activity couldn't be loaded right now.", with a "Try again" button and a link to `/work`. Never claim the activity doesn't exist.
- **D-14:** Pre-built `/work/<slug>` pages also refresh from `GET /activities/:slug` on load. Success replaces the content (edits appear before the rebuild). A failed refresh keeps the baked-in content silently. This deliberately trades the research's "0 KB client JS on pre-built pages" for freshness: the body renderer ships to the browser on every activity page (about 50 KB gzip measured in research). — **Reversibility:** reversible — dropping the refresh is local to the page component.
- **D-15:** If that refresh returns `404` (activity unpublished or taken down), the pre-built page hides its content and shows the not-found state of D-12. Takedown then works on the next page load; crawlers and link previews still see the baked HTML until the nightly rebuild. (Phase 22 listed this as "would belong in phase 20"; it is now in.)

### Link previews (ACTP-02)
- **D-16:** The site default link-preview image lives at the placeholder path `public/og/default.png`. Phase 20 wires metadata to that path; a separate agent prepares the image from the brief `20-OG-IMAGE-HANDOVER.md` in this folder. The image must exist before phase 22's merge. — **Reversibility:** reversible — swapping the file keeps the path.
- **D-17:** The default image applies site-wide: the root layout gets `openGraph` (and `metadataBase`) with the default image; pages that set their own image (Run for Ukraine hub, volunteer) keep theirs.
- **D-18:** `<title>` is `<Activity title> | European Resolve`; `og:title` is the activity title alone; `og:description` and meta description are the impact line, else the `summary`, else the title (amended 2026-12-14). Absolute URLs and a canonical on every activity page.

### RSS (FEED-07)
- **D-19:** `/work/feed.xml` lists every published activity (no cap, same "today or earlier" filter as the feed): title, link to `/work/<slug>`, date, and as the description the impact line, else the `summary`, else the title (amended 2026-12-14). No full body.
- **D-20:** Autodiscovery `<link rel="alternate" type="application/rss+xml">` on `/work` and on every activity page.

### Claude's Discretion
- Exact dimensions of date tile L and the spacing around it (D-02a), within the phase 19 tile tokens.
- Exact body element allowlist (headings, lists, links, tables, blockquote, emphasis), heading remap (`h1` in a body becomes `h2` so the page keeps one H1), whether external links open in a new tab. Volunteer descriptions keep their narrower allowlist; the shared module may expose both.
- Whether future-dated slugs get pages: default to the same "today or earlier" rule as the feed (no pre-built page; the fallback applies the filter too). Flag it in the plan.
- Component and file names (e.g. `ActivityPage`, `ActivityBody`, `ShareLinks`, `WorkRouter`), skeleton styling, exact copy strings (all through `t()` `work.*` keys, no em dashes), fetch timeouts, how the RSS file is generated in a static export (route handler with `dynamic = "force-static"` or a build step).
- Test structure under TDD: XSS fixtures (raw HTML, `javascript:` and `data:` links render inert), same output at build and in the browser, metadata tests in the style of `src/__tests__/volunteer-page.test.tsx`, router state tests (loading, found, 404, 503 + retry), refresh-404 hides a pre-built page.

### Folded Todos
- `work-404-router-spike.md`: items 2 and 3 (Cloudflare serves `work/404.html` for unbuilt slugs; a client component there reads `location.pathname` and renders fetched content) become wave 0 of this phase. Item 1 already passed locally.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone scope and decisions
- `.planning/workstreams/feed/ROADMAP.md` — Phase 20 goal, success criteria, wave 0, release rule
- `.planning/workstreams/feed/REQUIREMENTS.md` — ACTP-01 to ACTP-05, ACTP-07, FEED-07
- `.planning/notes/work-feed-architecture.md` — nested 404 router decision, pre-bake plus fetch on load, rejected hash redirect
- `.planning/workstreams/feed/research/SUMMARY.md` — resolved disagreement 1 (react-markdown as the sanitiser), pitfalls 1, 5, 7
- `.planning/workstreams/feed/research/ARCHITECTURE.md` — nested 404 export experiment, `WorkRouter` reading `location.pathname` in `useEffect`, reserved slug `404`
- `.planning/workstreams/feed/research/PITFALLS.md` — pitfall 1 (two render paths), 5 (nested 404 router), 7 (link previews: absolute URLs, size limits, re-scrape)
- `.planning/workstreams/feed/research/STACK.md` — react-markdown reuse, `remark-gfm`, bundle sizes, what not to add

### Decisions from sibling phases
- `.planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-CONTEXT.md` — `GET /activities/:slug` contract, `body: null` (D-07), `503` on document failure (D-08), image nodes stripped (D-09), preview CORS (D-10), `summary` (D-23), exposed field list (D-24), no photos (D-26), source link not exposed (D-27)
- `.planning/workstreams/feed/phases/19-our-work-feed/19-CONTEXT.md` — date tile and no photos (D-25, D-25a), `summary` (D-28), exposed fields only (D-31), `t()` keys (D-11), date format (D-18), filter (D-19), refresh rules (D-17), fail-closed build
- `.planning/workstreams/feed/phases/19-our-work-feed/19-UI-SPEC.md` — date tile tokens (size L is this phase's, `FIGMA-OPEN`), badge and meta styles
- `.planning/workstreams/feed/phases/19-our-work-feed/19-FEEDBACK-homepage-design-a.md` — the 2026-12-13 feedback; the "Activity page" column of its field table
- `.planning/workstreams/feed/phases/22-cutover-rebuilds-and-release/22-CONTEXT.md` — not an input here: D-06 to D-08 (legacy photos) are superseded by 19 D-25

### Todo and handover
- `.planning/todos/pending/work-404-router-spike.md` — wave 0 checks
- `.planning/workstreams/feed/phases/20-activity-pages-and-fresh-slug-router/20-OG-IMAGE-HANDOVER.md` — brief for the agent preparing `public/og/default.png`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/VolunteerClient.tsx`: `PositionDescription` (`ReactMarkdown` with `allowedElements`, `unwrapDisallowed`, `urlTransform` allowing only `http(s)`/`mailto`). Move into a shared module and widen the allowlist for activity bodies.
- Phase 19's date tile component (planned sizes S and M; this phase adds L) and its category badge and meta styles.
- `src/components/ui/Breadcrumbs.tsx`: `Breadcrumbs({ items })` with `aria-label="Breadcrumb"` and `aria-current="page"`.
- `src/app/about/team/[slug]/page.tsx`: `generateStaticParams` + `generateMetadata` with `alternates.canonical` built from `BASE_URL`; the template for `/work/[slug]`.
- `src/app/volunteer/page.tsx` and `src/__tests__/volunteer-page.test.tsx`: `openGraph` metadata and how it is tested.
- `public/icons/`: `linkedin.png`, `facebook.png`, `bluesky.png`, `x.png`, `email-sig.png`, `link-sig.png` (no WhatsApp yet).
- `public/og/run-for-ukraine-2026.png`: the only existing OG image (hub keeps it).
- `src/app/sitemap.ts`: static list with `BASE_URL`; add pre-built `/work/<slug>` entries from the build loader.

### Established Patterns
- Static export (`output: "export"`): routes must be pre-renderable; `dynamic = "force-static"` for generated files like the sitemap.
- Root layout (`src/app/layout.tsx`) sets title and description only, no `openGraph` or `metadataBase` yet (D-17 adds them).
- Client components opt in with `"use client"`; server components by default.

### Integration Points
- `src/app/work/[slug]/page.tsx` (new), `src/app/work/404/page.tsx` (new fallback), `src/app/work/feed.xml` route (new), `src/app/layout.tsx` (site-wide OG), `src/app/sitemap.ts`, `src/locales/types.ts` and `src/locales/en.ts` (`work.*` keys), `public/icons/whatsapp.png`, `public/og/default.png` (placeholder path).
- Phase 19's `src/lib/work.ts` / `work-build.ts` loaders: phase 20 adds the by-slug fetch and reuses the fail-closed build loader for `generateStaticParams`.

</code_context>

<specifics>
## Specific Ideas

- Share row order is fixed: WhatsApp, LinkedIn, Facebook, Bluesky, Email, Copy link.
- The activity page has no photo, place, partners, tags or links; the date tile L sits above the H1 (D-02a).
- Not-found copy: "We couldn't find this activity." / "See all our work". Backend-down copy: "This activity couldn't be loaded right now." / "Try again". Final wording through `t()`, reviewed in the plan.

</specifics>

<deferred>
## Deferred Ideas

- Telegram share target: considered and declined for now.
- Per-activity link-preview images (1200x630): v1.4 (IMG-03).
- Full body in RSS items: not chosen; the impact line is the summary.
- Photos and photo credit on activity pages: v1.4 (IMG-01 to IMG-04).
- Site search: the feedback drops tags because "site search covers the text of each activity", but no v1.3 phase builds a search.

### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention.md`: volunteer data retention, belongs to v1.2 Phase 17.
- `drive-api-sheets-tracer-first.md`: drive API sheet reads, already shipped for v1.2 Phase 15.

</deferred>

---

*Phase: 20-activity-pages-and-fresh-slug-router*
*Context gathered: 2026-12-07, updated 2026-12-14*
