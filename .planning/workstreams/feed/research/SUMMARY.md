# Project Research Summary

**Project:** European Resolve website, milestone v1.3 "Our work" (workstream feed)
**Domain:** Impact-first activity feed and light campaign pages on a Next.js 16 static export, content from Drive via the existing backend
**Researched:** 2026-12-06
**Confidence:** HIGH for stack and architecture (verified against the repo and a local Next 16 export experiment); MEDIUM for Cloudflare 404 serving, link previews and OPSEC/legal points

## Executive Summary

v1.3 replaces the date-ordered `/events` timeline with an "Our work" feed at `/work`: one dated activity per row, each carrying a plain-text impact line ("4 stations delivered to units in Kharkiv oblast"), plus light `/campaigns/<slug>` pages that group activities under staff-typed results. Comparable Ukrainian foundation sites (KOLO, Tviy Krok, UNITED24) converge on the same shape: the impact line is the headline, one photo, coarse location, a link to evidence, and campaign totals with an "as of" date shown next to dated update posts. That matches the locked "option C" decision.

The build is almost entirely a copy of patterns already in the repo. The backend gets `GET /activities`, `GET /activities/:slug` and `GET /campaigns` cloned from `positions.ts` (field-by-field column mapping, `published` flag, validated explicit slugs). The site pre-bakes `/work`, `/work/<slug>` and `/campaigns/<slug>`, refreshes the feed on load like `EventTimeline`, and serves slugs published after the last build through a nested `out/work/404.html` client router. Markdown bodies render through the `react-markdown` already shipped in `VolunteerClient.tsx`, moved into one shared server-compatible `ActivityBody`. The only new dependency is `remark-gfm`. Nightly rebuilds are a GitHub Actions cron plus `workflow_dispatch` POSTing a Cloudflare Pages deploy hook.

The real risks are not technical. They are publishing something that cannot be unpublished once shared: servicemember faces, unit identifiers, locations or EXIF GPS in photos (OPSEC and GDPR); inflated campaign totals (credibility); drafts or hidden internal columns leaking from the sheet. One technical trap matters a lot: the build must fail closed when the backend is down. If it copies the events convention of returning `[]`, a 03:00 rebuild during an outage would deploy an empty feed. Mitigation: ship v1.3 text-only (no images until an images phase with EXIF stripping and a photo gate), keep totals in a campaigns sheet only, map known columns only, and throw at build while degrading in the browser.

## Resolved Disagreements

1. **Where Markdown is rendered.** PITFALLS suggests the backend returns sanitised HTML, so there is one sanitiser and a smaller router bundle. STACK says to reuse `react-markdown`. **Recommend STACK.** `react-markdown` produces React elements, not an HTML string, so raw HTML is dropped by default and there is no `dangerouslySetInnerHTML`. Its `allowedElements` + scheme-allowlist `urlTransform` *is* the sanitiser, and it runs identically at build and in the browser. That meets PITFALLS' real requirement ("one function, one output, both paths") without a second safety model. The cost is about 50 KB gzip, and only on the rarely visited fresh-slug router page; pre-baked pages ship 0 KB. The backend still passes Markdown through and stays a column mapper. Its one Markdown job is stripping image nodes in v1.3 (see 2). Hard rules: never add `rehype-raw`, never use `dangerouslySetInnerHTML` for content, keep one allowlist module shared by `/volunteer` and `/work`, and cover it with XSS fixture tests.
2. **Images.** ARCHITECTURE proposes text-only v1.3 with a deferrable images phase. FEATURES lists a card photo as table stakes, and FEATURES and PITFALLS insist on EXIF/OPSEC stripping before any photo goes live. **Recommend text-only v1.3 and a separate images phase (23).** The backend strips image nodes (keeping alt text) and OG uses the site default image. Drive API image URLs point at the internal storage API, the router path cannot be EXIF-stripped without new backend work, and a leaked location cannot be recalled. Phase 23 ships card and body photos together with these gates: `sharp().rotate()` re-encode (metadata stripped) into `public/work/<slug>/<hash>.jpg`, an EXIF-absent test, a `photo_cleared` column the backend enforces, text-only images on the router path, a 1200x630 OG image, and the `/privacy` photo section with a removal route. All of them are prerequisites, not follow-ups.
3. **Campaign totals.** FEATURES and PITFALLS agree, and ARCHITECTURE concurs: totals are **staff-entered in a campaigns sheet**, never summed from impact lines. **Adopt the richer schema** over ARCHITECTURE's single `results` text column: each stat has a numeric value, a unit/currency and a label, plus an `as_of` date, status (active/completed), and an optional source. Show the currency and as-of date on the page, and convert UAH to EUR only with a stated rate and date. One `campaign` value per activity.
4. **Slug renames (minor).** PITFALLS proposes a `previous_slugs` column that generates 301s. ARCHITECTURE says never rename and add a hand line to `_redirects` if needed. **Recommend ARCHITECTURE** (no code). Revisit only if renames actually happen.
5. **OPSEC enforcement (minor).** PITFALLS wants an `opsec_checked_by` column the backend requires before publishing. FEATURES puts a `photo_cleared` gate on photos. **Recommend for v1.3:** a written OPSEC/impact-line guide in the sheet plus the `published` gate, with `photo_cleared` arriving in Phase 23. Whether delivery-type rows also need a backend-enforced OPSEC check is a decision for requirements; it costs one filter.

