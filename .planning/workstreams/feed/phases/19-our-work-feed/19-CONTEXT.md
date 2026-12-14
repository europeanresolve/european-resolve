# Phase 19: Our work feed - Context

**Gathered:** 2026-12-07
**Updated:** 2026-12-14 (homepage design A feedback, `19-FEEDBACK-homepage-design-a.md`)
**Status:** Ready for planning (19-RESEARCH.md and 19-VALIDATION.md predate this update and need a refresh)
**Workstream:** feed (milestone v1.3 Our work)
**Mode:** TDD (`workflow.tdd_mode: true`, `--tdd` passed): plans are test-first

<domain>
## Phase Boundary

Visitors browse `/work`: published activities, newest first, in one list, reached from the "Our work" nav item. The homepage gains an "Our work" carousel of the five latest activities under the existing hero. The list is pre-built at build time and refreshed on load. Activities published after the build appear without a rebuild, and unpublished ones disappear. A backend outage, or an empty response, fails the build so the previous deployment stays live. `/work` is in the sitemap.

Requirements: FEED-01, FEED-02, FEED-03, FEED-04, FEED-05, FEED-06 (FEED-06 now reads "five latest in a carousel", not "three newest").

Not in this phase: `/work/<slug>` pages, RSS (phase 20); campaign pages and campaign links on cards (phase 21; the row shows the campaign name as plain text here); `/events` redirect, migration of event rows, removal of the events code (phase 22); all photos, including legacy thumbnails (v1.4, with IMG-01 to IMG-04); the homepage rework (new phase, see D-30): new hero and mark, slim nav restyle, "Next section" placeholder, footer changes.

</domain>

<decisions>
## Implementation Decisions

### Carried forward
- Build-time fetch fails closed (FEED-05): a failed fetch or an empty activities/campaigns list throws and fails the build. This deliberately differs from `/volunteer` (phase 16 D-11), which degrades. The browser refresh degrades (keeps the pre-built list).
- The backend (phase 18) is the trust boundary and owns the wire types; the site renders them without re-parsing (research SUMMARY, Architecture Approach). Card text fields are plain text, never Markdown.
- Campaign stats never appear on cards (CAMP-02, phase 21).
- UI patterns from phase 16: `t()` keys, `BACKEND_URL` from `NEXT_PUBLIC_*` with default `https://api.european-resolve.org` (phase 16 D-21), `AbortController` timeouts.

### Retained from the 2026-12-07 discussion
- **D-07:** One flat list on `/work`, newest first, no year headings.
- **D-08:** Show every activity on `/work`: no cap, no "show older", no pagination.
- **D-10:** Cards and rows link to `/work/<slug>` from phase 19 on, even though phase 20 builds those pages; nothing reaches production before phase 22. Slugs newer than the build use a plain `<a>`, not `<Link>`.
- **D-11:** UI text is English and ready for translation: every string goes through `t()` with `work.*` keys in `src/locales/types.ts` and `src/locales/en.ts`, other locales fall back to English, and the page has no `LanguageSwitcher`. Activity text shows as written.
- **D-12:** A failed browser refresh shows no message. The pre-built list stays, because the fail-closed build guarantees there is always one.
- **D-17:** A successful, non-empty refresh replaces the whole list, so unpublished activities disappear on load (takedown). A failed refresh or an empty `200` keeps the pre-built list; an empty response is treated as suspect, in line with fail-closed. This differs from today's `EventTimeline`, which also keeps build-time thumbnails by date; there are no thumbnails to keep any more (D-25).
- **D-18:** Dates show as "5 December 2026" (`Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" })`), so the build and the browser render the same string and hydration doesn't mismatch. Today's `EventCard` builds dates as `new Date(iso + "T00:00:00")` in local time; don't copy that.
- **D-19:** The "today or earlier" filter (FEED-03) runs at build and again on every refresh, using today's date in Europe/Brussels. A future-dated activity then appears on the day it becomes current, before the nightly rebuild. The backend may filter too; the site doesn't rely on it.

### Superseded (kept for traceability)
Decisions D-01 to D-06, D-09, and D-13 to D-16 from 2026-12-07 are replaced by D-20 to D-32 below (informational, not tracked). The refresh behaviour of the old teaser decision carries over to the carousel as D-22.

