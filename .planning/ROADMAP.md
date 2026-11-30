# Roadmap: European Resolve Website

## Milestones

- ✅ **v1.0 Run for Ukraine** — Phases 1-10 (shipped 2026-11-14)
- ✅ **v1.1 About Us** — Phases 11-13 (shipped 2026-11-30)
- 🚧 **v1.2 Volunteer Forms** — Phases 14-17 (in progress)

## Phases

<details>
<summary>✅ v1.0 Run for Ukraine (Phases 1-10) — SHIPPED 2026-11-14</summary>

- [x] Phase 1: Static Event Pages (4 plans)
- [x] Phase 2: Backend API & Registration (3 plans)
- [x] Phase 02.1: Replace Monobank jar with WhyDonate (4 plans)
- [x] Phase 3: Fundraising Pages & Live Progress (4 plans)
- [x] Phase 4: Polish, Communications & Post-Event Readiness (4 plans)
- [x] Phase 04.1: Registration Confirmation Emails (2 plans)
- [x] Phase 5: i18n Translations (4 plans)
- [x] Phase 6: WhyDonate Widget Auto-Detection (3 plans)
- [x] Phase 06.1: Tier amount enforcement & effective-tier policy (3 plans)
- [x] Phase 7: Run for Ukraine Events Listing (3 plans)
- [x] Phase 8: Post-event registration closure (3/4 plans; 08-04 deploy wiring verify deferred as a known gap)
- [x] Phase 9: Post-event thank-you email (shipped outside GSD, `e50fde3`)
- [x] Phase 10: Hurkit deployment update blast (shipped outside GSD, `69c5a2f`)

Full details: `.planning/milestones/v1.0-ROADMAP.md`

</details>

<details>
<summary>✅ v1.1 About Us (Phases 11-13) — SHIPPED 2026-11-30</summary>

- [x] Phase 11: About section mechanics (5 plans) — completed 2026-11-16
- [x] Phase 12: Final copy, legal footer and release (4 plans) — completed 2026-11-29
- [x] Phase 13: Backend service, Docker image and CI split (3 plans) — completed 2026-11-30

Full details: `.planning/milestones/v1.1-ROADMAP.md`

</details>

### 🚧 v1.2 Volunteer Forms (In Progress)

**Milestone Goal:** Let volunteers apply through a form on european-resolve.org, with submissions stored through the internal drive API and open positions served from `positions.xlsx`.

**Release rule:** Every push to `main` deploys the site (Cloudflare Pages). Phases 14 and 15 change only `backend/` (the site build ignores it; the image publishes from `backend.yml`), so they may merge to `main` as they finish. From Phase 16 on, everything a visitor can see (the volunteer page, the updated `/privacy`) stays on a feature branch and is verified on a Cloudflare preview deploy. Phase 17 is the single merge to `main`, made only after the retention procedure is rehearsed.

**External dependencies (tracked, not assumed):**
- Drive API plan `04-01` (sheet tracer, repo `mailbox-org-drive-rest-api`) must be done before Phase 15 starts. Todo: `drive-api-sheets-tracer-first`.
- Drive API GDPR erasure must be brought forward, or a manual erasure procedure must be agreed, before Phase 17 can pass. Todo: `drive-api-erasure-for-retention`. Decide early; it does not block Phases 14-16.

- [x] **Phase 14: Volunteer submission route** - Backend accepts, validates and stores volunteer submissions on a public route; the storage API stays internal (completed 2026-11-30)
- [x] **Phase 15: Open positions API** - `GET /positions` from `positions.xlsx`; a submission must name exactly one listed position (blocked on drive API plan 04-01) (completed 2026-11-30)
- [ ] **Phase 16: Volunteer form page** - Localized static page with the form and positions (pre-rendered, refreshed client-side), or a notice when none are open; preview only
- [ ] **Phase 17: Privacy, retention and go-live** - Rehearsed one-month erasure procedure, updated `/privacy`, and the single merge to `main` (blocked on drive API erasure decision)

## Phase Details

### Phase 14: Volunteer submission route
**Goal**: A public backend route accepts volunteer submissions, validates them at its own trust boundary and stores them in a dedicated volunteer collection through the internal drive API; browsers never reach the storage API. The position field is schema-checked here; membership in the open list is enforced in Phase 15.
**Depends on**: Phase 13 (backend service and Docker image)
**Requirements**: BACK-01, BACK-02, BACK-03, BACK-04
**Success Criteria** (what must be TRUE):
  1. A valid JSON submission POSTed to the public route with `Origin: https://european-resolve.org` is stored as exactly one record in the volunteer collection and returns a minimal success response.
  2. A request with the wrong content type, an oversized body, or a payload that fails the schema is rejected with a 4xx and the collection's record count does not change.
  3. A request from any other origin receives no CORS allowance, and no anonymous create on `storage.european-resolve.org` is reachable from the internet; only the backend holds the storage API key.
  4. A submission with the honeypot field filled, or a burst from one IP above the rate limit, stores nothing.
**Plans:** 3/3 plans complete

Plans:
**Wave 1**
- [x] 14-01-PLAN.md — Tracer: valid submission stored through the drive API, storage failures as 503, storage env required (BACK-02)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 14-02-PLAN.md — JSON only, 8 KB limit, strict D-12 schema with field-level errors (BACK-01)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 14-03-PLAN.md — Origin guard and preflight, honeypot, 10/h per-IP limit, TRUST_PROXY client IP (BACK-03, BACK-04)

