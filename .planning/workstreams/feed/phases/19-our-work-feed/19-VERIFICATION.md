---
phase: 19-our-work-feed
verified: 2026-12-14T10:40:00Z
status: human_needed
score: 7/9 must-haves verified
covered_files: [".planning/workstreams/feed/phases/19-our-work-feed/19-01-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-01-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-02-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-02-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-03-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-03-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-04-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-04-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-05-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-05-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-06-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-06-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-07-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-07-SUMMARY.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-08-PLAN.md", ".planning/workstreams/feed/phases/19-our-work-feed/19-08-SUMMARY.md", "scripts/work-build-smoke.mjs", "src/app/page.tsx", "src/app/sitemap.ts", "src/app/work/page.module.css", "src/app/work/page.tsx", "src/components/layout/Nav.module.css", "src/components/layout/Nav.tsx", "src/components/ui/ActivityCard.tsx", "src/components/ui/ActivityCarousel.module.css", "src/components/ui/ActivityCarousel.tsx", "src/components/ui/ActivityList.tsx", "src/components/ui/ActivityMeta.tsx", "src/components/ui/ActivityRow.tsx", "src/components/ui/DateTile.tsx", "src/lib/carousel.ts", "src/lib/useFreshActivities.ts", "src/lib/work-build.ts", "src/lib/work.ts", "src/locales/en.ts", "src/locales/types.ts"]
covered_digest: "v4:sha256:afc665dfa1ef1819570d7f441fbe4d3b113834fa68941406b95437bf3122ae70"
behavior_unverified: 0
overrides_applied: 0
advisory: []
human_verification:
  - test: "Open the Cloudflare preview built against the real backend (phase 18 deployed, a few published rows on the sheet). Follow the Our work nav item to /work. Add a row to the sheet, reload /work and the homepage without a rebuild. Clear a row's Published box, reload."
    expected: "Rows are newest first and each date equals the calendar date typed in the sheet. The new row appears on /work and in the carousel after reload. The unpublished row disappears within the backend cache window. A future-dated row is not listed."
    why_human: "The production API returns 404 for /activities and /campaigns today, so only the fixture backend has been exercised. The real sheet-to-date round trip and the live refresh need the deployed backend."
  - test: "In Safari (WebKit), load /work and the homepage with the console open."
    expected: "Date tile text and date text are identical before and after hydration, with no hydration warning."
    why_human: "Backstop truth (plan 19-08). Intl month names differ between engines; the code uses long month names to avoid it, but only a WebKit run proves it."
  - test: "Carousel in Chromium, Firefox and real iPhone Safari. At 1440px, press Next four times. At 1024px and 375px, bring every card to the start edge. Swipe on touch and shift-wheel on desktop."
    expected: "About three and a half cards at 1440px, '5 / 5' with Next aria-disabled after four clicks, about 1.2 cards at 375px with arrows hidden and bars plus counter kept, card 5 snaps to the 16px gutter."
    why_human: "Backstop truths (plans 19-06, 19-08). jsdom tests stub scroll geometry; only a real browser proves scroll-snap, end padding and snap math together."
  - test: "Tab through the carousel cards in Chromium, Safari and Firefox at a narrow and a wide viewport."
    expected: "Each focused card snaps to the start edge and the amber focus ring is visible all the way around the card, including the top and bottom edges."
    why_human: "Code reading says the ring is probably clipped (19-REVIEW WR-04, see the focus-ring row in Observable Truths). Needs a browser to confirm and a CSS fix if confirmed."
  - test: "Emulate prefers-reduced-motion: reduce and press Next and Previous."
    expected: "The track jumps with no smooth scroll and no button transition."
    why_human: "Backstop truth (plan 19-06)."
  - test: "Measure the header at 320px and 360px viewports with the 'Our work' link."
    expected: "One line, at most 65px tall."
    why_human: "Backstop truth (plan 19-02). Research measured 59px; the preview confirms it."
  - test: "On the preview, check the longest real title (the 15 February Shahed replica) and the longest category value."
    expected: "The title clamps to three lines on the carousel card and the /work row at 1440px and 375px while the link's accessible name stays the full title. The badge stays on one line and the meta row wraps instead."
    why_human: "Backstop truths (plan 19-03). Line counts are rendered-layout facts."
