---
phase: 20-activity-pages-and-fresh-slug-router
plan: 04
subsystem: ui
tags: [share-links, clipboard, i18n, tdd, css-modules, sharp]
requires: []
provides:
  - "19 new work.* keys in WorkLocale and en.ts (28 total), pinned verbatim in work-copy.test.ts"
  - "ShareLinks({ title, url, labels }), shareTargets(title, url), type ShareLabels: client component, five prerendered intent links plus client-only Copy link"
  - "ShareLinks.module.css: 44px targets, token colours, focus ring, reduced-motion safe"
  - "public/icons/whatsapp-sig.png and scripts/make-whatsapp-icon.mjs (deterministic)"
affects: [20-06, 20-07, 20-08, 20-09, 20-10]
tech-stack:
  added: []
  patterns: ["server-rendered links with a client-only enhancement gated by useEffect", "icon generated from a committed sharp script"]
key-files:
  created:
    - src/components/ui/ShareLinks.tsx
    - src/components/ui/ShareLinks.module.css
    - src/__tests__/share-links.test.tsx
    - public/icons/whatsapp-sig.png
    - scripts/make-whatsapp-icon.mjs
  modified:
    - src/locales/types.ts
    - src/locales/en.ts
    - src/__tests__/work-copy.test.ts
key-decisions:
  - "Copy link status and button share one state, so ShareLinks is a single use client file; the first render has no button so server HTML and hydration match"
  - "The canonical url prop is the only value shared or copied; the component never reads location or storage"
  - "WhatsApp glyph is a bubble ring with a lower-left tail and a handset, 28x30 px centred, close to linkedin-sig.png (30x28)"
requirements-completed: []
status: complete
commits: 6
plan_head_before: fe3ce1cf178ad299341658b1e6b0a06e667703a3
plan_head_after: a6aeb6cf0ab6cab00584acc6a19d752405b7076f
actuals:
  tokens: 9000
  tasks: 3
  commits: 6
duration: ~20min
completed: 2026-12-14
---

# Phase 20 Plan 04: Share row and phase copy Summary

The 19 new `work.*` strings are pinned and fall back to English in every locale, and `ShareLinks` renders WhatsApp, LinkedIn, Facebook, Bluesky and Email as plain encoded intent links with a client-only Copy link. ACTP-05 is not ticked: the row is not yet mounted on a page.

## Tasks and commits

| Task | RED | GREEN |
| ---- | --- | ----- |
| 1 Tracer: copy keys, five intent links | 99b1cb4 | 155e859 |
| 2 Copy link, status, focus | 72fbd2e | cfcd16c |
| 3 Styles and whatsapp-sig icon | d682592 | a6aeb6c |

## RED evidence

- Task 1 (against a stub component): 5 cases failed on assertions (copy key list, missing group, empty hrefs, undefined href, attribute check). Two cases (accessible names, no third-party) passed vacuously on an empty render and are meaningful after GREEN.
- Task 2: 6 of 8 new cases failed on assertions (no button, wrong item count). The no-clipboard and server-render cases already held by design.
- Task 3: suite failed with ENOENT on the missing CSS module and icon, i.e. on the absent artifact, not on a module import.

## Verification

- `npx vitest run`: 32 files, 712 tests pass. `npm run typecheck` and `npm run lint` exit 0.
- `grep -c '^  "work\.'` is 28 in both en.ts and types.ts.
- `node scripts/make-whatsapp-icon.mjs` run repeatedly leaves the PNG byte-identical (`git status --porcelain` empty).

## Deviations from Plan

None - plan executed as written. Task 3 is typed `auto` without `tdd`; under the active TDD mode it was still done RED then GREEN.

## Human checks outstanding

- Eyeball `public/icons/whatsapp-sig.png` next to `linkedin-sig.png` and `link-sig.png` at 100 and 300 percent (I compared it at 300 percent: recognisable bubble and handset, weight similar, glyph box 28x30 vs 30x28). It is not shipped until phase 22, so a corrected icon can still keep the filename.
- Hand check of the no-JS layout (five links, no Copy link) and the four third-party URL formats on the preview in 20-10.

## Threat flags

None. No script, iframe, form, cookie or storage access in the Share row; hosts are wa.me, www.linkedin.com, www.facebook.com, bsky.app and mailto, asserted by test.

## Known Stubs

None.

## Self-Check: PASSED

Files and commits verified present (99b1cb4, 155e859, 72fbd2e, cfcd16c, d682592, a6aeb6c).
