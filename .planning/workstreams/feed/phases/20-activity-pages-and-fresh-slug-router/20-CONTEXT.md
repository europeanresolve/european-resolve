# Phase 20: Activity pages and fresh-slug router - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Every activity gets its own shareable page at `/work/<slug>`: pre-built for slugs known at build time, and rendered in the browser by a fallback at `src/app/work/404/page.tsx` (exported as `out/work/404.html`) for slugs published after the last build. The page renders the Markdown body safely, has correct link previews, plain share links, and appears in the sitemap. The phase also ships the RSS feed at `/work/feed.xml`.

Requirements: ACTP-01 to ACTP-05, ACTP-07, FEED-07 (`.planning/workstreams/feed/REQUIREMENTS.md`). Visitor-facing: stays on the feature branch, verified on a Cloudflare Pages preview, reaches `main` only in phase 22's single merge.

Not in this phase: campaign pages, the campaign link on activity pages (CAMP-03) and JSON-LD (ACTP-06), all phase 21; `/events` redirects and migration (phase 22); new images (v1.4).

</domain>

<decisions>
## Implementation Decisions

### Carried forward (not re-asked)
- Test-first: `workflow.tdd_mode` is on and the user passed `--tdd`, so plan behaviour tasks as `type: tdd` (failing test first).
- Wave 0 is the Cloudflare preview check from todo `work-404-router-spike`: `/work/not-built` is served `work/404.html` while built `/work/<slug>` pages keep their own HTML. A local Next 16.3 export already emits `out/work/404.html` with no postbuild copy (research ARCHITECTURE.md). The router UI is planned only after the preview check passes.
- Backend contract (phase 18): `GET /activities/:slug` returns the activity with `body` as Markdown, or `body: null` when there is no `<slug>.docx` (18 D-07); `404` for unknown or unpublished slugs; `503` when the document can't be read (18 D-08), never an empty body. Image nodes are already stripped, alt text kept (18 D-09). Preview origins are allowed by CORS (18 D-10).
- Site patterns (phase 19): build-time loaders fail closed (throw), browser refresh degrades; `t()` keys under `work.*`, English UI, no `LanguageSwitcher` (19 D-11); dates as "5 December 2026" via `Intl.DateTimeFormat("en-GB", …, timeZone: "Europe/Brussels")` (19 D-18); cards link to `/work/<slug>`, with a plain `<a>` for slugs newer than the build (19 D-10); "today or earlier" filter (19 D-19).
- Body rendering: one shared server-compatible component built on the `react-markdown` already used in `src/components/ui/VolunteerClient.tsx`, with an element allowlist and the `http(s)`/`mailto` URL filter, used identically at build and in the browser. No `rehype-raw`, no `dangerouslySetInnerHTML`. `remark-gfm` added for tables (research SUMMARY, resolved disagreement 1).
- Phase 22 input (22 D-07, D-08): migrated activities show their `legacy_thumbnail` at the top of `/work/<slug>` with `legacy_thumbnail_alt` and `legacy_thumbnail_credit`; `og:image` stays the site default.

### Page layout (ACTP-01)
- **D-01:** The impact line is a large serif lead paragraph directly under the H1 title. When an activity has no impact line, there is no lead.
- **D-02:** Meta block: one line `Date · Type · Place`, then Partners on their own row, then the campaign name as plain text (phase 21 turns it into a link, CAMP-03).
- **D-03:** Order of the article: breadcrumbs (Home > Our work > title) → legacy thumbnail with credit (when present) → H1 → impact lead → meta block → body → media links ("More" list) → tags (small non-clickable chips, as on cards) → `Source: <host>` link → Share row.
- **D-04:** The source link is labelled with its host, e.g. `Source: kolo.foundation`, linking to the full URL.
- **D-05:** An activity with `body: null` gets the same page with no body section and no placeholder text.