### Card model (design A)
- **D-20:** The carousel card shows exactly four fields and links as a whole to `/work/<slug>`: tile or photo slot, date, category badge, title. No impact line (the carousel is a teaser; results show on the `/work` row and the activity page), no campaign tag, no place, partners, tags or links. Cards are top-aligned.
- **D-21:** Campaign updates (for example the 12 September Run for Ukraine deployment update) are ordinary activities. They count among the five latest like any other, from one query, with no campaign tag on the carousel card. The campaign name shows only on the `/work` row (D-26) and, in phase 20, the activity page.
- **D-24:** Titles clamp to 3 lines on the carousel card and the `/work` row, so the row stays even. The full title stays in the link's accessible name and on the activity page. Dates are never clamped.
- **D-25:** No photos in v1.3. Every card and row shows the date tile (see D-25a). The `legacy_thumbnail`, `legacy_thumbnail_alt`, `legacy_thumbnail_credit` columns, the `LEGACY_THUMBNAIL_CUTOFF` check and the `sharp` resize for them are dropped from phases 18, 19 and 22 and parked for v1.4 with IMG-01 to IMG-04. No `photo_credit` field in v1.3. **Reversibility:** reversible; v1.4 adds a photo column and the build step, and the tile stays as the no-photo fallback.
- **D-25a:** The date tile is Resolve Black with a 40 x 3 px amber rule, the day in Source Serif 4 Bold, and the month and year in amber capitals (Inter Semi Bold 15 px). The carousel tile uses the Figma 96 px day (Tile/Day S). Sizes for the `/work` row and the activity page follow the Figma "Our work" and "Components" pages (Tile/Day M and L). The tile is built from the activity's date in CSS and markup, with no image, and has a text equivalent so a screen reader reads the date once.
- **D-26a:** Category badge: capitals, Inter Semi Bold 12 px, Amber 100 on Amber 20 (design A). Text is the category as written in the fixed list (D-27).

### Homepage carousel
- **D-22:** The homepage gets an "Our work" section under the existing hero: heading, the intro line "From closed-door advocacy to public campaigns, check out our latest activities:", an "All activities →" link to `/work`, previous/next buttons, the track of the five latest activities (newest first, same data and rules as the feed: D-17, D-19, and keeping the pre-built list when a refresh fails), and a progress indicator (five bars and "1 / 5"). It is built with the page and also refreshes on load. The intro line is the user's copy from the feedback; keep it verbatim.
- **D-22a:** Layout from Figma "Homepage - A", 1440 px frame: the track starts at the 1152 px content column's left edge and runs off the right edge, cards 352 px wide with 24 px gaps, so about three and a half cards show on desktop. Buttons are 44 px circles with a 1 px Black 20 border.
- **D-22b (recommended in the feedback, planner may adjust):** Native horizontal scroll with CSS scroll snap, no library. Previous disabled on the first card and next on the last. Cards marked up as a list, buttons labelled "Previous activity" and "Next activity", reduced motion honoured. Each button click moves one card.
- **D-23:** Mobile: about 1.2 cards visible, swipe to scroll with scroll snap, previous/next arrows hidden, progress bars and counter kept. Cards respect the 16 px side gutter.
- **D-30:** Phase 19 changes only the "Our work" section of the homepage plus the nav link. The "Latest work" section (old D-13 to D-15) is replaced by the carousel. Everything else in design A (dark hero with the chevron mark, mission line restyle, slim nav restyle with a "Home" label or wordmark, the dashed "Next section" placeholder, footer changes, and open questions 5 and 6 of the feedback) moves to a separate homepage-rework phase, added to the roadmap after this discussion. The existing hero, "More about us" and divider stay as they are until then. The nav still swaps "Events" for "Our work" to `/work` here (phase 22 removes the old Events entry).

