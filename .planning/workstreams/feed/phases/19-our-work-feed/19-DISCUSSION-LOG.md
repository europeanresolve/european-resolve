# Phase 19: Our work feed - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md; this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 19-our-work-feed
**Areas discussed:** Card content and look, Feed structure and copy, Homepage teaser, Refresh and takedown
**Update 2026-12-14 areas discussed:** Card fields and impact, Photos and date tile, Homepage carousel scope, /work rows and categories (source: `19-FEEDBACK-homepage-design-a.md`)

---

## Card content and look

| Question | Options | Selected |
|----------|---------|----------|
| Card lead | Impact line as headline / Title as headline, impact highlighted / You decide | Impact line as headline |
| Extras kept | Partners line / Source link / Tags / Media links (multi) | All four |
| Thumbnails | Text-only, accept it / Keep existing thumbnails only / Pull images into v1.3 | Keep existing thumbnails only |
| Type | Badge, fixed list / Badge, free text / You decide | Badge, fixed list |
| Thumbnail rule | Backend enforces cutoff / Editorial rule only | Backend enforces cutoff |
| Tags purpose | Display only / Clickable later | Display only |
| Density | Full card / Compact card | Full card |

**Notes:** Tags, media links and legacy thumbnails need phase 18 sheet columns beyond SRC-01.

---

## Feed structure and copy

| Question | Options | Selected |
|----------|---------|----------|
| Structure | Grouped by year / One flat list / You decide | One flat list |
| Intro | Claude drafts, you review / I'll provide the copy | Claude drafts, you review |
| Card link | Link now / No link until phase 20 | Link now |
| Refresh error | Keep pre-built list silently / Show a subtle notice | Keep pre-built list silently |
| Length | Show all / Show N, then "Show older" | Show all |
| Language | English UI, i18n-ready / Switcher with all 5 locales | English UI, i18n-ready |

---

## Homepage teaser

| Question | Options | Selected |
|----------|---------|----------|
| Placement | New section below the hero / Inside the hero | New section below the hero |
| Look | Compact items / Same full cards / Mini cards with thumbnail | Compact items |
| Wording | "Latest work" + "See all our work" / Claude drafts | "Latest work" + "See all our work" |
| Data | Build-time only / Refresh on load | Refresh on load (recommendation was build-time only) |

---

## Refresh and takedown

| Question | Options | Selected |
|----------|---------|----------|
| Takedown | Fresh list wins / Merge, never remove | Fresh list wins |
| Date format | "5 December 2026" / "5 Dec 2026" / Relative | "5 December 2026" |
| Today cut | Both build and browser / Backend only | Both build and browser |

---

## Claude's Discretion

Component split and file names, layout within tokens, fetch timeouts, loader memoisation, the build-failure message, and test structure under TDD.

## Deferred Ideas

Tag pages and filtering, year grouping or "show older", a LanguageSwitcher with translated UI strings for `/work`.

Todos matched by keyword (`work-404-router-spike`, `drive-api-sheets-tracer-first`) were recorded as not folded without asking: the first belongs to phase 20 and the second is unrelated.

---

# Update 2026-12-14: homepage design A feedback

## Card fields and impact

| Question | Options | Selected |
|----------|---------|----------|
| Impact line on the carousel card | Under title, 2 lines / Not on the carousel / Impact as the headline | Not on the carousel |
| Campaign updates among the 5 latest | Yes, no tag on carousel / Yes, with a campaign tag / No, exclude updates | Yes, no tag on carousel |
| Title length | Clamp to 3 lines / No clamp / Clamp on carousel only | Clamp to 3 lines |

**Notes:** The carousel card stays at the four design A fields. Supersedes D-01 and D-02.

---

## Photos and date tile

| Question | Options | Selected |
|----------|---------|----------|
| Photo scope in v1.3 | Legacy photos + tile / Photo column for all rows / Tile only | Tile only |
| Legacy photo work in phases 18 and 22 | Drop from v1.3 / Keep columns, ignore on site / Keep and render on activity page | Drop from v1.3 |

**Notes:** The 6 existing event photos are not used in v1.3. Their columns, the cutoff env var and the resize step move to v1.4 with IMG-01 to IMG-04.

---

## Homepage carousel scope

| Question | Options | Selected |
|----------|---------|----------|
| How much of design A phase 19 builds | Carousel section only / Carousel + new hero and nav / Whole frame as drawn | Free text: create a separate phase for the main homepage rework and scope phase 19 to the carousel only |
| Mobile behaviour | As suggested / Keep arrows too / Stack as a list | As suggested |

**Notes:** The hero, mark, nav restyle, next section and footer move to a new homepage-rework phase, to be added to the roadmap.

---

## /work rows and categories

| Question | Options | Selected |
|----------|---------|----------|
| OPSEC gate without a delivery category | Internal column, hidden / Every activity needs it / Gate on Fundraising | Every activity needs it |
| API fields | Cut from the API / Keep in API, hide on site / Cut from cards, keep for pages | Cut from the API |
| Filter chips on /work | No chips in v1.3 / Yes, category chips | No chips in v1.3 |

**Notes:** Amends SRC-06 and removes SRC-09. Phase 18 needs a replan.

## Claude's Discretion (update)

- Component names, progress-indicator mechanics, carousel markup details beyond the feedback suggestions.

## Deferred Ideas (update)

- Category filter chips, photos and photo credit (v1.4), impact line on the carousel card, homepage rework (new phase).
