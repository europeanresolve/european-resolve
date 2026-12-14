# Phase 19 - UI Review

**Audited:** 2026-12-14
**Baseline:** 19-UI-SPEC.md (approved)
**Screenshots:** not captured. No dev server was started, so this is a code-only audit and every visual finding is derived from CSS and TSX.
**Interaction captures:** off (workflow.ui_interaction_capture is false). Interaction findings are code-derived.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | All `work.*` strings match the contract. No em dash or hardcoded hex found in the audited files. |
| 2. Visuals | 3/4 | The card focus ring is likely clipped by the scroll track. The date tile can outgrow its 3/2 slot at narrow widths. |
| 3. Color | 4/4 | Only tokens are used. Amber appears only on the five reserved elements, and the badge and meta use the contrast-fixed pairs from the spec. |
| 4. Typography | 3/4 | `--font-semibold` is still not defined, so the 600 weights are literals. The 13px and 15px sizes are untokenised, as the spec allows. |
| 5. Spacing | 3/4 | Spacing tokens follow the spec. The remaining issues are literal 3px, 6rem and 7rem values and one track-end formula. |
| 6. Experience Design | 3/4 | Good a11y and reduced-motion handling. The focus ring clip is the main gap, and the scroll handler is unthrottled. |

**Overall: 20/24**

---

## Top 3 Priority Fixes

1. **Focus ring on carousel cards is clipped (WARNING)**
   - `.track` sets `overflow-x: auto`, which forces `overflow-y` to `auto` too, and it has `padding: 0`. `.card:has(a:focus-visible)` draws a 2px outline with a 2px offset, so the top and bottom of the ring sit outside the track box and get clipped.
   - Keyboard users lose the card focus indicator. This is a WCAG 2.4.7 risk.
   - Fix: give `.track` `padding-block: var(--space-1)` or more, with a matching negative margin, or draw the ring inside the card with `outline-offset: -2px`.
   - Verify in a real browser.
2. **Date tile can grow past its 3/2 slot on narrow screens (WARNING)**
   - `aspect-ratio: 3/2` yields to content height. At 320px the card is `min(22rem, 80cqw)`, about 256px wide, so the slot is about 171px tall.
   - The content needs rule 3px, gap 8px, day 96px, gap 8px, month about 18px and padding 48px, about 181px. The tile and the cards grow unevenly and the 3/2 rhythm breaks.
   - Fix: scale the day numeral with `cqw`, or reduce tile padding below 22rem.
   - The `/work` row tile M has the same risk: 112px content in a 213px slot is tight but fits.
3. **`--font-semibold` is still undefined (WARNING)**
   - UI-SPEC "Rules" and Open item 7 require adding `--font-semibold: 600;` to `tokens.css`.
   - Grep of `src/styles/*.css` finds no definition. The Activity CSS sidesteps this with literal `600`, so the phase's own code works.
   - `AccountabilityReport` and `LanguageSwitcher` still reference the missing token and stay broken.
   - Fix: define the token and use it in `ActivityMeta`, `ActivityRow` and `DateTile`.

Minor:

- `onScroll` calls `setIndex` with a layout read (`offsetLeft`) on every scroll event. Throttle it with rAF or an IntersectionObserver.
- The "All activities" link is a plain `<a href="/work">`, not `next/link`. It does a full page load. This is acceptable but inconsistent with the Nav link.
- Row `.impact` and `.campaign` have no clamp. The spec accepts this as an unresolved long-text risk.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)

- `src/locales/en.ts:442-451` has `work.heading`, `work.intro`, `work.allActivities`, `work.previous`, `work.next`, `work.progress`, `work.campaign`, `work.meta.title` and `work.listIntro`. These match the contract keys and copy.
- The arrow is `<span aria-hidden="true">→</span>` (`ActivityCarousel.tsx:82`), as specified.
- No em dash and no hardcoded hex in `Activity*.tsx`, `DateTile.tsx`, the Activity CSS or `app/work`.
- No generic Submit or OK labels. Empty and error states intentionally do not ship, which matches the spec.