### `/work` overview
- **D-26:** `/work` is a vertical list of rows (the design B row on the Figma page "Our work"), newest first. Each row shows: date tile, date, category badge, title (links to `/work/<slug>`), impact line when filled, short summary (2 to 3 lines) when filled, and the campaign name as plain text when the activity belongs to a campaign. No photo credit, our role, address, partners, tags, source link or media links. The page header is the "Our work" heading plus one intro paragraph (key `work.listIntro`, reversing the feedback's "heading alone"; the user supplied the copy on 2026-12-14): "Roundtables, street actions, op-eds and campaigns for a safe, democratic Europe. Every activity, newest first, with what it achieved." Keep it verbatim, through `t()`. The same string is the page's meta description. It is not the homepage carousel intro (`work.intro`).
- **D-27:** Category is a fixed list of four, drafted in the feedback: Street action, Fundraising, Opinion, Event. The list is "to be confirmed" there; phase 18 owns the exact stored values and the content guide, and rows with an unknown value are skipped with a warning (18 D-03). The site renders the value the backend returns.
- **D-28:** `summary` is a new plain-text sheet column (never Markdown), shown on the row, clamped to 3 lines. It is not shown on the carousel card.
- **D-29:** No category filter chips and no tag pages in v1.3 (old D-03 stays out). Filter chips follow the four categories if they are ever added (deferred).

### Backend and data consequences (for phase 18 and later)
- **D-31:** `GET /activities` and `GET /activities/:slug` expose only the fields the site shows: title, slug, date, category, impact, summary, campaign, and the body (slug route only). Place, partners, tags, source link, media links and "our role" stay in the sheet for internal tracking and never reach the browser. Phase 18 therefore drops `tags`, `media_links`, `legacy_thumbnail` and its alt and credit columns, `place` and `partners` from the API, adds `summary`, and swaps the type list for the four categories. SRC-09 (source link validation) and the `LEGACY_THUMBNAIL_CUTOFF` env var go away with them.
- **D-32 [informational]:** Implemented in phase 18, not here. The OPSEC gate no longer keys off a `delivery` category (there is none). Every activity needs `opsec_checked` filled before it publishes, as campaigns already do. This amends SRC-06 to "an activity or a campaign is not published until its `opsec_checked` column is filled", and the content guide's OPSEC section applies to every row.

### Claude's Discretion
- Component split and file names (for example `ActivityCarousel`, `ActivityCard`, `ActivityRow`, `DateTile`), and how `src/lib/work.ts` and `work-build.ts` divide shared versus build-only code.
- Layout, spacing and styles within the existing tokens and CSS Modules, following Figma for the carousel and the row.
- Fetch timeout values, and whether build loaders are memoised per worker.
- How the build fails (throw with a clear message), on top of Next's own failure when the slug list is empty.
- How the progress indicator tracks the scroll position (scroll listener or IntersectionObserver).
- Test structure under TDD: unit tests for the filter, replace and date logic, and component tests for tile, card, row and carousel rendering.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design and feedback (newest, takes precedence over 2026-12-07 decisions)
- `.planning/workstreams/feed/phases/19-our-work-feed/19-FEEDBACK-homepage-design-a.md`: the homepage design A decision, card and row field tables, design tokens and Figma component mapping, seven open questions (answered below in this file)
- Figma "Homepage - A": https://www.figma.com/design/Hd9m6alHcrdRH8ElEjI0xR?node-id=4-2 (desktop frame, 1440 px). Pages "Our work" (design B row for `/work`) and "Components" (Card/Activity carousel and list, Button/Carousel, tiles)

### Milestone scope and decisions
- `.planning/workstreams/feed/ROADMAP.md` §Phase 19: goal, success criteria (criteria 1 and 4 are stale, see below), release rule (feature branch, Cloudflare preview, one merge at the end of phase 22)
- `.planning/workstreams/feed/REQUIREMENTS.md`: FEED-01 to FEED-06; SRC-01 and SRC-07 for the data this phase consumes (SRC-06 and SRC-09 are amended by D-31 and D-32)
- `.planning/notes/work-feed-architecture.md`: locked architecture (activity as core unit, pre-bake + fetch on load, `/work` naming)

### Research
- `.planning/workstreams/feed/research/SUMMARY.md`: fail-closed loaders, component map, date and link-preview pitfalls
- `.planning/workstreams/feed/research/ARCHITECTURE.md`: data shapes, `work.ts`/`work-build.ts` split, build-failure policy
- `.planning/workstreams/feed/research/PITFALLS.md`: pitfall 3 (empty feed), pitfall 11 (sheet dates)
- `.planning/workstreams/feed/research/FEATURES.md`: semantic markup (`<ol>` of `<article>`, `<time>`); its card field set is superseded by D-20 and D-26

### Prior phase patterns
- `.planning/phases/16-volunteer-form-page/16-CONTEXT.md`: `t()` keys without a switcher (D-03), backend URL env var (D-21), build plus client refresh (D-11/D-12, deliberately reversed here)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/EventTimeline.tsx`: pre-built list plus `useEffect` refresh; the pattern to copy, with the D-17 replace rule.
- `src/components/ui/EventCard.tsx` (+ `.module.css`): today's card, badge and link styles; a starting point for the row. Its date formatting is not reused (D-18), and its thumbnail, organisers and links blocks are not reused.
- `src/lib/volunteer.ts` `BACKEND_URL`, `fetchPositions`, `formatDeadline`: backend fetch with `AbortController` and the `Intl.DateTimeFormat("en-GB")` formatting to align with.
- `src/locales/types.ts`, `src/locales/en.ts`: where the `work.*` keys go.
- `src/app/page.tsx` and `page.module.css`: the homepage whose "Our work" section is replaced.
- Not reused any more: `src/lib/events-server.ts` `processEventThumbnails` (no thumbnails in v1.3, D-25).

### Established Patterns
- Server page fetches at build, client component hydrates and refreshes (`src/app/events/page.tsx`).
- `server-only` split between shared and build-only fetch code (`events.ts` / `events-server.ts`).
- CSS Modules + tokens, camelCase class names, named exports. Tokens already cover design A (no new colours or fonts); text styles map to `--text-display-m`, `--text-h3`, `--text-caption`, `--tracking-caps` per the feedback table.

### Integration Points
- `src/app/work/page.tsx`: new route.
- `src/components/layout/Nav.tsx`: add "Our work" → `/work`. Phase 22 removes "Events" (`/events` stays reachable until the cutover).
- `src/app/page.tsx` (+ `page.module.css`): the carousel section under the hero (D-22, D-30).
- `src/app/sitemap.ts`: add `/work`.
- Backend `GET /activities` and `GET /campaigns` from phase 18: needed for a preview build; the build fails without them (FEED-05).

</code_context>

<specifics>
## Specific Ideas

- Design A decision, 13 December 2026: five latest activities in a horizontal carousel under "Our work". Design B's full-width row becomes the `/work` row.
- Mockup data from the event sheet as of 12 December 2026: Stand with Oleshky (28 Sep), Run for Ukraine 2026 (23 Aug), Support Ukraine March (24 Feb), Four Years of War (22 Feb), the Shahed replica (15 Feb; its long title is the test case for D-24). After the activities sheet exists, the carols at Schuman (8 Dec), the La Libre op-ed (6 Nov) and the Run for Ukraine deployment update (12 Sep) will be the newest three.
- Every card is a tile in v1.3 (D-25), so the Oleshky poster case from the feedback no longer arises.

## Open questions from the feedback, resolved

| # | Question | Outcome |
|---|---|---|
| 1 | Impact line on the carousel card | Not shown (D-20) |
| 2 | Campaign updates among the five latest | Yes, no tag on the carousel (D-21) |
| 3 | Title length | Clamp to 3 lines (D-24) |
| 4 | Mobile | About 1.2 cards, swipe, arrows hidden, bars kept (D-23) |
| 5 | Next section | Moved to the homepage-rework phase (D-30) |
| 6 | Hero mark and nav | Moved to the homepage-rework phase (D-30) |
| 7 | Missing photos | No photos in v1.3, tile everywhere (D-25) |

</specifics>

<cross_phase>
## Cross-Phase Impact (needs follow-up outside this phase)

- **Phase 18 (6 plans exist, untracked):** replan. Drop `tags`, `media_links`, legacy thumbnail columns and cutoff, `place`/`partners` from the API and SRC-09; add `summary`; four categories; SRC-06 for every activity. Plan 18-05 (links, legacy thumbnail) is the most affected.
- **Phase 20:** the activity page loses place, partners, links and the legacy photo with credit (20 D-03 and the Phase 22 input). It keeps date tile, category, title, impact lead, body and campaign tag, with no photo or photo credit in v1.3.
- **Phase 22:** drop D-06 to D-08 (legacy photos and their columns); map the 7 migrated events onto the four categories; the `processEventThumbnails` carry-over note no longer applies.
- **ROADMAP / REQUIREMENTS:** Phase 19 success criteria 1 and 4 (card shows place and type, "three newest") and FEED-06 need rewording to match D-20, D-22 and D-26. SRC-06 and SRC-09 need amending (D-31, D-32).
- **New phase:** homepage rework (D-30), to be added after phase 19 or in a parallel slot at the user's choice.

</cross_phase>

<deferred>
## Deferred Ideas

- Category filter chips and tag pages and tag filtering. Not in v1.3 (D-29).
- Year grouping or "show older" on `/work`, if the list grows long.
- A LanguageSwitcher and translated UI strings for `/work`.
- Photos on cards and rows, photo credit, the organiser's announcement image with permission (feedback open question 7): v1.4 with IMG-01 to IMG-04.
- Impact line on the carousel card, if the homepage should show results later.
- Homepage rework: dark hero and mark, nav restyle, "Next section" content, footer (new phase, D-30).

### Reviewed Todos (not folded)
- `work-404-router-spike.md`: belongs to phase 20 (already tagged `resolves_phase: 20`).
- `drive-api-sheets-tracer-first.md`: keyword match only; it concerns v1.2 positions and is not related to this phase.

</deferred>

---

*Phase: 19-our-work-feed*
*Context gathered: 2026-12-07, updated 2026-12-14*
