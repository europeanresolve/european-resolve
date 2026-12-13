# Homepage design A: primary features

Dec 13, 2026 · @Onyshchenko

## Decision

The homepage uses **design A**: the five latest activities in a horizontal carousel under "Our work". The design is in Figma: [Homepage – A](https://www.figma.com/design/Hd9m6alHcrdRH8ElEjI0xR?node-id=4-2), desktop frame, 1440 px wide.

The page has five parts: a slim nav, a dark hero with the name and mission line, the "Our work" carousel, a placeholder for the next section, and the footer. Design B (a vertical list) was not chosen. Its richer full-width row is reused as the activity row on the `/work` feed, on the Figma page "Our work".

## Page structure

Content sits in a 1152 px column (72rem, `--max-width-content`) with 144 px side margins. The only exception is the carousel, which runs off the right edge.

| Order | Section | Content | Treatment |
| --- | --- | --- | --- |
| 1 | Nav | "Home" on the left; "About us", "Our work" and a language switcher (EN) on the right | Resolve Black, 1 px amber bottom border at 20% opacity; the active link has a 2 px amber underline |
| 2 | Hero | "European Resolve" over two lines; "Turning Europe's concern into resolve, and resolve into action."; "More about us →" link to /about; double-chevron mark on the right | Resolve Black; title in Source Serif 4 Bold 72 px, Paper White; mission line in Inter Semi Bold 20 px, amber; mark is 300 × 260 px, amber |
| 3 | Our work | Heading, intro line, "All activities →" link, previous/next arrows, carousel of 5 activities, progress indicator | Paper White background; details in the next section |
| 4 | Next section | To be defined (the sketch shows one more section) | Dashed placeholder |
| 5 | Footer | © European Resolve VZW, info@european-resolve.org, Privacy Policy, "We don't use cookies or tracking." | Resolve Black, same content as today's footer |

The nav replaces today's "Events" link with "Our work", pointing to `/work`.

## Our work carousel

The carousel shows the 5 latest activities, newest first, from the same activity data as the `/work` feed. It is a teaser: every card leads to its activity page, and "All activities →" leads to `/work`.

- **Header row:** "Our work" in Source Serif 4 Bold 44 px with a 56 × 3 px amber underline, then the intro line "From closed-door advocacy to public campaigns, check out our latest activities:" On the right: "All activities →" and the previous/next buttons.
- **Track:** cards 352 px wide with 24 px gaps. The track starts at the content column's left edge and runs off the right edge of the page, so at 1440 px three and a half cards show. The cut-off fourth card is the cue that the row scrolls.
- **Previous/next buttons:** 44 px circles with a 1 px Black 20 border and a chevron icon. Each click moves one card.
- **Progress:** five 40 × 3 px bars, the current one amber and the rest Black 20, followed by "1 / 5".
- **Card height:** cards are top-aligned and grow with their title. A long title (the Shahed replica, 15 February 2026) makes its card taller than the others.
- **Prototype:** in Figma's prototype mode the track scrolls horizontally.

Implementation suggestions, not yet decided:

- Native horizontal scroll with CSS scroll snap, so touch swipe and trackpads work without a library.
- Disable the previous button on the first card and the next button on the last.
- Mark up the cards as a list, give the buttons labels ("Previous activity", "Next activity"), and honour reduced motion.

## Activity card

Each carousel card shows four fields: photo, date, category and title, and the whole card links to `/work/<slug>`. The field names below are today's event-sheet columns. The activities sheet should keep or map them.

| Field | Shown as | Source field | Notes |
| --- | --- | --- | --- |
| Image | 352 × 234 px (3:2), 4 px corners, cropped to fill | `thumbnail_url`, resized at build time to `/events/<date>.jpg` today | A photo taken at the activity, never its poster or announcement graphic, so the picture doesn't repeat the text below it. With no such photo, the date tile shows instead (below) |
| Date | "28 September 2026", Inter Medium 13 px, Black 60 | `date` (ISO), formatted en-GB long | Same format as today's `EventCard` |
| Category | Badge in capitals: Inter Semi Bold 12 px, Amber 100 on Amber 20 | `type`, limited to a fixed list | Four categories, to be confirmed: Street action, Fundraising, Opinion, Event |
| Title | Source Serif 4 SemiBold 22 px, Resolve Black, wraps freely | `name` | No line limit, so long titles make tall cards |

The card does not show the address.

**Date tile when there is no photo.** The tile is Resolve Black with a 40 × 3 px amber rule, the day in Source Serif 4 Bold 96 px in Paper White, and the month and year in amber capitals, Inter Semi Bold 15 px. In the mockup, Support Ukraine March (24 February 2026) uses it, and so does Stand with Oleshky (28 September 2026), whose only picture is its poster. In Figma, the "Show photo" property switches between photo and tile.

**Mockup data.** The five cards use the event sheet as of 12 December 2026: Stand with Oleshky (28 Sep), Run for Ukraine 2026 (23 Aug), Support Ukraine March (24 Feb), Four Years of War (22 Feb) and the Shahed replica (15 Feb). Once the activities sheet exists, the carols at Schuman (8 Dec), the La Libre op-ed (6 Nov) and the Run for Ukraine deployment update (12 Sep) will be the newest three.

## Our work page (/work)

The `/work` page is a vertical list of activities, newest first, and serves as the overview. Each row links to the activity's own page at `/work/<slug>`, which holds the detail. The page header is the "Our work" heading alone, with no intro text under it.

The overview shows only what European Resolve did and achieved. It is not a calendar of other organisations' events.

| Element | /work overview | Activity page |
| --- | --- | --- |
| Photo from the activity, or the date tile | Yes | Yes |
| Date | Yes | Yes |
| Category badge | Yes | Yes |
| Title | Yes, links to the activity page | Yes |
| Impact line, when filled | Yes | Yes |
| Short summary, 2–3 lines | Yes | Replaced by the full text from the .docx |
| Campaign tag, when part of a campaign | Yes | Yes |
| Photo credit | No | Yes |
| Our role | No | No, tracked internally |
| Address | No | No |
| Organisers and partners | No | No |
| Tags | No | No: site search covers the text of each activity |
| Links to announcements, event photos and press | No | No |

The backend maps only the columns the site shows: title, date, category, impact, summary, campaign, photo, photo credit and the body document. Role, organisers, address, tags and links can stay in the activities sheet for internal tracking and never reach the site.

If `/work` keeps filter chips, they follow the four categories: Street action, Fundraising, Opinion and Event.

## Design tokens and Figma components

Design A introduces no new colours or fonts: everything maps to `src/styles/tokens.css`. The Figma file mirrors those values as the colour variables "Resolve colours" (Light mode) and a set of text styles.

| Figma text style | Font | Maps to |
| --- | --- | --- |
| Display/XL | Source Serif 4 Bold 72 px, line height 110% | `--text-display-xl`, `--font-serif` |
| Heading/H2 | Source Serif 4 Bold 44 px | `--text-display-m` |
| Heading/H3 | Source Serif 4 SemiBold 22 px | `--text-h3` |
| Body/Lead | Inter Semi Bold 20 px | hero mission line (`.because` today) |
| Body/Base | Inter Regular 16 px, line height 150% | `--text-base` |
| Body/Small | Inter Regular 14 px | `--text-sm` |
| Label/Caps | Inter Semi Bold 12 px, capitals, 10% tracking | `--text-caption`, `--tracking-caps` |
| Label/Date | Inter Medium 13 px | card dates |
| Tile/Day S, M, L | Source Serif 4 Bold 96, 112 and 160 px | date tile only |

The reusable components are on the Figma page "Components":

- **Layout/Nav, Layout/Hero, Layout/Footer:** shared by every page frame.
- **Brand/Mark:** the double-chevron mark from the hand-drawn sketch, a placeholder until the symbol is final.
- **Card/Activity – carousel:** the design A card, with text properties for Date, Type (the category) and Title, plus Show photo, Tile day and Tile month.
- **Button/Carousel – previous and next, Button/Primary.**
- **Card/Activity – list** and **Data/Stat:** used on `/work` and the campaign page, not on the homepage.

## Open questions

Seven points are still open for the GSD discussion. The first two follow from the Our work decisions of 6 December 2026.

1. **Impact line on the carousel card.** Impact is meant to be a field on every activity, but the design A card has no slot for it yet. One option is the impact line under the title, clamped to two lines, shown only when filled.
2. **Campaign updates on the homepage.** Should a campaign update, such as the 12 September deployment update, count as one of the 5 latest? If it does, the card needs the campaign tag the `/work` row already has.
3. **Title length.** Titles have no line limit, so card heights vary. Clamping to three lines would keep the row even; the full title stays on the activity page.
4. **Mobile.** Only the 1440 px desktop frame exists. Suggestion: about 1.2 cards visible, swipe to scroll, arrows hidden, progress bars kept.
5. **Next section.** The sketch shows one more section under Our work; its content is still to be defined.
6. **Hero mark and nav.** The double chevron is a placeholder for the final symbol, from direction A of the visual identity proposal. The nav shows "Home" where a wordmark could go.
7. **Missing photos.** The date tile covers activities without a photo. Requiring a photo, or the organiser's announcement image with credit and permission, in the activities sheet would keep the tile rare.