---

# Phase 19: Our work feed Verification Report

**Phase Goal:** Visitors can browse what European Resolve has done at `/work`, newest first, reached from the nav and the homepage. Items published after the build show up on load, and a backend outage can never deploy an empty feed.
**Verified:** 2026-12-14T10:40:00Z
**Status:** human_needed
**Re-verification:** No, initial verification

## Goal Achievement

No gap was found. Every roadmap success criterion holds against the code, the unit suite and two real `next build` runs that I ran myself. The status is `human_needed` because the plans declare real-browser checks and a preview check as `verification: backstop`. Those cannot be confirmed from the codebase. One of them (carousel focus ring) is also backed by a probable defect in the CSS, listed below.

### Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | SC1: `/work` lists activities newest first. Each row shows date tile, date, category, title, and impact, summary and campaign name when present. Nav item leads there. Future-dated rows are not listed. Dates match the typed calendar date. | VERIFIED (preview confirmation is a human item) | `src/app/work/page.tsx` loads through `loadActivitiesOrThrow` and `loadCampaignsOrThrow`, then `ActivityList` renders `ActivityRow` (tile, `<time>`, badge, h2 link, impact/summary/campaign only when non-empty). `visibleActivities` filters `date <= brusselsToday()` and sorts newest first with a stable sort. `Nav.tsx` links `/work` as "Our work". My `pass` smoke build: seven fixture titles in order in `out/work.html`, the campaign line on the right row, the future title absent. Date text: I ran the formatter under `TZ=UTC`, `America/Los_Angeles`, `Pacific/Kiritimati`; all print `5 December 2026`, `28 September 2026`, `1 January 2026`, `31 December 2026`. The formatter anchors at noon UTC and pins the zone to Europe/Brussels. The backend validates the sheet date (`readCalendarDate`) and emits `YYYY-MM-DD`. |
| 2 | SC2: A row published after the build appears on load, no rebuild. A failed refresh keeps the pre-built list. | VERIFIED (live confirmation is a human item) | `useFreshActivities` fetches with `cache: "no-store"` after mount, filters with Brussels today, replaces the whole list only when the result is non-empty, and returns `initial` on its first render. `work-refresh.test.tsx` has named tests for new row appears, takedown with no merge, keep on reject, 503, malformed body, empty and all-future, day-boundary filter, limit after filter, order, unmount. Full suite passes. |
| 3 | SC3: A build with the backend stopped, or with activities or campaigns empty, fails. | VERIFIED | `work-build.ts` throws "Refusing to build" on null and on an empty campaigns list, and "empty feed" when nothing is visible. Both `/work` and the homepage await the loader. I ran `node scripts/work-build-smoke.mjs fail`: real `npm run build` against `127.0.0.1:9` exited non-zero with "Refusing to build" and the script printed `PASS fail-closed`. `.next` and `out` were removed afterwards and `git status` shows no stray change. |
| 4 | SC4: Homepage "Our work" carousel of the five latest activities (date tile, date, category, title) with an "All activities" link to `/work`. `/work` is in the sitemap. | VERIFIED | `src/app/page.tsx` slices the loader result to five and renders `ActivityCarousel` under the hero. The carousel renders `ActivityCard` (four fields only) and the `/work` link. `sitemap.ts` has the `/work` entry, 8 URLs. My `pass` smoke: `index.html has five card links`, `index.html links to /work`, `index.html omits the future activity`, `sitemap.xml lists /work`, `PASS fixture build`. |
| 5 | Carousel behaviour: scroll updates the counter, Next and Previous move one card, aria-disabled at the ends, N=0/1/many, shorter refreshed list clamps the counter. | VERIFIED at jsdom level (real scroll geometry is a human item) | `ActivityCarousel.tsx`, `carousel.ts` (`nearestIndex`, `stepTarget`) and `work-carousel*.test.ts(x)` exercise the transitions with stubbed scroll geometry. All pass. Real scroll-snap behaviour is a declared backstop. |
| 6 | Field contract: cards and rows render only the seven wire fields as React text (no HTML, no Markdown), the carousel card shows no impact, summary or campaign, a campaign slug never prints as a name, and the link target is always `/work/<encoded slug>`. | VERIFIED | `ActivityCard`/`ActivityRow` read only the fields they show. `campaignName` uses `Object.hasOwn`. `activityHref` encodes the slug. `work-cards.test.tsx` covers `<img onerror>` text, extra keys such as `place` and `partners`, and the no-impact rule. Pass. |
| 7 | Build and browser print the same date text (hydration safety). | VERIFIED in Node (WebKit is a human item) | Same `Intl.DateTimeFormat` with explicit `timeZone` and long month in `work.ts`. Verified under three process time zones above. Safari hydration is a declared backstop. |
| 8 | Keyboard focus ring surrounds the whole carousel card. | UNCERTAIN (WARNING) | `.card:has(a:focus-visible)` draws an outline (`ActivityCard.module.css:44`). `.track` is `overflow-x: auto` (so `overflow-y` computes to `auto`) with `padding: 0`, and `.item` has `padding: 0` (`ActivityCarousel.module.css:130-161`). An outline outside the track's padding box is clipped, so the top and bottom edges and the offset gap are probably cut. The left and right sides keep their room. I did not open a browser. Routed to human verification. Does not touch FEED-01 to FEED-06 text. |
| 9 | Header stays one line and at most 65px tall at 320px and 360px with the "Our work" link. | UNCERTAIN (backstop) | `Nav.module.css` carries the `padding-inline` rule at 22.5rem, pinned by `nav-css.test.ts` (passes). Height is a browser measurement the plan declared as backstop. |

