---
phase: 20-activity-pages-and-fresh-slug-router
plan: 03
subsystem: ui
tags: [markdown, react-markdown, remark-gfm, xss, tdd, css-modules]
requires: []
provides:
  - "src/lib/markdown.ts: VOLUNTEER_ELEMENTS, ACTIVITY_ELEMENTS, urlTransform (one Markdown policy, no React)"
  - "ActivityBody({ markdown, tableLabel }): shared server-compatible renderer, no use client"
  - "ActivityBody.module.css: token-only body flow, headings, lists, blockquote, table scroll region"
affects: [20-06, 20-09, 20-10]
tech-stack:
  added: ["remark-gfm ^4.0.1"]
  patterns: ["allowlist + unwrapDisallowed + urlTransform as the only sanitiser (no rehype-raw)", "one policy module consumed by build and browser renders"]
key-files:
  created:
    - src/lib/markdown.ts
    - src/components/ui/ActivityBody.tsx
    - src/components/ui/ActivityBody.module.css
    - src/__tests__/activity-body.test.tsx
  modified:
    - package.json
    - package-lock.json
    - src/components/ui/VolunteerClient.tsx
key-decisions:
  - "h1 stays in ACTIVITY_ELEMENTS because allowedElements runs before the components heading remap (# -> h2, ## -> h3, ### to ###### -> h4)"
  - "Allowlist plus urlTransform is the whole sanitiser; no second layer, no rehype plugins"
  - "Empty or whitespace markdown returns null before the body wrapper, so no empty div"
  - "Source-text guard for the raw-HTML injection prop is scoped to Markdown-rendering files, not all of src"
requirements-completed: []
status: complete
commits: 6
plan_head_before: c76255548ea61abd69309abb7a9a5be1ed17bfd5
plan_head_after: 0573dfb4a33f77bd3bd687c3ff223cb03d84f2e0
actuals:
  tokens: 9500
  tasks: 3
  commits: 6
duration: ~14min
completed: 2026-12-14
---

# Phase 20 Plan 03: Shared activity Markdown renderer Summary

One Markdown policy module (`src/lib/markdown.ts`) now backs both `ActivityBody` (new, remark-gfm, tables, remapped headings) and the volunteer position description; raw HTML and non-http(s)/mailto links never reach the DOM.

## Tasks and commits

| Task | RED | GREEN |
| ---- | --- | ----- |
| 0 Dependency: remark-gfm | n/a | d1beac6 |
| 1 Tracer: policy module, ActivityBody, VolunteerClient import | 86d2f2d | 0ca9608 |
| 2 Safety matrix, parity, guards | ed8ede2 | none needed (see below) |
| 3 Styles and CSS contract | 7cdb3e6 | 0573dfb |

## RED evidence

- Task 1 RED (86d2f2d, against stubs): all 4 tracer cases failed on assertions (no h2, no table, no anchor, text missing), not on an import error.
- Task 2: the Task 1 implementation already satisfied every behavioural case (XSS fixtures, schemes, adjacency, heading map, order, allowlist, alignment, empty input). Two cases failed first, both test-side: the parity test (serializer wrote `<hr/>` vs `<hr>`) and the source guard (3 pre-existing files use the injection prop). Both fixed in the test, so Task 2 has a test commit and no production commit. The plan allows cases that already hold to be green.
- Task 3 RED (7cdb3e6, empty CSS module): 13 of 36 cases failed on assertions (11 needles, the body wrapper class, the table region class).

## Verification

- `npx vitest run src/__tests__/activity-body.test.tsx src/__tests__/VolunteerClient.test.tsx`: 57 passed. Full suite: 31 files, 685 tests passed.
- `npm run typecheck` and `npm run lint` exit 0.
- Acceptance greps: `"remark-gfm"` in package.json = 1, `from "@/lib/markdown"` in VolunteerClient = 1, `const MARKDOWN_ELEMENTS` = 0.
- Human check (200-character URL and wide table at 320px and 1280px) is the backstop done in 20-10; not run here.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Source-text guard scoped to Markdown-rendering files**
- **Found during:** Task 2
- **Issue:** The plan's guard scans all of `src` for the raw-HTML injection prop, but `layout.tsx` (JSON-LD), `BusinessCard.tsx` (trusted member bio, QR SVG) legitimately use it, so the test failed on code outside this plan's scope.
- **Fix:** The guard scans only files that import `react-markdown`, `remark-gfm` or `@/lib/markdown` (asserted to be at least 3 files so it cannot pass vacuously). The `rehype-raw` check on package.json is unchanged.
- **Files modified:** src/__tests__/activity-body.test.tsx
- **Commit:** ed8ede2

**2. [Rule 1 - Bug] Parity test compares DOM-normalised markup**
- **Found during:** Task 2
- **Issue:** `renderToStaticMarkup` emits `<hr/>`; jsdom `innerHTML` emits `<hr>`. Raw string equality is a false failure.
- **Fix:** The static markup is parsed into a div and its `innerHTML` compared, which is also what hydration sees.
- **Commit:** ed8ede2

The empty-input guard (`markdown.trim()`) was added in Task 3 together with the wrapper div, since it only matters once a wrapper exists.

## Requirements

ACTP-04 not ticked: plan 20-10 also lists it (visual and end-to-end verification), so it stays Pending until that plan lands.

## Known Stubs

None.

## Threat Flags

None. T-20-08 to T-20-10 mitigated as planned; T-20-11 accepted (no target attribute).

## Self-Check: PASSED

Files present: src/lib/markdown.ts, src/components/ui/ActivityBody.tsx, src/components/ui/ActivityBody.module.css, src/__tests__/activity-body.test.tsx. Commits d1beac6, 86d2f2d, 0ca9608, ed8ede2, 7cdb3e6, 0573dfb are on HEAD.
