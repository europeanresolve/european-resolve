# Phase 19: Our work feed - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md; this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 19-our-work-feed
**Areas discussed:** Card content and look, Feed structure and copy, Homepage teaser, Refresh and takedown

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
