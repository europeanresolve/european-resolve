# Phase 16: Volunteer form page - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

A static-exported page at `/volunteer` where a visitor reads the open positions, picks one and applies through an accessible form that posts to the Phase 14 route; when no position is open they see a notice instead of the form. Positions are pre-rendered at build time when available and refreshed client-side from `GET /positions` (Phase 15). Requirements: FORM-01, FORM-02, FORM-03, FORM-04 (narrowed, see D-03), POS-03, POS-04.

Work stays on the `volunteer-form` branch; nothing is merged to `main` and production is unchanged at phase end. The backend is not deployed yet (D-20), so the phase is verified locally and with tests; the Cloudflare preview build must still succeed.

</domain>

<decisions>
## Implementation Decisions

### Carried forward from Phases 14 and 15
- Payload fields and limits are fixed by the backend schema (P14 D-12): `name` (1-100), `email` (up to 254), `phone?` (up to 30), `cityCountry` (up to 100), `languages` (1-5 of `en`/`fr`/`nl`/`de`/`uk`), `helpAreas` (subset of `events`/`translation`/`design`/`outreach`/`other`), `helpNote?` (up to 1000), `availability` (up to 500), `position` (title), `consent: true`, plus the honeypot field. Body limit 8 KB, JSON only.
- The page does its own light client checks; the schema is not shared with `backend/` (P14 D-14).
- Error bodies are `{ error, fields? }` (P14 D-11): `400 validation_failed` with `fields`, `429 rate_limited`, `503 storage_unavailable`, `503 positions_unavailable`. Success is `201 { id }`. A honeypot hit gets a fake `201`.
- `GET /positions` failures are `503`, never an empty list; `200 []` really means nothing is open (P15 D-14). Position text is one language, shown as-is (P15 D-03). A submission names its position by exact title (P15 D-09/D-10). Deadline is display-only (P15 D-06).
- Allowed origins: `https://european-resolve.org` plus `EXTRA_ALLOWED_ORIGINS` (P15 D-20).

### Page URL, entry points and language
- **D-01:** The page lives at `/volunteer` (`src/app/volunteer/page.tsx`). — **Reversibility:** one-way — the URL will be posted on social media; moving it later needs a 301 in `public/_redirects` (project constraint: stable public URLs).
- **D-02:** Entry points: add `/volunteer` to `src/app/sitemap.ts`. No Nav, Footer or home-page link; the team links to it from social media posts.
- **D-03:** English only for now, i18n-ready. All page copy goes through `t()` with `volunteer.*` keys added to `src/locales/types.ts` and `src/locales/en.ts`. No `LanguageSwitcher` on the page. fr/nl/de/uk translations are deferred; other locales fall back to English through the existing `tWithLocale` fallback (planner decides whether the new keys are optional in `Locale` or how the other locale files satisfy the type). This narrows FORM-04 and ROADMAP Phase 16 success criterion 5: the page is part of the static export and its strings are localizable, but only English ships in this phase. ROADMAP and REQUIREMENTS are updated to match.
- **D-04:** No `?lang=` parameter and no browser-language detection.
- **D-05:** Open Graph / Twitter metadata with a volunteer-specific English title and description. Image: an existing organisation asset. Note: there is no generic org OG image today (`public/og/` only has `run-for-ukraine-2026.png`); the planner picks an existing org asset (e.g. from `public/icons/`) or flags that one is needed.

