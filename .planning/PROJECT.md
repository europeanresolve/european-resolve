# European Resolve Website

## Current State

v1.1 About Us shipped 2026-11-30: `/about` (Mission, History, Team), "About us" nav, team profiles at `/about/team/[slug]` with 301s from the old URLs, and a `backend/` forms service shipped as a ghcr.io Docker image with its own CI. v1.0 shipped 2026-11-14 (Run for Ukraine, event completed, registration closed).

## Current Milestone: v1.2 Volunteer Forms

**Goal:** Let volunteers apply through a form on european-resolve.org, with submissions stored via the internal drive API and open positions served from `positions.xlsx`.

**Target features:**
- Backend service endpoints in `backend/` (Fastify), validating at the trust boundary and holding the drive API key; the storage API is never exposed to browsers
- Volunteer form page (static export, client submit), its storage collection, and a `/privacy` update covering the form, purpose and one-month retention
- `GET /positions` from `positions.xlsx`; one listed position per submission; the page shows "no open positions" instead of the form when none are open

**Deferred:** self-hosted ALTCHA with a replay store (seed phase 4), planned after the forms work. Source: `.planning/seeds/SEED-261129-aox-forms-backend-milestone.md`, `.planning/notes/forms-backend-architecture.md`.

## What This Is

The `european-resolve.org` website of European Resolve (Brussels-based civil society organisation): organisation pages (home, team, events, privacy) plus the Run for Ukraine 2026 event hub at `/events/2026-run-for-ukraine/`. The event hub let participants register, create personal fundraising pages, and track collective progress; donations went to the beneficiary's external collection (Hurkit, charging stations for defenders). The platform never holds, routes, or reconciles donor money.

## Core Value

european-resolve.org is a credible, transparent public face for the organisation: mission, people and work in one place. Links to team pages and assets keep working.

## Requirements

### Validated

- ✓ Event landing page with progress stats and two participation tracks — v1.0
- ✓ Track A: Tier-based registration (Supporter/Champion/Patron) — v1.0
- ✓ Track B: Self-service personal fundraising pages — v1.0
- ✓ Fundraiser pages with collective progress, share buttons, donor wall — v1.0
- ✓ Registration data persisted to Google Sheets — v1.0 (backend since removed post-closure)
- ✓ Breadcrumb navigation — v1.0
- ✓ GDPR-compliant data collection (consent, privacy notice) — v1.0
- ✓ Transparent cause/logistics fee breakdown on tier cards — v1.0
- ✓ Registration confirmation emails — v1.0
- ✓ i18n for event pages (en, fr, nl, de, uk) — v1.0
- ✓ Post-event thank-you email and Hurkit deployment update blast — shipped outside GSD after v1.0

- ✓ `/about` page with Mission, History and Team sections — v1.1
- ✓ "About us" in main navigation replacing "Team" — v1.1
- ✓ Homepage mission teaser linking to `/about` — v1.1
- ✓ Team profiles at `/about/team/[slug]` with 301s from `/team/*` and `/team` — v1.1
- ✓ Legacy `/#team` links reach `/about#team` — v1.1
- ✓ Breadcrumbs, sitemap, metadata updated for the About hierarchy — v1.1
- ✓ Backend service Docker image on ghcr.io with CI split from the site build — v1.1

### Active

- [ ] Backend form endpoints with trust-boundary validation
- [ ] Volunteer form page, storage collection and `/privacy` update (one-month retention)
- [ ] Open positions via `GET /positions`, one listed position per submission

### Out of Scope

v1.1 About Us exclusions live in `.planning/REQUIREMENTS.md`. The list below is v1.0 Run for Ukraine history.

- Payment processing on the platform — Monobank jar handles all donations
- Per-runner donation attribution — jar model provides only aggregate balance
- Belgian tax certificates — funds never pass through the NGO
- Bancontact/bank transfer — limited to what Monobank jar supports (Visa/Mastercard)
- Admin backend UI — phase 1 uses Google Sheets directly
- On-site check-in system — separate phase (during-run)
- Participant completion tracking — separate phase (during-run)
- Leaderboard — requires per-runner attribution not available in jar model
- Real PSP checkout for participation fees — decision deferred (Monobank jar for now)

## Context

