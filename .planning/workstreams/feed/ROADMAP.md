# Roadmap: European Resolve Website

## Milestones

- 🚧 **v1.3 Our work** — Phases 18-22 (in progress, workstream `feed`)

v1.0 Run for Ukraine and v1.1 About Us have shipped. v1.2 Volunteer Forms (Phases 14-17) runs in parallel in flat mode; its roadmap is `.planning/ROADMAP.md`. This file covers v1.3 only.

## Phases

### 🚧 v1.3 Our work (In Progress)

**Milestone Goal:** Replace the date-ordered `/events` timeline with an impact-first "Our work" feed at `/work`, one page per activity at `/work/<slug>`, and light campaign pages at `/campaigns/<slug>`. Content comes from Drive sheets through the backend. Text only: activity images are deferred to v1.4.

**Release rule:** Every push to `main` deploys the site (Cloudflare Pages). Phase 18 changes only `backend/` (the site build ignores it; the image publishes from `backend.yml`), so it may merge to `main` when done. Phases 19-22 are visitor-facing: they stay on a feature branch, are verified on a Cloudflare Pages preview deploy, and land on `main` in one merge at the end of Phase 22.

**External dependencies and open decisions (tracked, not assumed):**
- Phase 18: the backend deployment needs drive API mounts for the activities sheet, the campaigns sheet and the body `.docx` files. The European Resolve privacy owner reviews the OPSEC and GDPR rules in the content guide before the first real post.
- Phase 19: a few real published rows must exist on the sheet so the preview build has data (the build fails closed on an empty feed).
- Phase 20, wave 0: verify on a Cloudflare preview that `/work/not-built` is served `work/404.html` while built `/work/<slug>` pages are unaffected, before the router UI is planned. Todo: `work-404-router-spike`. Fallback if Next.js reserves the `404` segment: a postbuild copy.
- Phase 21: the owner supplies the Run for Ukraine 2026 stats (value, unit or currency, label, as-of date). Stats display exactly as entered, so any UAH/EUR conversion is the owner's call, written into the label with its rate and date.
- Phase 22: the owner decides which events-sheet rows migrate and which get impact lines.

**Parallelism:** Phase 21 needs only Phases 18 and 19, so it runs in parallel with Phase 20. Its closing wave (campaign links and JSON-LD on activity pages) waits until Phase 20 has built `/work/<slug>`.

- [ ] **Phase 18: Activities and campaigns API** - Staff publish activities and campaigns in Drive sheets; the backend serves only published, validated, known-column data, plus a content guide for editors (merges to `main` when done)
- [ ] **Phase 19: Our work feed** - `/work` lists activities newest first, refreshes on load, fails the build closed on an outage, and is linked from the nav and homepage; preview only
- [ ] **Phase 20: Activity pages and fresh-slug router** - `/work/<slug>` pages with safe Markdown bodies, link previews and share links, a client router for slugs published after the build, and the RSS feed; preview only
- [ ] **Phase 21: Campaign pages** - `/campaigns` and `/campaigns/<slug>` with staff-entered stats, the never-held-the-money statement and the campaign's activities, Run for Ukraine 2026 first; preview only
- [ ] **Phase 22: Cutover, rebuilds and release** - Event rows migrated, `/events` 301s to `/work`, nightly rebuilds and a runbook, then the single merge to `main`
- [ ] **Phase 23: Homepage rework (design A)**

## Phase Details

### Phase 18: Activities and campaigns API
**Goal**: Staff publish an activity or a campaign by editing a Drive sheet, and the backend serves only published, validated, known-column data that the site can render without re-checking.
**Depends on**: Phase 13 (backend service); reuses the `positions.ts` pattern from Phase 15
**Requirements**: SRC-01, SRC-02, SRC-03, SRC-04, SRC-05, SRC-06, SRC-07, SRC-08, SRC-10
**Success Criteria** (what must be TRUE):
  1. A staff member adds a published row to the activities sheet plus a `<slug>.docx` body, and with no deploy `GET /activities` lists it and `GET /activities/<slug>` returns it with the body as Markdown, image nodes removed and alt text kept. An unpublished or unknown slug returns 404 and never appears in the list.
  2. Fixture tests show that a hidden or internal sheet column never appears in any of the three responses (only slug, title, date, category, impact, summary, campaign and, on the detail route, body are exposed), and that a row with a malformed, duplicate or reserved (`404`) slug, a category outside Street action, Fundraising, Opinion and Event, an unknown campaign, or an empty `opsec_checked` is left out and logged with its row number.
  3. `GET /campaigns` returns each published campaign with name, slug, status, beneficiary and its stats (value, unit or currency, label) plus an as-of date, exactly as typed. Every sheet date, including a datetime cell, comes back as the same calendar date with no day shift in Europe/Brussels.
  4. A browser request from a preview origin of this site's Cloudflare Pages project gets the same CORS allowance as production, while any other origin, including other `*.pages.dev` sites, gets none.
  5. An editor opening the sheet finds a content guide next to it with a reference for every column, the impact-line writing rules and the OPSEC rules (generic unit names, oblast or direction at most, publish after handover).
