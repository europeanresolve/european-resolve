---
status: testing
phase: 19-our-work-feed
source: [19-VERIFICATION.md]
started: 2026-12-14T10:45:00Z
updated: 2026-12-14T10:45:00Z
---

## Current Test

number: 1
name: Preview built against the real backend, live refresh
expected: |
  Rows are newest first and each date equals the calendar date typed in the sheet. The new row appears on /work and in the carousel after reload. The unpublished row disappears within the backend cache window. A future-dated row is not listed.
awaiting: user response

## Tests

### 1. Preview built against the real backend, live refresh
expected: Rows are newest first and each date equals the calendar date typed in the sheet. The new row appears on /work and in the carousel after reload. The unpublished row disappears within the backend cache window. A future-dated row is not listed.
how: Open the Cloudflare preview built against the real backend (phase 18 deployed, a few published rows on the sheet). Follow the Our work nav item to /work. Add a row to the sheet, reload /work and the homepage without a rebuild. Clear a row's Published box, reload.
result: [pending]

### 2. Safari hydration of date text
expected: Date tile text and date text are identical before and after hydration, with no hydration warning.
how: In Safari (WebKit), load /work and the homepage with the console open.
result: [pending]

### 3. Carousel geometry in real browsers
expected: About three and a half cards at 1440px, "5 / 5" with Next aria-disabled after four clicks, about 1.2 cards at 375px with arrows hidden and bars plus counter kept, card 5 snaps to the 16px gutter.
how: Chromium, Firefox and real iPhone Safari. At 1440px, press Next four times. At 1024px and 375px, bring every card to the start edge. Swipe on touch and shift-wheel on desktop.
result: [pending]

### 4. Carousel keyboard focus ring (review WR-04)
expected: Each focused card snaps to the start edge and the amber focus ring is visible all the way around the card, including the top and bottom edges.
how: Tab through the carousel cards in Chromium, Safari and Firefox at a narrow and a wide viewport. Code reading says the ring is probably clipped by the `.track` scroll container; if confirmed, a CSS fix is needed.
result: [pending]

### 5. Reduced motion
expected: The track jumps with no smooth scroll and no button transition.
how: Emulate prefers-reduced-motion: reduce and press Next and Previous.
result: [pending]

### 6. Header height with the "Our work" link
expected: One line, at most 65px tall.
how: Measure the header at 320px and 360px viewports.
result: [pending]

### 7. Longest title and category clamping
expected: The title clamps to three lines on the carousel card and the /work row at 1440px and 375px while the link's accessible name stays the full title. The badge stays on one line and the meta row wraps instead.
how: On the preview, check the longest real title (the 15 February Shahed replica) and the longest category value.
result: [pending]

## Summary

total: 7
passed: 0
issues: 0
pending: 7
skipped: 0
blocked: 0

## Gaps