## Key Findings

### Recommended Stack

One new dependency; everything else is reused.

**Core technologies:**
- `react-markdown` 10.1.0 (already installed): body rendering in a server component (0 KB client JS) and in the router
- `remark-gfm` ^4.0.1 (**new**): the drive API emits GFM tables, strikethrough and task lists
- `sharp` (installed): only in Phase 23 for image re-encode, OG images and EXIF stripping
- `server-only`, `fetch` + `AbortController`: same split as `events.ts` / `events-server.ts`
- GitHub Actions `schedule` (`17 3 * * *`) + `workflow_dispatch` + `CF_PAGES_DEPLOY_HOOK` secret: rebuilds with no runtime

**Avoid:** dompurify, rehype-sanitize, rehype-raw, sanitize-html, marked/markdown-it, MDX. **Watch:** GitHub disables cron after 60 days without repo activity. The fallback is a Cloudflare Worker cron trigger.

### Expected Features

**Must have (table stakes):**
- Activity card: date, title, impact line (optional but shown when present), type label, place at a safe granularity, campaign chip
- Reverse-chronological `/work`, pre-baked plus client refresh; explicit handling of upcoming items (**decision needed**; recommend a small "Coming up" block)
- `/work/<slug>`: body, partners, evidence/source link, breadcrumbs, OG meta (description = impact line), plain intent-URL share links (no SDKs, no cookies)
- `/campaigns/<slug>`: staff-typed stats, as-of date, status, beneficiary and "we never held the money" statement, chronological update list. Run for Ukraine 2026 is the first campaign (seed from `postEvent.finalStats`), linking to the hub, which stays put
- `published` gate, known-column mapping, semantic markup (`<ol>` of `<article>`, `<time>`, `<dl>` stats)
- `/events` 301 to `/work`, nav "Our work", sitemap, migrated event rows

**Should have (differentiators, cheap):** raised vs delivered shown separately; an impact-line writing guide in the sheet; homepage "Latest work" teaser; RSS; JSON-LD; "last updated".

**Defer / anti-features:** auto-summed totals, animated counters, post translations (use a `lang` column instead), social embeds, filters/search, infinite scroll, delivery maps, donor walls, live jar balance, comments, moving the R4U hub.

### Architecture Approach

The backend is the trust boundary and owns the wire types, and the site renders those types without re-parsing. Build fetches **fail closed** (`loadActivitiesOrThrow()`, memoised per worker). Browser fetches **degrade** and keep pre-baked data.