**Current site:** Fully static Next.js export on Cloudflare Pages (backend API removed after event closure). Org pages are English-only; event pages are localized (en, fr, nl, de, uk). Team profiles are linked from printed business cards; member photos are hotlinked from staff email signatures.

### v1.0 Run for Ukraine (historical)

**Event details:**
- Date: 23 August 2026 (fixed)
- Venue: Brussels (exact location to be revealed shortly)
- Beneficiary: Hurkit — charging stations for defenders (humanitarian demining of liberated Ukrainian territory)
- Co-organisers: Embassy of Ukraine in Belgium, Ukrainian Voices, European Resolve, Plast

**Donation model:**
All monetary giving redirects to a single shared Monobank jar (`https://send.monobank.ua/jar/...`). The jar balance (in UAH) is the single source of truth for "amount raised." The platform's role is transparency, registration, and community-building — not money handling.

**Architecture:**
- Frontend: Static pages within existing Next.js App Router site (Cloudflare Pages)
- Backend API: GCP-hosted service (similar pattern to only-facts project)
- Data store: Google Sheets (registrations, fundraiser page data)
- Live stats: Monobank jar balance API (public balance or API token from charity)

**Design reference:**
Lovable prototype screenshots provide visual/UX reference. Implementation uses existing project's CSS Modules + tokens approach. Prototype's Tailwind-v4 tokens (`--ua-blue`, `--ua-yellow`, `--ink`, `--paper`) are translated to the project's existing design token system. The prototype's nav/header is a mock — real site's Nav/Footer/layout shell is reused.

**Tier structure (from prototype):**
- Supporter: €35 (€22 cause / €13 logistics) — race bib, finisher medal, digital certificate
- Champion: €75 (€55 cause / €20 logistics) — + technical race t-shirt, finisher pack, name on digital wall
- Patron: €150 (€120 cause / €30 logistics) — + embroidered finisher hoodie, reserved starting corral, post-race reception invite

**Open team decisions (from requirements spec):**
1. Participation fee channel — real PSP checkout for entry fees, or make participation free/donation-suggested?
2. Per-runner attribution — collective-total-only, self-reported pledges, or one jar per runner?
3. Currency display — how UAH jar balance is shown against EUR goal?
4. Donor data — accept that donor identities live with Monobank/charity, not platform?

## Constraints

- **Static export**: Frontend pages must work as pre-rendered HTML (SEO, Cloudflare Pages)
- **Every push to `main` deploys**: Cloudflare Pages builds production from `main`; unreleased work stays on a branch
- **Redirects via `public/_redirects` only**: static export cannot redirect; fragments (`#...`) never reach the server
- **Stable public URLs**: team profiles and photos are linked from printed cards and email signatures, so moved paths need 301s
- **GDPR**: Belgian NGO, data minimization, explicit consent for communications
- **Existing design system**: Must use project's CSS Modules + tokens (no Tailwind, no CSS-in-JS)
- **No payment processing**: the site never touches money (v1.0 donations went to the beneficiary's external collection)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Monobank jar for donations | Beneficiary's existing collection mechanism; no platform payment liability | — Pending |
| Static frontend + GCP API | Keeps existing Cloudflare Pages deploy; API handles dynamic operations | — Pending |
| Google Sheets for data | Team already uses Sheets for events; low-friction for non-technical coordinators | — Pending |
| English first, i18n later | Ship faster; structure supports FR/UK addition without rewrite | — Pending |
| Subpath routing | `/events/2026-run-for-ukraine/` keeps event within existing site hierarchy | — Pending |
| No per-runner attribution (v1) | Jar model doesn't support it; can add self-reported pledges later | — Pending |
| Mission on both homepage (short line) and `/about` (full) | Mission is the front door; About holds the depth | ✓ Good |
| Team profiles move to `/about/team/[slug]` with 301s | Cleaner hierarchy; Cloudflare redirects keep QR cards and old links working | ✓ Good |
| `/#team` handled client-side, not by Cloudflare | URL fragments never reach the server, so `_redirects` cannot match them | ✓ Good |
| About Us copy (Mission, History) supplied by the team | Copy owned by the org; draft mission from strategic foundations is the placeholder | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-30 after starting v1.2 Volunteer Forms milestone*