**Score:** 7/9 truths verified (0 present, behaviour-unverified; 2 uncertain, both routed to human verification)

### Review warnings judged against the must-haves

| Finding | Breaks a stated requirement or must-have? | Judgement |
| ------- | ----------------------------------------- | --------- |
| WR-01 timeout cleared before the body read (`work.ts:24`) | No. Real defect: a backend that sends headers and stalls the body is not bounded by the 10 s timeout, so a build could hang. FEED-05 says the build fails and the previous deployment stays live. A hung Cloudflare build still ends without deploying, and a stalled browser refresh leaves the pre-built list. The one plan truth that mentions a 10 s timeout covers the hang-before-headers case, which holds. | WARNING, fix recommended. Not a blocker. |
| WR-02 rows cast without validation | No. A `null` element throws inside `visibleActivities` at build, which fails the build closed. In the browser it becomes an unhandled rejection and the pre-built list stays. A row with a missing `slug` or `title` would render, but 19-CONTEXT makes the backend the trust boundary that owns the wire types, and the plans do not require site-side row validation. | WARNING. |
| WR-03 non-ISO date strings visible | No for the shipped system. `backend/src/activities.ts` validates the date with `readCalendarDate` and skips rows with invalid or missing dates, so the wire only carries `YYYY-MM-DD`. The site-side gap matters only if the backend contract changes. | WARNING. |
| WR-04 probable focus-ring clip | Touches plan 19-03's focus-ring truth and plan 19-06's backstop for it, not FEED-01 to FEED-06. My CSS reading agrees with the reviewer. | WARNING, human check item 4. |
| UI-REVIEW: tile can outgrow the 3/2 slot at 320px, `--font-semibold` undefined, unthrottled `onScroll` | No. Visual polish and token hygiene. `--font-semibold` also affects older components outside this phase. | WARNING (cosmetic). |

