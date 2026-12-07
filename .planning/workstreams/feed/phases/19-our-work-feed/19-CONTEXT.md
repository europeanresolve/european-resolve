# Phase 19: Our work feed - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning
**Workstream:** feed (milestone v1.3 Our work)
**Mode:** TDD (`workflow.tdd_mode: true`, `--tdd` passed): plans are test-first

<domain>
## Phase Boundary

Visitors browse `/work`: published activities, newest first, in one list, reached from the "Our work" nav item and a "Latest work" section on the homepage. The list is pre-built at build time and refreshed on load. Activities published after the build appear without a rebuild, and unpublished ones disappear. A backend outage, or an empty response, fails the build so the previous deployment stays live. `/work` is in the sitemap.

Requirements: FEED-01, FEED-02, FEED-03, FEED-04, FEED-05, FEED-06.

Not in this phase: `/work/<slug>` pages, RSS (phase 20); campaign pages and campaign links on cards (phase 21; the card shows the campaign name as plain text here); `/events` redirect, migration of event rows, removal of the events code (phase 22); images other than legacy thumbnails (v1.4).

</domain>

<decisions>
## Implementation Decisions

### Carried forward
- Build-time fetch fails closed (FEED-05): a failed fetch or an empty activities/campaigns list throws and fails the build. This deliberately differs from `/volunteer` (phase 16 D-11), which degrades. The browser refresh degrades (keeps the pre-built list).
- The backend (phase 18) is the trust boundary and owns the wire types; the site renders them without re-parsing (research SUMMARY, Architecture Approach). Card text fields are plain text, never Markdown.
- Campaign stats never appear on cards (CAMP-02, phase 21).
- UI patterns from phase 16: `t()` keys, `BACKEND_URL` from `NEXT_PUBLIC_*` with default `https://api.european-resolve.org` (phase 16 D-21), `AbortController` timeouts.

### Card content and look
- **D-01:** The impact line is the card headline. The activity title sits beside it in a smaller style. When an activity has no impact line, the title becomes the headline.
- **D-02:** Full card: date, type badge, impact line, title, place, campaign name, partners line, tags, source link, media links, and a thumbnail when present. Migrated events keep what today's `EventCard` shows. Partners replace the organisers-grouped-by-role block with one plain line.
- **D-03:** Tags show as small chips you can't click: no tag pages, no filtering.
- **D-04:** Type shows as a badge whose value comes from a fixed list defined in phase 18 (for example delivery, roundtable, street action, conference, campaign update). The `delivery` value is what triggers the OPSEC check (SRC-06).
- **D-05:** Thumbnails only on migrated rows. The backend accepts a `legacy_thumbnail` value only for activities dated before the v1.3 launch date. Later rows that have one are logged and the image dropped. The site resizes them through the same `sharp` build step `processEventThumbnails` uses today. New activities stay text-only until v1.4. — **Reversibility:** reversible — the column and the cutoff check go away when v1.4 images ship.
- **D-06:** Cards with no thumbnail must still look finished (date and type as the visual anchor). Most new activities will have none.

### Feed structure and copy
- **D-07:** One flat list, newest first, no year headings.
- **D-08:** Show every activity: no cap, no "show older", no pagination.
- **D-09:** Heading "Our work". Claude drafts a 1-2 sentence English intro about what European Resolve does and the results it brings (not "join our events"), with no em dashes. Flag it in the plan for the user to review, as in phase 16 D-19.
- **D-10:** The impact line and title link to `/work/<slug>` from phase 19 on, even though phase 20 builds those pages; nothing reaches production before phase 22. Slugs newer than the build use a plain `<a>`, not `<Link>`.
- **D-11:** UI text is English and ready for translation: every string goes through `t()` with `work.*` keys in `src/locales/types.ts` and `src/locales/en.ts`, other locales fall back to English, and the page has no `LanguageSwitcher`. Activity text shows as written.
- **D-12:** A failed browser refresh shows no message. The pre-built list stays, because the fail-closed build guarantees there is always one.

### Homepage teaser (FEED-06)
- **D-13:** A new "Latest work" section below the existing hero. The statement, "More about us" and the divider stay as they are.
- **D-14:** Three compact items: date, type badge, and the impact line (or title) linking to `/work/<slug>`. No partners, tags, links or thumbnails.
- **D-15:** Wording: heading "Latest work", link "See all our work" to `/work`.
- **D-16:** The teaser is built with the page and also refreshes on load, so a new post shows on the homepage straight away. It applies the same rules as the feed: D-17, D-19, and keeping the pre-built list when a refresh fails.

### Refresh, takedown and dates
- **D-17:** A successful, non-empty refresh replaces the whole list, so unpublished activities disappear on load (takedown). A failed refresh or an empty `200` keeps the pre-built list; an empty response is treated as suspect, in line with fail-closed. This differs from today's `EventTimeline`, which also keeps build-time thumbnails by date; new code keys thumbnails by slug.
- **D-18:** Dates show as "5 December 2026" (`Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" })`), so the build and the browser render the same string and hydration doesn't mismatch. Today's `EventCard` builds dates as `new Date(iso + "T00:00:00")` in local time; don't copy that.
- **D-19:** The "today or earlier" filter (FEED-03) runs at build and again on every refresh, using today's date in Europe/Brussels. A future-dated activity then appears on the day it becomes current, before the nightly rebuild. The backend may filter too; the site doesn't rely on it.