**Plans**: 5/5 plans executed

Plans:
**Wave 1**
- [x] 18-01-PLAN.md — Shared preview-aware origin check for GET CORS and the volunteer guard (SRC-10), wave 1
- [x] 18-02-PLAN.md — Editor content guide, four-category list and approval checkpoint, .env.example deploy order (SRC-08), wave 1

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 18-03-PLAN.md — GET /campaigns with staff-typed stats; shared sheetRows helpers (SRC-02, 04, 05, 06, 07), wave 2

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 18-04-PLAN.md — GET /activities list: category, summary, OPSEC gate on every activity, only the seven shown fields (SRC-01, 02, 05, 06, 07), wave 3

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 18-05-PLAN.md — GET /activities/:slug with docx body, images stripped, three-response leak test (SRC-02, 03, 06), wave 4

### Phase 19: Our work feed
**Goal**: Visitors can browse what European Resolve has done at `/work`, newest first, reached from the nav and the homepage. Items published after the build show up on load, and a backend outage can never deploy an empty feed.
**Depends on**: Phase 18
**Requirements**: FEED-01, FEED-02, FEED-03, FEED-04, FEED-05, FEED-06
**Success Criteria** (what must be TRUE):
  1. On the preview, a visitor follows the "Our work" nav item to `/work` and sees activities newest first. Each row shows a date tile, date, category, title, and the impact line, summary and campaign name when present, and the date matches the calendar date typed in the sheet. Activities dated after today are not listed.
  2. A row published after the preview was built appears on `/work` when the page loads, with no rebuild. If that refresh fails, the pre-built list stays on screen.
  3. A build run with the backend stopped, or with activities or campaigns coming back empty, fails, so the previous deployment stays live.
  4. The homepage shows an "Our work" carousel of the five latest activities (date tile, date, category, title) with an "All activities" link to `/work`, and `/work` is listed in the sitemap.
**Plans**: 8/8 plans executed
- [x] 19-01-PLAN.md
- [x] 19-02-PLAN.md
- [x] 19-03-PLAN.md
- [x] 19-04-PLAN.md
- [x] 19-05-PLAN.md
- [x] 19-06-PLAN.md
- [x] 19-07-PLAN.md
- [x] 19-08-PLAN.md
**UI hint**: yes

### Phase 20: Activity pages and fresh-slug router
**Goal**: Every activity has its own shareable page at `/work/<slug>`, including activities published after the last build, with a body that renders safely and a correct link preview.
**Depends on**: Phase 19 (shared loaders and cards). Wave 0 is the Cloudflare preview check of nested `work/404.html` (todo `work-404-router-spike`), which must pass before the router UI is planned.
**Requirements**: ACTP-01, ACTP-02, ACTP-03, ACTP-04, ACTP-05, ACTP-07, FEED-07
**Success Criteria** (what must be TRUE):
  1. A visitor opens a pre-built `/work/<slug>` from its card and sees title, date, category, impact line, body (or the summary when there is no document) and breadcrumbs Home > Our work > title, plus plain share links that load no third-party script and set no cookie.
  2. A `/work/<slug>` URL pasted into a link-preview debugger shows the activity title, the impact line as description and the site default image, with absolute URLs and a canonical. Every pre-built slug is listed in the sitemap.
  3. On the Cloudflare preview, `/work/<slug>` for an activity published after the build shows that activity, an unknown slug shows a not-found message, the fallback page carries `noindex`, and pre-built pages are still served as their own HTML.
  4. A body renders headings, lists, links and tables. XSS fixtures (raw HTML, `javascript:` and `data:` links) render inert, and the same body produces the same output on a pre-built page and on the fresh-slug page.
  5. A feed reader subscribed to `/work/feed.xml` lists the activities, and each item opens its `/work/<slug>` page.
**Plans**: 6/10 plans executed
**Wave 1**
- [x] 20-01-PLAN.md - Data layer: by-slug fetch with ok, not_found and unavailable, slug rules, one date rule, fail-closed per-slug loader
- [ ] 20-02-PLAN.md - Wave 0: nested 404 route and one slug page spike, fixture backend, Cloudflare preview check (human gate)
- [x] 20-03-PLAN.md - Safe Markdown body renderer, one shared policy, remark-gfm, XSS fixtures
- [x] 20-04-PLAN.md - The 19 new work.* strings and the Share row with Copy link and the WhatsApp icon
- [x] 20-05-PLAN.md - RSS feed at /work/feed.xml and the async sitemap with every activity page

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 20-06-PLAN.md - Activity article, date tile L and the left-aligned meta line

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 20-07-PLAN.md - Page shell, skeleton, not-found and unavailable states, pre-built refresh and takedown

