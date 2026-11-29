---
title: Exclude backend/** from Cloudflare Pages build watch paths
date: 2026-11-29
priority: medium
---

Every push to `main` rebuilds the Pages site, including backend-only pushes. In the Cloudflare Pages dashboard (Settings → Build → Build watch paths), exclude `backend/**`. Manual dashboard change; not stored in the repo.

Context: `.planning/notes/forms-backend-architecture.md`