`19-REVIEW-DISPOSITION.md` records all nine review findings as `open`. Nothing was fixed or deferred in the phase.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `src/lib/work.ts` | Types, fetchers, date helpers, filter, name map, `activityHref`, `fillTemplate` | VERIFIED | All twelve exports present and used. |
| `src/lib/work-build.ts` | `server-only`, throwing loaders | VERIFIED | Contains "Refusing to build", used by `/work` and the homepage. |
| `src/lib/useFreshActivities.ts` | Refresh hooks | VERIFIED | Used by `ActivityList` and `ActivityCarousel`. |
| `src/lib/carousel.ts` | Snap math | VERIFIED | Used by `ActivityCarousel`. |
| `src/app/work/page.tsx` | Fail-closed page with metadata | VERIFIED | Real data path, no stubs. |
| `src/app/page.tsx` | Homepage carousel | VERIFIED | Async, fail-closed, hero untouched. |
| `src/app/sitemap.ts` | `/work` entry | VERIFIED | |
| `src/components/layout/Nav.tsx` | "Our work" link | VERIFIED | `t("work.heading")` links to `/work`. |
| `ActivityCard`, `ActivityRow`, `ActivityMeta`, `DateTile`, `ActivityList`, `ActivityCarousel` and their CSS | Components | VERIFIED | Imported and rendered on the two pages. |
| `src/locales/en.ts`, `types.ts` | Nine `work.*` keys | VERIFIED | Present, em-dash test passes. |
| `scripts/work-build-smoke.mjs` | `fail`, `pass`, `serve` | VERIFIED | Both `fail` and `pass` ran green here. |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `work-build.ts` | `work.ts` | `visibleActivities(list, brusselsToday())` | WIRED |
| `work.ts` | `volunteer.ts` | `BACKEND_URL` | WIRED |
| `work/page.tsx` | `work-build.ts` | `loadActivitiesOrThrow()` and `loadCampaignsOrThrow()` | WIRED |
| `ActivityList` | `useFreshActivities` | both hooks | WIRED |
| `ActivityList` | `ActivityRow` | `campaignLine` built with `campaignName` and `fillTemplate` | WIRED |
| `ActivityCarousel` | `carousel.ts` and `useFreshActivities(initial, 5)` and `ActivityCard` | | WIRED |
| `page.tsx` | `work-build.ts` and `ActivityCarousel` | `(await loadActivitiesOrThrow()).slice(0, 5)` | WIRED |
| `Nav.tsx` | `en.ts` | `work.heading` | WIRED |
| smoke script | build output | "Refusing to build" assertion | WIRED (ran) |

### Data-Flow Trace (Level 4)

| Artifact | Data variable | Source | Real data | Status |
| -------- | ------------- | ------ | --------- | ------ |
| `/work` list | `activities` | `GET /activities` through `fetchList`, then filter and sort | Yes (fixture build showed the titles in HTML) | FLOWING |
| Row campaign line | `campaignNames` | `GET /campaigns` | Yes | FLOWING |
| Homepage carousel | `activities` | same loader, sliced to five | Yes | FLOWING |

The real production API returns 404 for both routes today, so live data has not flowed yet (human item 1).

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Full unit suite | `npx vitest run` | 30 files, 568 tests passed | PASS |
| Types | `npm run typecheck` | exit 0 | PASS |
| Lint | `npm run lint` | exit 0 | PASS |
| Fail-closed build | `node scripts/work-build-smoke.mjs fail` | `PASS fail-closed`, artefacts cleaned | PASS |
| Healthy build against fixture backend | `node scripts/work-build-smoke.mjs pass` | all checks ok, `PASS fixture build`, artefacts cleaned | PASS |
| Date text per process time zone | node snippet under three `TZ` values | identical, correct | PASS |

I ran the full test command once, as the verifier rules require. A plain `npm run build` against the production API was not run: it fails closed by design (FEED-05) until phase 18 is deployed.

### Probe Execution

SKIPPED: the phase declares no `probe-*.sh` probes. The build smoke script is covered above.

