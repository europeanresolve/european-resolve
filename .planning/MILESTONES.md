# Milestones

## v1.1 About Us (Shipped: 2026-11-30)

**Phases completed:** 3 phases, 12 plans, 12 tasks

**Key accomplishments:**
- New /about page (final Mission and History copy, Team grid, canonical metadata), nav "About us", Team cards at /about/team/<slug>, homepage mission teaser, and a Map-based location.replace hop for legacy /#team and /#about links, all guarded by tests.
- Member profiles moved to /about/team/<slug> with Home > About us > name breadcrumbs and an absolute canonical; sitemap gains /about while member pages stay unlisted.
- Nine explicit Cloudflare 301 rules send /team, /team/ and each of the 7 /team/<slug> URLs to /about, with no splat so /team/<slug>.png photos keep serving, guarded by a vitest that parses the real public/_redirects.
- Phase 11 went live on production (user's call, main a5a36ee). All 26 curl matrix rows pass on european-resolve.org. One gap: `/team/<slug>/` with a trailing slash now returns 404.
- `white-space: nowrap` on nav links plus a `@media (max-width: 22.5rem)` block (gap 1rem, wordmark 1rem) keeps the fixed header on one row at 320px, proven in headless Chromium on the local export and on production.
- Phase 12: final Mission, History and legal footer copy dropped in, preview re-verified, single merge to `main`.
- Phase 13: `backend/` forms service with `GET /health`, shipped as a ghcr.io Docker image with its own `backend.yml` CI, split from the Cloudflare site build (image pushed on `main`, site CI unaffected).

**Known gaps (acknowledged at close):** Phase 13 `13-VERIFICATION.md` is `human_needed` (UAT passed 4/4); `/team/<slug>/` with a trailing slash returns 404. Deferred: todos `drive-api-erasure-for-retention`, `drive-api-sheets-tracer-first`; seed `SEED-261129-aox` (forms backend milestone).

---

## v1.0 Run for Ukraine (Shipped: 2026-11-14)

**Phases completed:** 11 phases, 38 plans, 14 tasks

**Key accomplishments:**

- Backend computes effective tier and cumulative rewards from observed payment amount; confirm-payment and email locales aligned with ADR-009.
- Registration payment widgets block step-1 advance below tier minimum, pre-fill tier price, and stash amount immediately.
- Post-payment confirmation panels display effective tier, paid amount, and cumulative rewards from confirm-payment API.
- Vitest include extended with `src/
- Generic EventCard enhancements via TDD: same-tab internal announcement links, external new-tab links with noopener, and auto-derived Upcoming badge beside type badge
- Run for Ukraine 2026 live in Events DB with Drive thumbnail pipeline; static export renders card with same-tab hub link and Upcoming badge
- EVENT_STATUS-driven write guards blocking registrations, fundraiser edits, and donor wall entries while confirm-payment and read APIs stay open
- Register page completed-mode gate with `?token=` deep-link exception so pending registrants can complete payment after closure
- Ops CLI that reads reconciled Sheets totals via getProgress() and outputs reviewable JSON for event.ts finalStats before closure deploy

### Known Gaps

Closed with acknowledged gaps (no SUMMARY.md was written for any v1.0 plan; work was largely done outside the GSD execute flow):

- Phase 8, plan 08-04: deploy wiring verify, D-19 hide zero charging-stations stat, closure ops checkpoint (not marked done)
- Plans in phases 1-5, 04.1, 06.1 are unchecked in the old roadmap although the work shipped
- Planned v1.1 post-event phases 9-10 (thank-you email `e50fde3`, Hurkit deployment update blast `69c5a2f`) shipped outside GSD after the archive; v1.1 was reassigned to About Us

---
