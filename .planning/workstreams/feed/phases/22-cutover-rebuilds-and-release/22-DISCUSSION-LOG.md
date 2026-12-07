# Phase 22: Cutover, rebuilds and release - Discussion Log

**Date:** 2026-12-07
**Phase:** 22-cutover-rebuilds-and-release
**Areas discussed:** Migrating the 7 events, Event photos at cutover, Takedown + failed nightly, Old links + breadcrumbs

---

## Migrating the 7 events

### Impact lines (asked twice; first framing assumed event descriptions existed)

| Option | Description | Selected |
|--------|-------------|----------|
| Claude drafts, you approve | Drafted from description and notes per the content guide | ✓ (first ask) |
| Leave them empty | Migrate rows as-is | |
| Team writes them | Blocks on team input | |

Re-asked after finding every `description` and `notes` cell empty:

| Option | Description | Selected |
|--------|-------------|----------|
| Draft where evidence exists | R4U from final stats; street actions only where the announcement states an outcome; rest empty | ✓ |
| Run for Ukraine only | Street actions stay empty | |

### Row entry

| Option | Description | Selected |
|--------|-------------|----------|
| Prepared rows, pasted by hand | Plan produces 7 paste-ready rows, editor pastes | ✓ |
| One-off script | Script writes rows from the Apps Script JSON | |

### Bodies (asked twice for the same reason)

First ask: "One .docx body per event (copy description and notes)" was selected, on the wrong premise that descriptions existed. Superseded.

| Option | Description | Selected |
|--------|-------------|----------|
| Row-only, announcement as source | No .docx; announcement URL as source link | ✓ |
| Claude drafts short bodies | Drafted from title and announcement, user approves | |
| Team writes bodies | Blocks on team input | |

### Run for Ukraine as an activity

| Option | Description | Selected |
|--------|-------------|----------|
| Activity in its campaign | Charity-run activity in run-for-ukraine-2026 | ✓ |
| Campaign only | No feed item | |

**Notes:** Claude corrected its own earlier framing after inspecting the live events data (descriptions and notes are empty for all 7 rows).

---

## Event photos at cutover

| Option | Description | Selected |
|--------|-------------|----------|
| Accept text-only until v1.4 | Photos disappear from production until v1.4 | |
| Keep the 6 as static files | Commit already-resized, metadata-free JPGs keyed by slug | ✓ |
| Hold cutover until v1.4 | /events stays live; v1.3 not released | |

| Option | Description | Selected |
|--------|-------------|----------|
| Card and activity page | og:image stays site default | ✓ |
| Card, page and link preview | Needs 1200x630 crops | |
| Card only | Same as /events today | |

| Option | Description | Selected |
|--------|-------------|----------|
| Static map in code, Claude drafts alt | slug -> { file, alt, credit } in src/data | ✓ (superseded) |
| Empty alt (decorative) | | |

**Reconciliation (same session, after CONTEXT was first committed):** phases 18 and 19, discussed in parallel sessions, had already chosen a `legacy_thumbnail` sheet column with a date cutoff (18 D-19, 19 D-05). Re-asked:

| Option | Description | Selected |
|--------|-------------|----------|
| Follow 18/19: legacy_thumbnail column | Prepared rows carry the Drive URL; phase 22 drops the static map | ✓ |
| Keep phase 22's static map | 18 and 19 would drop legacy_thumbnail | |

| Option | Description | Selected |
|--------|-------------|----------|
| Two more sheet columns | legacy_thumbnail_alt and legacy_thumbnail_credit, same cutoff | ✓ |
| Credit only, empty alt | | |

---

## Takedown + failed nightly

| Option | Description | Selected |
|--------|-------------|----------|
| Unpublish + maintainer rebuild | Maintainer runs the workflow; worst case next nightly | ✓ |
| Pages hide themselves too | Pre-built pages check the API on load (phase 20 change) | |
| Give editors GitHub access | Full write access | |

| Option | Description | Selected |
|--------|-------------|----------|
| Cloudflare email | Dashboard notification, no code | |
| Workflow waits for the result | Polls Cloudflare API, fails the job | ✓ |
| No alerts | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Retry once after ~15 min | | |
| No retry | Fail immediately | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, that's me | GitHub default recipient (last cron editor) | ✓ |
| Also a team address | Extra email or issue step | |

---

## Old links + breadcrumbs

| Option | Description | Selected |
|--------|-------------|----------|
| Fundraise page (closed banner) | /r4u/:slug -> /events/2026-run-for-ukraine/fundraise | ✓ |
| Campaign page | /campaigns/run-for-ukraine-2026 | |
| Leave it broken | Keep the current 404 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Our work > Run for Ukraine 2026 | Reuse phase 19 nav key; translations proposed | ✓ |
| Campaigns > Run for Ukraine 2026 | Deviates from roadmap wording | |

---

## Claude's Discretion

- Slugs for the 7 events; mapping event types onto the phase 18 type list
- Cron time, polling interval and timeout, workflow file name
- Runbook location and the editor/maintainer split
- Order of deleting the events code

## Deferred Ideas

- Pre-built pages hide themselves when unpublished (faster takedown without a rebuild)
- Retry and team-address alerts for failed nightlies
- 1200x630 link-preview images for the kept photos (IMG-03, v1.4)