**Major components:**
1. `backend/src/activities.ts`, `campaigns.ts`: field-by-field mapping, slug regex `^[a-z0-9]+(-[a-z0-9]+)*$` (unique, `404` reserved), date-only parsing, body from `<slug>.docx` by convention, image nodes stripped
2. `src/lib/work.ts` + `work-build.ts` (server-only, throws): shared fetch and loaders for `/work`, `/work/[slug]`, `/campaigns/[slug]` and the sitemap
3. `ActivityFeed`/`ActivityCard` (plain-text fields, no Markdown), `ActivityBody` (shared allowlist, `h1` remapped to `h2`), `WorkRouter` at `src/app/work/404/page.tsx` (reads `location.pathname`, noindex). Cards for slugs not yet built use a plain `<a>`, not `<Link>`
4. `public/_redirects`: exact `/events` and `/events/` rules only, never `/events/*` or `/work/*`

### Critical Pitfalls

1. **Empty feed deployed on a backend outage.** Throw at build and degrade only in the browser. Test: build with the backend stopped fails.
2. **Sheet/doc leaks.** Never spread rows. Hidden-column and draft fixtures run against the list, by-slug and campaign endpoints.
3. **OPSEC/GDPR in content and photos.** Name units generically, use oblast/direction at most, publish after the handover, no servicemember faces unless the beneficiary already published them, strip EXIF on every image path. Write the guide before the first real post.
4. **Redirect shadowing.** Cloudflare redirects beat assets, so no splats. Run a curl matrix on the preview (hub, `/r4u/<slug>`, `/team/...`, `/work/<built>`, `/work/not-built`).
5. **Dates and link previews.** Date-only cells; format with `timeZone: "Europe/Brussels"`; set `metadataBase` once, use absolute `og:image`, impact line as description; runbook says re-scrape after publishing.

## Implications for Roadmap

Release rule (as in v1.2): backend phases may merge to `main` when done; visitor-facing work stays on a feature branch, is verified on a Cloudflare preview, and lands in one merge at cutover.

### Phase 18: Activities and campaigns API (+ content policy)
**Rationale:** every site phase consumes these DTOs, and the fail-closed build cannot even run on a preview without them.
**Delivers:** `GET /activities`, `/activities/:slug`, `/campaigns`; drive mount config; fixture tests (hidden column, draft, bad/duplicate/reserved slug, datetime cell, unknown campaign); image-node stripping; campaigns stat schema; sheet columns, OPSEC and impact-line guide agreed.
**Avoids:** pitfalls 2, 8, 9 (policy), 10 (schema), 11.

### Phase 19: `/work` feed
**Rationale:** establishes `work.ts`/`work-build.ts` and the fail-closed policy that pages and the sitemap reuse.
**Delivers:** `/work` page, `ActivityFeed`, `ActivityCard`, upcoming block per decision, nav label, sitemap entry, a few real seed rows.
**Avoids:** pitfall 3 (empty feed), date hydration mismatch.

### Phase 20: Activity pages and fresh-slug router
**Rationale:** needs the loaders from 19; the router outcome shapes the page layout.
**Delivers:** wave 0 preview check of nested `work/404.html`; `/work/[slug]` with `generateMetadata` (`metadataBase`, canonical, OG); shared `ActivityBody` (allowlist moved out of `VolunteerClient`, XSS fixtures); `WorkRouter`; share links; sitemap slugs.
**Avoids:** pitfalls 1, 5, 7.

### Phase 21: Campaign pages
**Rationale:** small, depends on 18 and 19; can run in parallel with 20.
**Delivers:** `/campaigns/[slug]` with stat cards (reusing `AccountabilityReport` `<dl>`), as-of date, beneficiary statement, chronological activities; campaign chip on cards; Run for Ukraine row linking to the hub.
**Avoids:** pitfall 10 (test: totals render verbatim from the sheet).