### Showing and choosing positions
- **D-06:** Positions are shown as cards (title, description, time commitment, location, deadline). Each card has an "Apply" button that preselects that position in the form below and moves focus to the form. The form also has a position select so the choice can be changed.
- **D-07:** When exactly one position is open, it is preselected.
- **D-08:** Deadline shows as "Apply by 15 January 2027" (long English date) when set and is hidden when `null`. A past deadline still shows as-is (display-only, P15 D-06).
- **D-09:** Descriptions are rendered as markdown with `react-markdown` (new production dependency). Raw HTML stays disabled (react-markdown's default; never add `rehype-raw`). The researcher confirms the current version, ESM/static-export compatibility, and how to restrict elements to a basic subset (paragraphs, lists, bold, italic, links) and link protocols (http, https, mailto). — **Reversibility:** reversible
- **D-10:** Links in descriptions open in the same tab.

### Stale or failed positions data
- **D-11:** Build-time fetch of `GET /positions` that fails (backend down, 503, timeout, network) does **not** fail the build. The page pre-renders a neutral "checking open positions" state with no list and no form, and the client refresh fills it. A build-time `200` pre-renders the list (or the no-positions notice for `200 []`), visible with JavaScript off.
- **D-12:** The client refresh decides: `200` with positions replaces the list; `200 []` hides the list and form and shows the no-positions notice, even if the build listed some; a failed refresh keeps the build-time list.
- **D-13:** If both the build-time fetch and the client refresh fail, show an error notice ("We couldn't load the open positions") with a Retry button and the contact email. No form, because a submission can't be checked without the list.
- **D-14:** No-positions notice: text plus contact email, for example "There are no open positions right now. Check back later or write to info@european-resolve.org.", using the existing `ObfuscatedEmail` component.
- **D-15:** If a submission comes back `400` with `fields.position` (position removed after load), show "This position is no longer open" on the position field, re-fetch positions, and keep all other entries so the visitor can pick another position or see the notice.

### Form and after-submit
- **D-16:** Required: position, name, email, city/country, at least one language, availability, consent. Optional: phone, help areas (checkboxes for events/translation/design/outreach/other), help note (free text). No newsletter checkbox. A missing required field or consent blocks submission with an inline message.
- **D-17:** On success, the form is replaced by a thank-you message ("Thanks, we received your application for <position>. We will contact you by email."). Focus moves to it and it is announced to assistive technology.
- **D-18:** On error (network failure, validation, rate limit, 503), entries are kept, field errors show inline, and a summary is announced to assistive technology. The whole form works by keyboard.
- **D-19:** Claude drafts the intro (2-3 short English sentences on volunteering with European Resolve, based on PROJECT.md and the home/about copy, no em dashes). It is flagged in the plan for the user to review.

### Environment and verification
- **D-20:** The backend is not deployed yet. Phase 16 is verified locally (`next dev` plus the backend on localhost with `EXTRA_ALLOWED_ORIGINS` set for the dev origin) and with tests. The Cloudflare preview build must still succeed; with the backend unreachable it shows the D-11/D-13 states. End-to-end checking on the preview waits until the backend is up (manual step, like P14 D-04).
- **D-21:** The backend base URL comes from a `NEXT_PUBLIC_*` env var with default `https://api.european-resolve.org`, mirroring `NEXT_PUBLIC_EVENTS_API_URL` in `src/lib/events.ts`.

### Claude's Discretion
- Error message wording for each error code, honeypot field name and hiding technique (must match the backend's field name), env var name, component split and file names.
- Field order, input types and autocomplete attributes, phone input format (free text up to 30 chars).
- Client-side check details (email format, length limits mirroring the backend).
- Fetch timeout values (follow the `AbortController` pattern in `src/lib/events.ts`).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### This project
- `.planning/ROADMAP.md`: Phase 16 goal and success criteria (criterion 5 narrowed by D-03)
- `.planning/REQUIREMENTS.md`: FORM-01..04, POS-03, POS-04
- `.planning/notes/forms-backend-architecture.md`: form fields, one listed position per submission, no-positions notice
- `.planning/phases/14-volunteer-submission-route/14-CONTEXT.md`: payload schema (D-12), error bodies (D-11), honeypot (D-09), rate limit (D-10)
- `.planning/phases/15-open-positions-api/15-CONTEXT.md`: `GET /positions` failure vs empty semantics (D-14), CORS and allowed origins (D-17, D-20), title identity (D-09, D-10)

### Backend contract (read, don't change)
- `backend/src/volunteer.ts`: `volunteerBody` schema, honeypot field name, error codes
- `backend/src/positions.ts`: `GET /positions` response shape
- `backend/src/app.ts`: error handler, `400 validation_failed` shape

### Frontend patterns
- `src/app/events/page.tsx` + `src/components/ui/EventTimeline.tsx`: build-time data passed to a client component that refreshes on mount
- `src/lib/events.ts`, `src/lib/events-server.ts`: `NEXT_PUBLIC_*` URL default, `fetchWithTimeout` with `AbortController`
- `src/locales/index.ts`, `src/locales/types.ts`, `src/locales/en.ts`: `t()` / `tWithLocale` fallback to English, flat key interface
- `src/components/ui/LocaleProvider.tsx`: needed for `t()`/`useLocale` in client components
- `src/components/ui/ObfuscatedEmail.tsx`: contact email in notices
- `src/app/sitemap.ts`: sitemap entries
- `git show d9c877b^:src/components/ui/RegistrationForm.tsx` (and its `.module.css`): the deleted v1.0 form, with an error summary (`role="alert"`), `aria-invalid` fields, `noValidate` and localized messages; a starting point for the form structure

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `EventTimeline` pattern: server page fetches at build, passes `initial*` props to a `'use client'` component that refreshes in `useEffect` and keeps build data on failure. D-11/D-12 extend it with a "no build data" state and "trust live empty".
- `ObfuscatedEmail`: contact address in the D-13/D-14 notices.
- Deleted `RegistrationForm` (commit `d9c877b^`): accessible form structure with validation, error summary and submitting state.
- `Breadcrumbs` component if the page needs one.

### Established Patterns
- CSS Modules + design tokens only; focus ring amber 2px; `prefers-reduced-motion` respected.
- Graceful degradation: network failures never throw to the UI.
- Locale strings: flat `"area.key"` names in `types.ts`, every locale file implements the interface (see D-03 for the English-only handling).
- No em dash in user-facing copy (CLAUDE.md).

### Integration Points
- New route `src/app/volunteer/` (page + client components), `src/app/sitemap.ts`, `src/locales/types.ts` + `en.ts` (+ other locale files as the type requires).
- `package.json`: adds `react-markdown`.
- Calls `POST` (Phase 14 route) and `GET /positions` on the backend base URL (D-21).

</code_context>

<specifics>
## Specific Ideas

- The page will be shared on social media, so its metadata (OG title/description) matters more than for other org pages.
- "Apply" on a card should feel like a shortcut: preselect the position and focus the form, without leaving the page.

</specifics>

<deferred>
## Deferred Ideas

- fr/nl/de/uk translations of the volunteer page and a `LanguageSwitcher` on it (D-03).
- `?lang=` link parameter or browser-language detection so social posts in other languages open in that language (D-04).
- A dedicated volunteer OG image (D-05).
- Nav / Footer / home links to `/volunteer` (D-02): not wanted now.

### Reviewed Todos (not folded)
- `drive-api-sheets-tracer-first`: already satisfied (drive API Phase 4 complete), as noted in Phase 15.
- `drive-api-erasure-for-retention`: belongs to Phase 17 (PRIV-02).

</deferred>

---

*Phase: 16-volunteer-form-page*
*Context gathered: 2026-11-30*