### Pillar 2: Visuals (3/4)

- Focal point and hierarchy follow design A: tile, then meta, then a serif title.
- The whole-card stretched link works. `.title a::after` is positioned against `.card` or `.row`, and the clamp on the `h3` does not clip it.
- Icon-only buttons have `aria-label` and `aria-controls`. The chevron is `aria-hidden`.
- Defects: the focus ring clip (fix 1) and the tile overflow (fix 2).
- Not visually verified: 3-and-a-half card visibility at 1440px, and the end inset allowing "5 / 5".

### Pillar 3: Color (4/4)

- No hex values or `rgb()` in the audited files.
- Amber is used for the heading underline, the tile rule, the tile month, the current bar and the focus ring. That is exactly the reserved list.
- The badge uses amber-100 on amber-10. The date and counter use black-80. The link uses `--color-link` and does not change colour on hover (`ActivityCarousel.module.css:68-73`). All three match the spec's contrast corrections.
- The disabled button uses black-40 on a black-10 border, as specified.

### Pillar 4: Typography (3/4)

- Sizes: 44px (`--text-display-m`), `--text-h3`, `--text-base`, `--text-caption`, literal 0.8125rem, literal 0.9375rem, and 6rem and 7rem. All are in the spec's declared set.
- Weights are 700, 600 and 500, each with a spec role.
- Gap: `--font-semibold` is not tokenised (fix 3).
- The 16px to 18px body step at 1440px and up is not explicitly set in the phase CSS. The intro and summary inherit the global body size. Verify that this is intended.

### Pillar 5: Spacing (3/4)

- All spacing uses `--space-*` tokens. Gaps, paddings and margins (24px card gap, 32px header-to-track, 24px track-to-progress, 80px and 64px section padding) match the spec.
- Literal exceptions are commented: 3px bars, 3.5rem underline, 2.75rem button, 6rem and 7rem day sizes, and the 7rem `/work` top padding.
- `--inset` uses `100cqw`. This matches the intent to avoid viewport-width drift, and the container query is set on `.section`.
- The `.title` margin-top `--space-2` after the meta row matches the spec.
- The `.item` and `.progress` rhythm is correct. Tile overflow is covered in fix 2.

### Pillar 6: Experience Design (3/4)

- Semantics: `<section aria-labelledby>`, an `<ol>` with `role="list"` and `<li>` items. No ARIA carousel roles. Bars and counter are `aria-hidden`.
- The disabled state uses `aria-disabled`, not `disabled`, so focus is kept. `step()` ignores clicks at the bounds.
- Reduced motion is covered twice: `scroll-behavior` and the button transition sit inside `prefers-reduced-motion: no-preference`, and `base.css:241` adds a global override. `scrollTo` omits `behavior`, so CSS decides.
- Mobile hides the buttons with `display: none`, which also removes them from the tab order.
- `onFocus` scrolls the focused card into view. It is correct but is not covered by an interaction capture.
- N=1 hides the arrows, bars and counter (`many` guard). `activities.length === 0` returns null.
- Gaps: the clipped focus ring (fix 1) and the unthrottled `onScroll`.
- The nav overflow backstop at 320px and 360px was not checked in a browser.

---

## Files Audited

- `/Users/serhiy/orca/workspaces/european-resolve/feed/.planning/workstreams/feed/phases/19-our-work-feed/19-UI-SPEC.md`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/ui/ActivityCarousel.tsx`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/ui/ActivityCarousel.module.css`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/ui/ActivityCard.module.css`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/ui/ActivityRow.module.css`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/ui/ActivityMeta.module.css`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/ui/DateTile.module.css`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/app/work/page.module.css`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/locales/en.ts` (work keys)
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/components/layout/Nav.tsx`
- `/Users/serhiy/orca/workspaces/european-resolve/feed/src/styles/base.css` (reduced motion)
