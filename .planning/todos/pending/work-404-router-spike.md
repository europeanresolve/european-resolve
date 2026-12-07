---
title: Spike the nested 404 router for unbuilt /work/<slug> pages
date: 2026-12-05
priority: high
resolves_phase: 20
---

Update 2026-12-06: item 1 passed on a local Next 16.3.0 export (Turbopack and webpack), no postbuild copy needed (`.planning/workstreams/feed/research/ARCHITECTURE.md`). Items 2 and 3 still need a Cloudflare preview.

Before planning the activity-pages phase, verify on a Cloudflare Pages preview:

1. A route at `src/app/work/404/page.tsx` exports as `out/work/404.html` with `output: "export"` and no `trailingSlash` (Next.js may reserve a `404` segment; if so, fall back to a postbuild copy).
2. Cloudflare Pages serves `work/404.html` (nearest 404 up the tree) for `/work/not-built-yet`, while `/work/<built-slug>` still serves its pre-baked HTML.
3. A client component there can read `location.pathname` and render fetched content.

Context: `.planning/notes/work-feed-architecture.md`