**Wave 4** *(blocked on Wave 3 completion)*
- [ ] 20-08-PLAN.md - Fresh-slug router on work/404.html and the noindex fallback page
- [ ] 20-09-PLAN.md - Pre-built /work/<slug> page, link-preview metadata and the site-wide default image

**Wave 5** *(blocked on Wave 4 completion)*
- [ ] 20-10-PLAN.md - Build smoke on the exported files, phase gate and the UAT list
**UI hint**: yes

### Phase 21: Campaign pages
**Goal**: Visitors can see what each campaign achieved, in the staff's own verified numbers, and every activity behind it, starting with Run for Ukraine 2026.
**Depends on**: Phase 19 (and Phase 18). Runs in parallel with Phase 20; the closing wave (campaign link and JSON-LD on activity pages) starts after Phase 20 has built `/work/<slug>`.
**Requirements**: CAMP-01, CAMP-02, CAMP-03, CAMP-04, CAMP-05, ACTP-06
**Success Criteria** (what must be TRUE):
  1. A visitor opens `/campaigns` and sees every published campaign, then opens `/campaigns/<slug>` and sees name, status, beneficiary, stats with their as-of date, a statement that European Resolve never held the money, and the campaign's activities in date order.
  2. Every stat on a campaign page reads exactly as typed in the campaigns sheet (value, unit or currency, label). A test fails if a total is summed from activities.
  3. Activity cards on `/work` and activity pages link to their campaign page.
  4. The Run for Ukraine 2026 campaign page shows its staff-entered results and links to the event hub at `/events/2026-run-for-ukraine/`.
  5. Activity and campaign pages carry JSON-LD structured data that a structured-data validator accepts.
**Plans**: TBD
**UI hint**: yes

### Phase 22: Cutover, rebuilds and release
**Goal**: "Our work" replaces "Events" on production in one merge. Past events live in the feed, old links still land, and the site rebuilds itself so new posts become real pages.
**Depends on**: Phases 20 and 21
**Requirements**: CUT-01, CUT-02, CUT-03, CUT-04, CUT-05, CUT-06
**Success Criteria** (what must be TRUE):
  1. Every past event from the events sheet is reachable from `/work`: a row-count diff between the two sheets accounts for every row, and impact lines are filled where known.
  2. A curl matrix on the preview shows `/events` and `/events/` returning 301 to `/work`, while the Run for Ukraine hub and its subpages, `/r4u/<slug>`, `/team/<slug>`, a built `/work/<slug>` and a not-yet-built `/work/<slug>` behave as before. A guard test over `public/_redirects` fails on any `/events/*` or `/work/*` splat.
  3. The Run for Ukraine hub breadcrumbs lead to Our work (`/work`) instead of Events.
  4. A runbook covers publishing, the no-rename slug policy, takedown steps with their maximum delay, and the 60-day scheduled-workflow rule. After the merge, a manual run of the rebuild workflow deploys production and the nightly schedule is active, with the Cloudflare Pages deploy hook stored only as a secret.
  5. After the single merge to `main`, production serves the new pages, and nothing in the repo calls the Apps Script events code (`src/lib/events.ts`, `src/lib/events-server.ts` removed).
**Plans**: TBD

## Progress

**Execution Order:**
18 → 19 → (20 ∥ 21) → 22. Phase 18 merges to `main` on its own; 19-22 land together at the end of 22.

| Phase | Milestone | Plans | Status | Completed |
|-------|-----------|-------|--------|-----------|
| 18. Activities and campaigns API | v1.3 | 0/TBD | In Progress | - |
| 19. Our work feed | v1.3 | 0/TBD | In Progress | - |
| 20. Activity pages and fresh-slug router | v1.3 | 0/TBD | In Progress | - |
| 21. Campaign pages | v1.3 | 0/TBD | Not started | - |
| 22. Cutover, rebuilds and release | v1.3 | 0/TBD | Not started | - |

### Phase 23: Homepage rework (design A)

**Goal:** The homepage matches Figma "Homepage - A" around the Our work carousel from Phase 19: dark hero with the chevron mark and mission line, slim nav restyle, content for the "Next section" placeholder, and footer changes. Split out of Phase 19 on 2026-12-14. Source: `.planning/workstreams/feed/phases/19-our-work-feed/19-FEEDBACK-homepage-design-a.md` (open questions 5 and 6).
**Requirements**: TBD
**Depends on:** Phase 19
**Plans:** 0 plans

Plans:
- [ ] TBD (run /gsd-plan-phase 23 to break down)