### Phase 15: Open positions API
**Goal**: The backend serves the currently open positions from `positions.xlsx`, and only a submission that names exactly one of them is accepted.
**Depends on**: Phase 14; external: drive API plan `04-01` (sheet tracer) complete in `mailbox-org-drive-rest-api`
**Requirements**: POS-01, POS-02
**Success Criteria** (what must be TRUE):
  1. `GET /positions` returns title, description, time commitment, location and optional deadline for each listed position, and adding or removing a row in `positions.xlsx` changes the response.
  2. A submission naming exactly one currently listed position is stored with that position.
  3. A submission naming no position, several positions, an unknown position, or a position since removed from the sheet is rejected and nothing is stored.
**Plans:** 2/2 plans complete

Plans:
**Wave 1**
- [x] 15-01-PLAN.md — Tracer: GET /positions from the drive API sheet; parsing rules, 503 on an unreadable sheet, 60 s caching, CORS for allowed origins (POS-01)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 15-02-PLAN.md — Submissions accept only a currently listed position; 503 when the sheet is unreadable; one allowed-origin list for POST and GET; startup env guard and docs (POS-02)

### Phase 16: Volunteer form page
**Goal**: On a Cloudflare preview deploy of the feature branch, a visitor can open the volunteer page, choose one open position and apply through an accessible form; when no position is open they see a notice instead of the form. Nothing is merged to `main`; production is unchanged at phase end.
**Depends on**: Phase 15 (and Phase 14)
**Requirements**: FORM-01, FORM-02, FORM-03, FORM-04, POS-03, POS-04
**Success Criteria** (what must be TRUE):
  1. The pre-rendered HTML of the volunteer page already lists the open positions (visible with JavaScript off), and after load the list refreshes from `GET /positions`, so a row added or removed in `positions.xlsx` shows on reload without a new site build.
  2. A visitor can pick one position, enter name, email, optional phone, city/country, languages (en/fr/nl/de/uk), how they would like to help and availability, tick the single consent to store their data so the team can contact them about volunteering, and submit; there is no newsletter checkbox, and a missing required field or consent blocks submission with an inline message.
  3. After submitting, the visitor sees a success message, or an error message (network failure, validation, rate limit) with their entries kept; both states are announced to assistive technology and the whole form works by keyboard.
  4. With no open positions, the page shows a "no open positions" notice and no form.
  5. The page is part of the static export and ships in English, with every string behind `volunteer.*` locale keys so fr, nl, de and uk can be added later without code changes (translations deferred, see 16-CONTEXT D-03); no user-facing copy contains an em dash.
**Plans:** 1/4 plans executed

Plans:
**Wave 1**
- [x] 16-01-PLAN.md — Tracer: /volunteer pre-renders open positions from GET /positions; browser refresh, checking/empty/load-error states, restricted markdown, 66 English volunteer.* keys (POS-03, POS-04, FORM-04)

**Wave 2** *(blocked on Wave 1 completion)*
- [ ] 16-02-PLAN.md — Tracer: send an application and see the thank-you panel; full field set, client checks and error summary, Apply from a card (FORM-01, FORM-02, FORM-03)
- [ ] 16-04-PLAN.md — Tracer: /volunteer in the exported sitemap with an English copy guard; page layout and dark error colour (FORM-04)

**Wave 3** *(blocked on Wave 2 completion)*
- [ ] 16-03-PLAN.md — Tracer: focused send-error notice and no double submits; server field errors and closed-position refetch; phase gate with D-20 manual checks (FORM-03, POS-03)
**UI hint**: yes

### Phase 17: Privacy, retention and go-live
**Goal**: Volunteer data can be deleted within one month, or earlier on request, by a documented and rehearsed procedure; `/privacy` describes the form truthfully; and the volunteer page and the updated `/privacy` go live together in one merge to `main`.
**Depends on**: Phase 16; external: drive API GDPR erasure brought forward, or a manual erasure procedure agreed (todo `drive-api-erasure-for-retention`). Phase 17 cannot pass without one of the two.
**Requirements**: PRIV-01, PRIV-02
**Success Criteria** (what must be TRUE):
  1. A written retention procedure is in the repo and a named team member can follow it for both the one-month sweep and an earlier deletion on a volunteer's request.
  2. Run on a test submission, the procedure leaves no trace of it in the collection, the spreadsheet mirror, the Drive trash or the old file versions (or, if the drive API erasure is used, its documented call achieves the same).
  3. On the preview deploy, `/privacy` describes the volunteer form, its purpose (contacting the volunteer about volunteering), who can open the submissions, the one-month retention and how to ask for earlier deletion.
  4. After the single merge to `main`, european-resolve.org serves the volunteer page and the updated `/privacy` from the same deploy, and a final end-to-end submission from production lands in the collection and is then erased by the documented procedure.
**Plans**: TBD

## Progress

| Phase | Milestone | Plans | Status | Completed |
|-------|-----------|-------|--------|-----------|
| 1-10 | v1.0 | see archive | Complete | 2026-11-14 |
| 11-13 | v1.1 | 12/12 | Complete | 2026-11-30 |
| 14. Volunteer submission route | v1.2 | 3/3 | Complete    | 2026-11-30 |
| 15. Open positions API | v1.2 | 2/2 | Complete    | 2026-11-30 |
| 16. Volunteer form page | v1.2 | 0/TBD | In Progress | - |
| 17. Privacy, retention and go-live | v1.2 | 0/TBD | Not started | - |
