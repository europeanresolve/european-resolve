# Phase 20: Activity pages and fresh-slug router - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 20-activity-pages-and-fresh-slug-router
**Areas discussed:** Page layout, Share links, Fresh-slug fallback, Previews and RSS

---

## Page layout

| Option | Description | Selected |
|--------|-------------|----------|
| Lead under title | Large serif lead paragraph under the H1 | ✓ |
| Highlighted callout | Amber-bordered box after the meta block | |
| In the meta block | One row among date, place, type | |

| Option | Description | Selected |
|--------|-------------|----------|
| Date · Type · Place, then Partners | One line, partners below; campaign added later | ✓ |
| Definition list | Labelled `<dl>` rows | |
| You decide | Claude picks | |

| Option | Description | Selected |
|--------|-------------|----------|
| Labelled link after body | `Source: <host>` | ✓ |
| Button near the top | "See the report" next to the impact line | |
| Generic "Read more" link | No host shown | |

| Option | Description | Selected |
|--------|-------------|----------|
| Same page, no body section | Complete record, no placeholder | ✓ |
| Short fallback sentence | "No further details were published…" | |
| No page at all | Card not clickable | |

Follow-up (after reading phase 19 and 22 contexts):

| Option | Description | Selected |
|--------|-------------|----------|
| Tags and media links after the body, before Source | body → media links → tags → Source → Share | ✓ |
| Tags in meta, links after body | | |
| Leave them off the page | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Campaign as plain text in meta | Phase 21 makes it a link | ✓ |
| Omit until phase 21 | | |

---

## Share links

| Option | Description | Selected |
|--------|-------------|----------|
| Telegram | t.me/share/url | |
| WhatsApp | wa.me | ✓ |
| LinkedIn | share-offsite | ✓ |
| Facebook | sharer.php | ✓ |
| Copy link | Small client component | ✓ |
| Email | mailto | ✓ |
| X (Twitter) | intent/post | |
| Bluesky | intent/compose | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Row of icons after source link | Reuse `public/icons/` | ✓ |
| Text links after source link | | |
| Under the impact line | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Title + URL | Preview already shows the impact line | ✓ |
| Impact line + URL | | |
| Title + impact line + URL | | |

**Telegram confirmation:** asked whether leaving Telegram out was intentional; user chose "Leave it out".
**Missing icons:** user chose to add matching PNGs (`whatsapp.png`) in the existing style.

---

## Fresh-slug fallback

| Option | Description | Selected |
|--------|-------------|----------|
| Page skeleton | Placeholder bars, no layout jump | ✓ |
| "Loading…" text | | |
| Nothing until loaded | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Identical to pre-built | | ✓ |
| Small "Just published" note | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Not-found message + link to /work | Breadcrumbs stay | ✓ |
| Redirect to /work | | |
| Site-wide 404 style | | |

**Backend down (free text):** "show baked-in content, if none - distinct message + try again button and a link to /work".
**Notes:** Clarified that the fallback page never has baked-in content, which raised whether pre-built pages refresh on load:

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, refresh on load | Edits appear before rebuild; ~50 KB renderer on every activity page | ✓ |
| No, static until rebuild | 0 KB JS for the body | |

| Option | Description | Selected |
|--------|-------------|----------|
| Refresh 404 hides the page, shows not-found | Takedown on next page load | ✓ |
| Keep baked-in content | Only a rebuild removes it | |

---

## Previews and RSS

| Option | Description | Selected |
|--------|-------------|----------|
| Generated brand card | sharp-generated 1200x630 | |
| I'll provide one | Placeholder path | |
| Reuse R4U image | | |

**User's choice (free text):** "a placeholder path and a /handover-md for an agent to prepare one".
**Notes:** The `handover-md` skill targets Exalate's cross-repo service registry and cannot be model-invoked, so a requirements-only brief in the same spirit was written to `20-OG-IMAGE-HANDOVER.md`; placeholder path `public/og/default.png`.

| Option | Description | Selected |
|--------|-------------|----------|
| Site-wide default | Root layout openGraph | ✓ |
| Only /work pages | | |

| Option | Description | Selected |
|--------|-------------|----------|
| `<Title> \| European Resolve` | og:title = title | ✓ |
| `<Title> \| Our work \| European Resolve` | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Impact line as summary, all items | Autodiscovery link | ✓ |
| Full body as content | | |
| Latest 20 only | | |

---

## Claude's Discretion

- Body element allowlist, heading remap, external link behaviour
- Future-dated slugs follow the feed's "today or earlier" rule (flag in plan)
- Component names, skeleton styling, copy strings via `t()`, timeouts, RSS generation method, test structure

## Deferred Ideas

- Telegram share target (declined for now)
- Per-activity link-preview images (v1.4, IMG-03)
- Full body in RSS items (not chosen)