### Phase 22: Cutover and rebuilds
**Rationale:** removing `/events` is only safe once `/work` holds the migrated history; 301s are sticky.
**Delivers:** event-row migration (row-count diff, impact lines where known); `/events` + `/events/` 301 with guard tests; hub breadcrumbs pointing to `/work`; deletion of the events code; `rebuild.yml`; runbook (rename policy, 60-day cron rule, publish now, takedown steps); the single merge to `main`.
**Avoids:** pitfall 4, deploy-hook leak.

### Phase 23 (deferrable): Activity images
**Rationale:** separable; text-only cards with the default OG image are a complete product, and images add a public route and EXIF/OPSEC risk.
**Delivers:** backend image proxy (filename whitelist) and Markdown rewrite; build download + `sharp().rotate()` re-encode into `public/work/<slug>/<hash>.jpg`; card photo columns (`photo`, `photo_alt`, `photo_credit`, `photo_cleared`); per-activity 1200x630 OG image under 300 KB; EXIF-absent test; router stays text-only; `/privacy` photo section with a removal route (must ship before the first photo of people).
**Avoids:** pitfalls 6, 7, 9.

### Research Flags

Needs research during planning:
- **Phase 20:** run the Cloudflare preview check (`/work/not-built` serves `work/404.html`, built pages unaffected) before planning the router UI.
- **Phase 23:** drive API `images.mount` deployment config, image sizes, whether the backend needs sharp.
- **Phase 22:** not technical. The owner decides which event rows migrate and get impact lines.

Standard patterns (skip research): Phases 18, 19, 21 (copied from positions/events/AccountabilityReport).

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Repo, npm registry, locally measured bundles; rebuild trigger MEDIUM (docs only, not run) |
| Features | MEDIUM | Observed on real foundation sites; legal/OPSEC from secondary sources |
| Architecture | HIGH | Local Next 16.3 export verified nested 404 and empty-params failure; Cloudflare serving MEDIUM until the preview check |
| Pitfalls | HIGH/MEDIUM | Repo and Cloudflare items verified; link-preview limits and OPSEC/legal MEDIUM |

**Overall confidence:** HIGH for building it; MEDIUM for content policy.

### Gaps to Address

- **Upcoming items:** "Coming up" block vs excluding future items. Decide in requirements.
- **OPSEC enforcement level:** guide only, or a backend-required check column for delivery rows. Have the European Resolve privacy owner review the OPSEC/GDPR points.
- **Rebuild trigger:** nightly plus `workflow_dispatch` is recommended; a non-GitHub editor publish button is deferred until someone asks.
- **Currency display** for R4U (UAH jar vs EUR totals): conversion basis and date.
- **Fail-closed side effect:** while the backend is down, no push to `main` deploys (team fixes included). Accepted; escape hatch `WORK_ALLOW_STALE_BUILD` is not built.
- **Takedown latency:** drive API `stale-if-error`/cache TTL can delay unpublishing; document the maximum delay in the runbook.

## Sources

### Primary (HIGH)
- Repo: `backend/src/positions.ts`, `src/lib/events*.ts`, `EventTimeline.tsx`, `VolunteerClient.tsx`, `AccountabilityReport.tsx`, `public/_redirects`, redirect guard tests
- Drive API source: `docx-read.ts`, `images.ts`, `xlsx-read.ts`, README
- Local Next 16.3.0 export experiment; Cloudflare Pages docs (redirects, nested 404, deploy hooks, limits)
- `.planning/notes/work-feed-architecture.md` (locked decisions)

### Secondary (MEDIUM)
- KOLO reports, Tviy Krok project pages; Loyens & Loeff on Belgian DPA photo decisions; Next.js `metadataBase` docs

### Tertiary (LOW)
- UNITED24 and Razom summaries; Ukrainian Volunteer Service OPSEC guide; AFU Order No. 73 (located, not read in full); WhatsApp preview size reports

---
*Research completed: 2026-12-06*
*Ready for roadmap: yes*
