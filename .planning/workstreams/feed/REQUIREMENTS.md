# Requirements: European Resolve Website, v1.3 Our work

**Defined:** 2026-12-07
**Core Value:** european-resolve.org is a credible, transparent public face for the organisation: mission, people and work in one place. Links to team pages and assets keep working.
**Workstream:** `feed` (runs in parallel with v1.2 Volunteer Forms in flat mode)

Decisions: `.planning/notes/work-feed-architecture.md`. Research: `.planning/workstreams/feed/research/SUMMARY.md`.

## v1.3 Requirements

### Content source (backend)

- [x] **SRC-01**: Staff can publish an activity by adding a row to the activities sheet on Drive (slug, date, title, category, impact line, summary, campaign, published flag, `opsec_checked`); the category is one of four: Street action, Fundraising, Opinion, Event
- [x] **SRC-02**: `GET /activities` returns only published activities, with only known columns; hidden or internal sheet columns never appear in the response
- [x] **SRC-03**: `GET /activities/:slug` returns a published activity with its body as Markdown from `<slug>.docx`, image nodes removed (alt text kept); unpublished or unknown slugs return 404
- [x] **SRC-04**: `GET /campaigns` returns published campaigns with name, slug, status, beneficiary and staff-entered stats (value, unit or currency, label) plus an as-of date
- [x] **SRC-05**: Rows with a malformed, duplicate or reserved (`404`) slug, or an unknown campaign, are left out and logged with their row number
- [x] **SRC-06**: An activity or a campaign is not published until its `opsec_checked` column is filled
- [x] **SRC-07**: Sheet dates are read as calendar dates and shown in Europe/Brussels time without shifting a day
- [x] **SRC-08**: Editors have a content guide next to the sheet: column reference, impact-line writing rules and OPSEC rules (generic unit names, oblast or direction at most, publish after handover; a unit may be named when the beneficiary has already published that name, at the reviewer's judgement)
- [x] **SRC-10**: The backend accepts browser requests from Cloudflare Pages preview origins as well as production, so refresh on load works on previews

### Feed (`/work`)

- [x] **FEED-01**: Visitor can browse `/work`: activities newest first, each row showing date tile, date, category, title, and the impact line, summary and campaign name when present
- [x] **FEED-02**: Activities published after the last build appear on `/work` when the page loads, without a rebuild
- [x] **FEED-03**: Only activities dated today or earlier are listed
- [x] **FEED-04**: The nav shows "Our work" linking to `/work`, and `/work` is in the sitemap
- [x] **FEED-05**: The build fails, leaving the previous deployment live, when activities or campaigns cannot be fetched or come back empty; in the browser a failed refresh keeps the pre-built list
- [x] **FEED-06**: The homepage shows the five latest activities in an "Our work" carousel (date tile, date, category, title) with a link to `/work`
- [ ] **FEED-07**: An RSS feed of activities is available at `/work/feed.xml`

### Activity pages (`/work/<slug>`)

- [x] **ACTP-01**: Visitor can open `/work/<slug>` showing title, date, category, impact line, body (or the summary when there is no document) and breadcrumbs Home > Our work > title
- [ ] **ACTP-02**: A shared `/work/<slug>` link previews with the activity title, the impact line as description and the site default image (absolute URLs, canonical set)
- [x] **ACTP-03**: Visitor opening `/work/<slug>` for an activity published after the last build sees that activity; an unknown slug shows a not-found message; this fallback page is not indexed
- [ ] **ACTP-04**: The body renders headings, lists, links and tables; raw HTML and links other than `http(s)` and `mailto` are never rendered, with the same rules at build and in the browser
- [ ] **ACTP-05**: Visitor can share an activity through plain share links, with no third-party scripts or cookies
- [ ] **ACTP-06**: Activity and campaign pages carry JSON-LD structured data
- [ ] **ACTP-07**: Every pre-built `/work/<slug>` page is in the sitemap

### Campaigns (`/campaigns`)

- [ ] **CAMP-01**: Visitor can open `/campaigns/<slug>` showing name, status, beneficiary, stats with their as-of date, a statement that European Resolve never held the money, and the campaign's activities in date order
- [ ] **CAMP-02**: Campaign stats appear exactly as entered in the campaigns sheet, never summed from activities
- [ ] **CAMP-03**: Activity cards and activity pages link to their campaign
- [ ] **CAMP-04**: Visitor can see all campaigns listed at `/campaigns`
- [ ] **CAMP-05**: Run for Ukraine 2026 is a campaign whose page links to the event hub at `/events/2026-run-for-ukraine/`

### Cutover and freshness

- [ ] **CUT-01**: `/events` and `/events/` redirect (301) to `/work`, while the Run for Ukraine hub and its subpages, `/r4u/<slug>` and `/team/<slug>` links keep working (guard test plus a curl check on the preview)
- [ ] **CUT-02**: Existing events-sheet rows are migrated into the activities sheet (impact lines where known), and every past event is reachable from `/work`
- [ ] **CUT-03**: The Run for Ukraine hub breadcrumbs point to Our work instead of Events
- [ ] **CUT-04**: The Apps Script events code is removed once nothing uses it
- [ ] **CUT-05**: The site rebuilds nightly and on a manual trigger through a Cloudflare Pages deploy hook kept as a secret
- [ ] **CUT-06**: A runbook covers publishing, the no-rename slug policy, takedown steps with their maximum delay, and the 60-day scheduled-workflow rule

## Future Requirements

Deferred, tracked but not in this roadmap.

### Images (v1.4)

- **IMG-01**: Activity cards and bodies show photos re-encoded at build with location metadata stripped
- **IMG-02**: A photo is published only when its `photo_cleared` column is filled
- **IMG-03**: Each activity has its own 1200x630 link-preview image
- **IMG-04**: `/privacy` describes photos on the site and how to ask for removal

### Feed

- **FEED-F1**: A "Coming up" block lists future-dated activities
- **FEED-F2**: Editors without GitHub access can trigger a rebuild

### Campaigns

- **CAMP-F1**: The Run for Ukraine hub moves to `/campaigns/run-for-ukraine-2026` with 301s and `/r4u/<slug>` repointed

## Out of Scope

| Feature | Reason |
|---------|--------|
| Campaign totals computed from activities | Staff-typed totals with an as-of date are safer; summed impact lines double count and mix currencies |
| Raised vs delivered stat groups | Not selected for v1.3; one stat list per campaign |
| Translating posts into all five locales | Pre-rendered pages and link previews are English; a post in Ukrainian is written in Ukrainian |
| Social embeds, maps, donor walls, animated counters, comments | Tracking cookies with no banner, OPSEC risk, or no value at this volume |
| Filters and search on `/work` | Not needed at current volume |
| Images in v1.3 | Location metadata and OPSEC risk; deferred to v1.4 behind a clearance gate. Includes the photo and photo credit columns and the legacy event thumbnails (19 D-25) |
| SRC-09: validating a source link column | Dropped 2026-12-14: the source link, place, partners, tags and media links no longer reach the browser (19 D-31), so there is nothing to validate. Staff may keep them in the sheet for internal tracking |
| Handling or showing live donation balances | The site never touches money |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SRC-01 | Phase 18 | Complete |
| SRC-02 | Phase 18 | Complete |
| SRC-03 | Phase 18 | Complete |
| SRC-04 | Phase 18 | Complete |
| SRC-05 | Phase 18 | Complete |
| SRC-06 | Phase 18 | Complete |
| SRC-07 | Phase 18 | Complete |
| SRC-08 | Phase 18 | Complete |
| SRC-10 | Phase 18 | Complete |
| FEED-01 | Phase 19 | Complete |
| FEED-02 | Phase 19 | Complete |
| FEED-03 | Phase 19 | Complete |
| FEED-04 | Phase 19 | Complete |
| FEED-05 | Phase 19 | Complete |
| FEED-06 | Phase 19 | Complete |
| FEED-07 | Phase 20 | Pending |
| ACTP-01 | Phase 20 | Complete |
| ACTP-02 | Phase 20 | Pending |
| ACTP-03 | Phase 20 | Complete |
| ACTP-04 | Phase 20 | Pending |
| ACTP-05 | Phase 20 | Pending |
| ACTP-06 | Phase 21 | Pending |
| ACTP-07 | Phase 20 | Pending |
| CAMP-01 | Phase 21 | Pending |
| CAMP-02 | Phase 21 | Pending |
| CAMP-03 | Phase 21 | Pending |
| CAMP-04 | Phase 21 | Pending |
| CAMP-05 | Phase 21 | Pending |
| CUT-01 | Phase 22 | Pending |
| CUT-02 | Phase 22 | Pending |
| CUT-03 | Phase 22 | Pending |
| CUT-04 | Phase 22 | Pending |
| CUT-05 | Phase 22 | Pending |
| CUT-06 | Phase 22 | Pending |

**Coverage:**
- v1.3 requirements: 34 total
- Mapped to phases: 34 ✓
- Unmapped: 0

---
*Requirements defined: 2026-12-07*
*Last updated: 2026-12-14 after homepage design A feedback (SRC-01, SRC-06 amended; SRC-09 dropped)*
