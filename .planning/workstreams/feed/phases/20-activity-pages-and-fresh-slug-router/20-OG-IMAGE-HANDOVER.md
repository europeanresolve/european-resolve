````markdown
# Handover: site default link-preview image for european-resolve.org

**Repo:** /Users/serhiy/orca/workspaces/european-resolve/feed (branch `ZioHimself/feed`; do not push to `main`, every push to `main` deploys production)

## Goal

Produce the site-wide default Open Graph image that link previews (WhatsApp, LinkedIn, Facebook, Bluesky, Slack, Telegram) show for every page that has no image of its own, including every `/work/<slug>` activity page in milestone v1.3.

## Deliverable

- One file at exactly `public/og/default.png`. Phase 20 code already references this path; do not change it.
- The source you generated it from (script or SVG), committed next to it or under `scripts/`, so it can be regenerated.

## Requirements

- 1200 x 630 px PNG, under 300 KB (some WhatsApp clients drop larger preview images).
- Brand: European Resolve, a Brussels-based civil society organisation working on European security and democracy and supporting Ukraine. Use the site's design tokens: navy background `#0a1628`, amber accent `#d4a012`, paper `#f5f2eb` for text, red `#c41e3a` only as a small accent if at all. Typefaces as on the site: Source Serif 4 for the name, Inter for secondary text (both OFL, from Google Fonts).
- Content: the name "European Resolve" as the dominant element and `european-resolve.org` as secondary text. Optionally the short tagline from the root layout description ("Research, dialogue, and civic action to reinforce European security and democracy."). No other copy.
- Safe area: keep all text within the central ~1000 x 500 px; platforms crop edges (LinkedIn and some chat apps show it closer to square).
- Readable as a thumbnail at roughly 300 px wide.
- No photos of people, no flags or insignia of armed forces, no stock imagery.
- Copy rules: no em dash anywhere in the image text.
- Look at the existing `public/og/run-for-ukraine-2026.png` (1200 x 630) for the established size and tone; the default should feel like the same family but is not event-specific.

## Out of scope

- Per-activity or per-page images (deferred to v1.4).
- Wiring metadata (phase 20 does this: root layout `openGraph` and `metadataBase`, activity pages).
- Favicons or other icons.

## Acceptance

- `public/og/default.png` exists at 1200 x 630, under 300 KB.
- The user has reviewed and approved it.
- It exists before the phase 22 merge to `main`.
````