### Cross-phase inputs (for phase 18)
Phase 18's activities sheet and `GET /activities` need these columns beyond SRC-01: `tags` (list), `media_links` (list of `http(s)` URLs, validated like SRC-09), `legacy_thumbnail` (with the D-05 date cutoff), and `type` restricted to a fixed list (D-04). Phase 18 planning must include them, or phase 19 drops those card fields.

### Claude's Discretion
- Component split and file names (for example `ActivityFeed`, `ActivityCard`, `LatestWork`), and how `src/lib/work.ts` and `work-build.ts` divide shared versus build-only code.
- Layout, spacing and styles within the existing tokens and CSS Modules. Card visual hierarchy within D-01 and D-06.
- Fetch timeout values, and whether build loaders are memoised per worker.
- How the build fails (throw with a clear message), on top of Next's own failure when the slug list is empty.
- Test structure under TDD: unit tests for the filter, replace and date logic, and component tests for card and teaser rendering.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone scope and decisions
- `.planning/workstreams/feed/ROADMAP.md` §Phase 19: goal, success criteria, release rule (feature branch, Cloudflare preview, one merge at the end of phase 22)
- `.planning/workstreams/feed/REQUIREMENTS.md`: FEED-01 to FEED-06; SRC-01, SRC-07 and SRC-09 for the data this phase consumes
- `.planning/notes/work-feed-architecture.md`: locked architecture (activity as core unit, pre-bake + fetch on load, `/work` naming)

### Research
- `.planning/workstreams/feed/research/SUMMARY.md`: fail-closed loaders, component map, date and link-preview pitfalls
- `.planning/workstreams/feed/research/ARCHITECTURE.md`: data shapes, `work.ts`/`work-build.ts` split, build-failure policy
- `.planning/workstreams/feed/research/PITFALLS.md`: pitfall 3 (empty feed), pitfall 11 (sheet dates)
- `.planning/workstreams/feed/research/FEATURES.md`: card field set and semantic markup (`<ol>` of `<article>`, `<time>`)

### Prior phase patterns
- `.planning/phases/16-volunteer-form-page/16-CONTEXT.md`: `t()` keys without a switcher (D-03), backend URL env var (D-21), build plus client refresh (D-11/D-12, deliberately reversed here)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/EventTimeline.tsx`: pre-built list plus `useEffect` refresh; the pattern to copy, with the D-17 replace rule.
- `src/components/ui/EventCard.tsx` (+ `.module.css`): today's card layout, badge and link styles; the starting point for the activity card. Its date formatting is not reused (D-18).
- `src/lib/events-server.ts` `processEventThumbnails`: `sharp` resize of thumbnails at build; reuse for `legacy_thumbnail` (D-05).
- `src/lib/volunteer.ts` `BACKEND_URL`, `fetchPositions`, `formatDeadline`: backend fetch with `AbortController` and the `Intl.DateTimeFormat("en-GB")` formatting to align with.
- `src/locales/types.ts`, `src/locales/en.ts`: where the `work.*` keys go.

### Established Patterns
- Server page fetches at build, client component hydrates and refreshes (`src/app/events/page.tsx`).
- `server-only` split between shared and build-only fetch code (`events.ts` / `events-server.ts`).
- CSS Modules + tokens, camelCase class names, named exports.

### Integration Points
- `src/app/work/page.tsx`: new route.
- `src/components/layout/Nav.tsx`: add "Our work" → `/work`. Phase 22 removes "Events" (`/events` stays reachable until the cutover).
- `src/app/page.tsx` (+ `page.module.css`): add the "Latest work" section below the hero.
- `src/app/sitemap.ts`: add `/work`.
- Backend `GET /activities` and `GET /campaigns` from phase 18: needed for a preview build; the build fails without them (FEED-05).

</code_context>

<specifics>
## Specific Ideas

- Card headline example: "4 stations delivered to units in Kharkiv oblast", with the title "Charging stations for the 3rd Brigade" (or similar) beside it.
- KOLO-style reporting (impact first, coarse location) is the reference, per the research.

</specifics>

<deferred>
## Deferred Ideas

- Tag pages and tag filtering. Tags show only, for now (D-03); filters and search are out of scope for v1.3.
- Year grouping or "show older" on `/work`, if the list grows long.
- A LanguageSwitcher and translated UI strings for `/work`.

### Reviewed Todos (not folded)
- `work-404-router-spike.md`: belongs to phase 20 (already tagged `resolves_phase: 20`).
- `drive-api-sheets-tracer-first.md`: keyword match only; it concerns v1.2 positions and is not related to this phase.

</deferred>

---

*Phase: 19-our-work-feed*
*Context gathered: 2026-12-07*