### Requirements Coverage

Every ID in the PLAN frontmatter is accounted for in REQUIREMENTS.md, and REQUIREMENTS.md maps no further ID to phase 19 (FEED-07 maps to phase 20). No orphans.

| Requirement | Source plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| FEED-01 | 19-01, 19-03, 19-05, 19-08 | Browse `/work`, newest first, row fields | SATISFIED | Truths 1, 6; smoke `pass` |
| FEED-02 | 19-04, 19-05, 19-06, 19-07 | Activities published after the build appear on load | SATISFIED in code and jsdom; live check is human item 1 | Truth 2 |
| FEED-03 | 19-01, 19-04, 19-05, 19-06, 19-07 | Only activities dated today or earlier | SATISFIED | Build filter, refresh filter, smoke "omits the future activity" on both pages |
| FEED-04 | 19-02, 19-08 | Nav link and sitemap entry | SATISFIED | Truth 4, smoke |
| FEED-05 | 19-01, 19-04, 19-05, 19-07, 19-08 | Build fails closed, refresh failure keeps the list | SATISFIED | Truths 2, 3, real failing build. WR-01 leaves one hang edge. |
| FEED-06 | 19-03, 19-06, 19-07, 19-08 | Homepage carousel of five latest with a link to `/work` | SATISFIED | Truth 4, 5 |

### Prohibitions

All are `verification: test` and each has a wired, passing test, so none falls to the fail-closed "unverified" default: empty or failed feed fails the build (`work-build.test.ts`, `work-page.test.tsx`, `work-home.test.tsx`); future-dated rows stay out of the build list (`work-build.test.ts`) and out of the refresh (`work-refresh.test.tsx`); plain-text rendering and the seven-field limit (`work-cards.test.tsx`); takedown replace and no blank on failed refresh (`work-refresh.test.tsx`, `work-list.test.tsx`); campaign slug never printed (`work-list.test.tsx`, `work-page.test.tsx`). No judgment-tier prohibitions.

### Anti-Patterns Found

None blocking. Grep for TBD, FIXME, XXX, TODO and HACK across the phase's source files returned nothing. No stubs, hardcoded empty data flowing to render, or console-only handlers.

Minor notes:

| File | Pattern | Severity | Impact |
| ---- | ------- | -------- | ------ |
| `src/__tests__/work-lib.test.ts` | Plan 19-01 promised a `TZ=UTC / America/Los_Angeles / Pacific/Kiritimati` matrix for `formatActivityDate`. The test file has no such matrix. | Info | The code is zone-independent by construction and I confirmed it by hand, but nothing in the suite would catch a regression. |
| `src/__tests__/work-carousel.test.tsx` (lines 185, 307) | `expect(container).toBeTruthy()` asserts nothing (IN-05) | Info | Vacuous assertions. |
| `src/lib/useFreshActivities.ts` | No `.catch`, `limit` missing from effect deps (IN-03) | Info | Lint is clean, so no warning is printed today. |

### Human Verification Required

See the `human_verification` frontmatter list: seven items. Each is a backstop truth declared by the plans or, for the focus ring, a probable defect that needs a browser to confirm.

### Gaps Summary

No must-have failed. The phase delivers `/work`, the nav entry, the sitemap entry, the homepage carousel, the refresh-on-load replace rule and a fail-closed build, and I confirmed the fail-closed build and the healthy build with real `next build` runs. Two points need a person.

1. The real-browser and preview checks the plans recorded as backstops, plus the preview round trip against the real sheet once phase 18 is deployed.
2. WR-04: the carousel focus ring is probably clipped at the top and bottom of each card. If a browser confirms it, fix it with block padding on `.track` and an offsetting negative margin, as 19-REVIEW suggests. WR-01 (body-read timeout) is also worth fixing before the phase 22 merge, because by then every push to `main` runs a fail-closed build.

---

_Verified: 2026-12-14T10:40:00Z_
_Verifier: Claude (gsd-verifier)_