### Share links (ACTP-05)
- **D-06:** Targets, in this order: WhatsApp, LinkedIn, Facebook, Bluesky, Email, Copy link. No Telegram (user's explicit choice after being asked), no X.
- **D-07:** A row of icons labelled "Share", placed after the source link at the end of the article. Plain intent URLs; no SDKs, no third-party scripts, no cookies.
- **D-08:** Prefilled text is the activity title plus the page URL (the link preview already carries the impact line). Email: subject = title, body = title + URL.
- **D-09:** Icons reuse `public/icons/` (`linkedin.png`, `facebook.png`, `bluesky.png`, `email-sig.png`/`link-sig.png` style). A matching `whatsapp.png` is added in the same style. Copy link is a small client component; without JS it degrades to nothing broken (the other links still work).

### Fresh-slug fallback and refresh (ACTP-03)
- **D-10:** While loading, the fallback shows the page skeleton: breadcrumbs plus placeholder bars for title and lead, so the layout doesn't jump.
- **D-11:** Once loaded, a fresh activity looks identical to a pre-built one (same component). No "just published" note.
- **D-12:** Unknown slug (backend `404`): "We couldn't find this activity." plus a "See all our work" link to `/work`; breadcrumbs stay. The fallback page carries `noindex`.
- **D-13:** Backend down or timed out (`503`, network error): show baked-in content when there is any; when there is none (always the case on the fallback page), show a distinct message, e.g. "This activity couldn't be loaded right now.", with a "Try again" button and a link to `/work`. Never claim the activity doesn't exist.
- **D-14:** Pre-built `/work/<slug>` pages also refresh from `GET /activities/:slug` on load. Success replaces the content (edits appear before the rebuild). A failed refresh keeps the baked-in content silently. This deliberately trades the research's "0 KB client JS on pre-built pages" for freshness: the body renderer ships to the browser on every activity page (about 50 KB gzip measured in research). — **Reversibility:** reversible — dropping the refresh is local to the page component.
- **D-15:** If that refresh returns `404` (activity unpublished or taken down), the pre-built page hides its content and shows the not-found state of D-12. Takedown then works on the next page load; crawlers and link previews still see the baked HTML until the nightly rebuild. (Phase 22 listed this as "would belong in phase 20"; it is now in.)

### Link previews (ACTP-02)
- **D-16:** The site default link-preview image lives at the placeholder path `public/og/default.png`. Phase 20 wires metadata to that path; a separate agent prepares the image from the brief `20-OG-IMAGE-HANDOVER.md` in this folder. The image must exist before phase 22's merge. — **Reversibility:** reversible — swapping the file keeps the path.
- **D-17:** The default image applies site-wide: the root layout gets `openGraph` (and `metadataBase`) with the default image; pages that set their own image (Run for Ukraine hub, volunteer) keep theirs.
- **D-18:** `<title>` is `<Activity title> | European Resolve`; `og:title` is the activity title alone; `og:description` and meta description are the impact line (fallback: title when no impact line). Absolute URLs and a canonical on every activity page.

### RSS (FEED-07)
- **D-19:** `/work/feed.xml` lists every published activity (no cap, same "today or earlier" filter as the feed): title, link to `/work/<slug>`, date, impact line as the description. No full body.
- **D-20:** Autodiscovery `<link rel="alternate" type="application/rss+xml">` on `/work` and on every activity page.

### Claude's Discretion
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
- `.planning/workstreams/feed/phases/18-activities-and-campaigns-api/18-CONTEXT.md` — `GET /activities/:slug` contract, `body: null` (D-07), `503` on document failure (D-08), image nodes stripped (D-09), preview CORS (D-10)
- `.planning/workstreams/feed/phases/19-our-work-feed/19-CONTEXT.md` — card fields and links (D-02, D-10), `t()` keys (D-11), date format (D-18), filter (D-19), refresh rules (D-17), fail-closed build
- `.planning/workstreams/feed/phases/22-cutover-rebuilds-and-release/22-CONTEXT.md` — legacy thumbnail on the activity page with alt and credit (D-07, D-08)

### Todo and handover
- `.planning/todos/pending/work-404-router-spike.md` — wave 0 checks
- `.planning/workstreams/feed/phases/20-activity-pages-and-fresh-slug-router/20-OG-IMAGE-HANDOVER.md` — brief for the agent preparing `public/og/default.png`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/VolunteerClient.tsx`: `PositionDescription` (`ReactMarkdown` with `allowedElements`, `unwrapDisallowed`, `urlTransform` allowing only `http(s)`/`mailto`). Move into a shared module and widen the allowlist for activity bodies.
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
- Source label shows the host, e.g. `Source: kolo.foundation`.
- Not-found copy: "We couldn't find this activity." / "See all our work". Backend-down copy: "This activity couldn't be loaded right now." / "Try again". Final wording through `t()`, reviewed in the plan.

</specifics>

<deferred>
## Deferred Ideas

- Telegram share target: considered and declined for now.
- Per-activity link-preview images (1200x630): v1.4 (IMG-03).
- Full body in RSS items: not chosen; the impact line is the summary.

### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention.md`: volunteer data retention, belongs to v1.2 Phase 17.
- `drive-api-sheets-tracer-first.md`: drive API sheet reads, already shipped for v1.2 Phase 15.

</deferred>

---

*Phase: 20-activity-pages-and-fresh-slug-router*
*Context gathered: 2026-12-07*
