# Phase 16: Volunteer form page - Research

**Researched:** 2026-11-30
**Domain:** Next.js 16 static export page with build-time data, client refresh and an accessible cross-origin form
**Confidence:** HIGH (backend contract and frontend patterns read from source this session; two Next/CORS behaviours are ASSUMED and listed)

## Summary

Everything this phase needs already exists in the repo except `react-markdown`. The backend contract is small and fixed: `GET /positions` answers `200 { positions: Position[] }` or `503 { error: "positions_unavailable" }`, and `POST /volunteer-applications` answers `201 { id }`, `400 { error: "validation_failed", fields: { <one field>: <ajv keyword> } }`, `403`, `429`, `503`. The `/events` page shows the build-then-refresh pattern (server page fetches at build, passes `initial*` props to a `"use client"` component that refetches in `useEffect`). That pattern returns `[]` on failure, so it can't tell "nothing open" from "backend down". Positions must return `null` on failure so D-11/D-12/D-13 can work.

The production API host `api.european-resolve.org` does not resolve today (probe below). The Cloudflare preview build will therefore pre-render the "checking" state and the client will show the load-error notice. That is the expected D-20 outcome, not a bug. The build-time fetch must fail fast and must never throw.

The UI-SPEC is approved and very detailed: field order, copy keys, focus rules, error mapping. Treat it as the source for markup and copy. This research adds the wire-level facts, the locale typing approach, test seams and pitfalls.

**Primary recommendation:** Put one module, `src/lib/volunteer.ts`, in charge of every network call: `fetchPositions(): Promise<Position[] | null>` and `submitApplication(payload)` returning a tagged result. The page calls it at build time. A client component calls it again on mount, on Retry and after a `400 fields.position`. Component tests mock this module the way `events-page.spec.tsx` mocks `@/lib/events`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Carried forward from Phases 14 and 15
- Payload fields and limits are fixed by the backend schema (P14 D-12): `name` (1-100), `email` (up to 254), `phone?` (up to 30), `cityCountry` (up to 100), `languages` (1-5 of `en`/`fr`/`nl`/`de`/`uk`), `helpAreas` (subset of `events`/`translation`/`design`/`outreach`/`other`), `helpNote?` (up to 1000), `availability` (up to 500), `position` (title), `consent: true`, plus the honeypot field. Body limit 8 KB, JSON only.
- The page does its own light client checks; the schema is not shared with `backend/` (P14 D-14).
- Error bodies are `{ error, fields? }` (P14 D-11): `400 validation_failed` with `fields`, `429 rate_limited`, `503 storage_unavailable`, `503 positions_unavailable`. Success is `201 { id }`. A honeypot hit gets a fake `201`.
- `GET /positions` failures are `503`, never an empty list; `200 []` really means nothing is open (P15 D-14). Position text is one language, shown as-is (P15 D-03). A submission names its position by exact title (P15 D-09/D-10). Deadline is display-only (P15 D-06).
- Allowed origins: `https://european-resolve.org` plus `EXTRA_ALLOWED_ORIGINS` (P15 D-20).

#### Page URL, entry points and language
- **D-01:** The page lives at `/volunteer` (`src/app/volunteer/page.tsx`). — **Reversibility:** one-way — the URL will be posted on social media; moving it later needs a 301 in `public/_redirects` (project constraint: stable public URLs).
- **D-02:** Entry points: add `/volunteer` to `src/app/sitemap.ts`. No Nav, Footer or home-page link; the team links to it from social media posts.
- **D-03:** English only for now, i18n-ready. All page copy goes through `t()` with `volunteer.*` keys added to `src/locales/types.ts` and `src/locales/en.ts`. No `LanguageSwitcher` on the page. fr/nl/de/uk translations are deferred; other locales fall back to English through the existing `tWithLocale` fallback (planner decides whether the new keys are optional in `Locale` or how the other locale files satisfy the type). This narrows FORM-04 and ROADMAP Phase 16 success criterion 5: the page is part of the static export and its strings are localizable, but only English ships in this phase. ROADMAP and REQUIREMENTS are updated to match.
- **D-04:** No `?lang=` parameter and no browser-language detection.
- **D-05:** Open Graph / Twitter metadata with a volunteer-specific English title and description. Image: an existing organisation asset. Note: there is no generic org OG image today (`public/og/` only has `run-for-ukraine-2026.png`); the planner picks an existing org asset (e.g. from `public/icons/`) or flags that one is needed.

#### Showing and choosing positions
- **D-06:** Positions are shown as cards (title, description, time commitment, location, deadline). Each card has an "Apply" button that preselects that position in the form below and moves focus to the form. The form also has a position select so the choice can be changed.
- **D-07:** When exactly one position is open, it is preselected.
- **D-08:** Deadline shows as "Apply by 15 January 2027" (long English date) when set and is hidden when `null`. A past deadline still shows as-is (display-only, P15 D-06).
- **D-09:** Descriptions are rendered as markdown with `react-markdown` (new production dependency). Raw HTML stays disabled (react-markdown's default; never add `rehype-raw`). The researcher confirms the current version, ESM/static-export compatibility, and how to restrict elements to a basic subset (paragraphs, lists, bold, italic, links) and link protocols (http, https, mailto). — **Reversibility:** reversible
- **D-10:** Links in descriptions open in the same tab.

#### Stale or failed positions data
- **D-11:** Build-time fetch of `GET /positions` that fails (backend down, 503, timeout, network) does **not** fail the build. The page pre-renders a neutral "checking open positions" state with no list and no form, and the client refresh fills it. A build-time `200` pre-renders the list (or the no-positions notice for `200 []`), visible with JavaScript off.
- **D-12:** The client refresh decides: `200` with positions replaces the list; `200 []` hides the list and form and shows the no-positions notice, even if the build listed some; a failed refresh keeps the build-time list.
- **D-13:** If both the build-time fetch and the client refresh fail, show an error notice ("We couldn't load the open positions") with a Retry button and the contact email. No form, because a submission can't be checked without the list.
- **D-14:** No-positions notice: text plus contact email, for example "There are no open positions right now. Check back later or write to info@european-resolve.org.", using the existing `ObfuscatedEmail` component.
- **D-15:** If a submission comes back `400` with `fields.position` (position removed after load), show "This position is no longer open" on the position field, re-fetch positions, and keep all other entries so the visitor can pick another position or see the notice.

#### Form and after-submit
- **D-16:** Required: position, name, email, city/country, at least one language, availability, consent. Optional: phone, help areas (checkboxes for events/translation/design/outreach/other), help note (free text). No newsletter checkbox. A missing required field or consent blocks submission with an inline message.
- **D-17:** On success, the form is replaced by a thank-you message ("Thanks, we received your application for <position>. We will contact you by email."). Focus moves to it and it is announced to assistive technology.
- **D-18:** On error (network failure, validation, rate limit, 503), entries are kept, field errors show inline, and a summary is announced to assistive technology. The whole form works by keyboard.
- **D-19:** Claude drafts the intro (2-3 short English sentences on volunteering with European Resolve, based on PROJECT.md and the home/about copy, no em dashes). It is flagged in the plan for the user to review.

#### Environment and verification
- **D-20:** The backend is not deployed yet. Phase 16 is verified locally (`next dev` plus the backend on localhost with `EXTRA_ALLOWED_ORIGINS` set for the dev origin) and with tests. The Cloudflare preview build must still succeed; with the backend unreachable it shows the D-11/D-13 states. End-to-end checking on the preview waits until the backend is up (manual step, like P14 D-04).
- **D-21:** The backend base URL comes from a `NEXT_PUBLIC_*` env var with default `https://api.european-resolve.org`, mirroring `NEXT_PUBLIC_EVENTS_API_URL` in `src/lib/events.ts`.

### Claude's Discretion
- Error message wording for each error code, honeypot field name and hiding technique (must match the backend's field name), env var name, component split and file names.
- Field order, input types and autocomplete attributes, phone input format (free text up to 30 chars).
- Client-side check details (email format, length limits mirroring the backend).
- Fetch timeout values (follow the `AbortController` pattern in `src/lib/events.ts`).

### Deferred Ideas (OUT OF SCOPE)
- fr/nl/de/uk translations of the volunteer page and a `LanguageSwitcher` on it (D-03).
- `?lang=` link parameter or browser-language detection so social posts in other languages open in that language (D-04).
- A dedicated volunteer OG image (D-05).
- Nav / Footer / home links to `/volunteer` (D-02): not wanted now.

#### Reviewed Todos (not folded)
- `drive-api-sheets-tracer-first`: already satisfied (drive API Phase 4 complete), as noted in Phase 15.
- `drive-api-erasure-for-retention`: belongs to Phase 17 (PRIV-02).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FORM-01 | Visitor can submit name, email, optional phone, city/country, languages (en/fr/nl/de/uk), how they would like to help, and availability | Wire contract in "Backend Contract" (field names, required list incl. `helpAreas`, honeypot `website`); payload builder in Code Examples |
| FORM-02 | Visitor must tick one consent to store their data so the team can contact them about volunteering; there is no newsletter consent | `consent: { type: "boolean", const: true }` server-side; client check + UI-SPEC field 10; test asserts exactly one checkbox outside the two groups |
| FORM-03 | Visitor sees accessible success and error states after submitting | `submitApplication` result union maps every status; focus management pattern; error mapping table |
| FORM-04 | The form page works in the static export; its copy is English with localizable `volunteer.*` keys (translations deferred) | Locale typing approach (verified with tsc); `out/volunteer.html` build smoke check; em-dash test |
| POS-03 | The page pre-renders positions at build time and refreshes them client-side | `fetchPositions` returning `Position[] \| null`; state machine below; build never fails |
| POS-04 | When no positions are open, the page shows a notice instead of the form | `200 []` → `empty` state, rendered both at build and after refresh |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Static export (`output: "export"`): no server runtime, no redirects except `public/_redirects`. The page must pre-render.
- Every push to `main` deploys. This phase stays on the `volunteer-form` branch (preview only).
- CSS Modules + tokens only. No Tailwind, no CSS-in-JS. camelCase class names, one module per component, co-located.
- Named exports for components (default export only for pages). No barrel files. `@/` alias. `import type` for types.
- Strict TS, Prettier defaults, double quotes, semicolons.
- Graceful degradation: network failures never throw to the UI; `AbortController` timeouts.
- Accessibility: visible labels, keyboard focusable, amber 2px focus ring, `prefers-reduced-motion` respected.
- GDPR: data minimisation, explicit consent.
- **No em dash in user-facing copy** (locale strings, UI text). Code comments are exempt.
- No payment processing.
- Work through GSD commands (execution happens via `/gsd-execute-phase`).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Pre-render positions (POS-03) | Frontend build (`next build`, server component) | — | Static export: data is fetched once at build and frozen into HTML |
| Refresh positions | Browser (client component `useEffect`) | API (`GET /positions`) | Rows added or removed must show without a rebuild |
| Position validity (is the title open?) | API (`POST` re-reads the sheet) | Browser (select only offers listed titles) | Server is authoritative; client handles the `400 fields.position` race |
| Field validation | API (ajv schema) | Browser (light checks, `maxLength`) | P14 D-14: no shared schema; client checks are UX only |
| Spam / abuse | API (honeypot, 10/hour/IP rate limit, origin guard) | Browser (renders hidden `website` field) | Nothing to enforce in a static page |
| Copy / i18n | Frontend (locale files, `t()`) | — | D-03 |
| Markdown sanitising | Browser (react-markdown, no raw HTML, URL allow-list) | — | Descriptions come from a sheet editors control; render-side safety is the only gate |

## Backend Contract (read from source this session)

### `GET /positions`
- Response `200`: `{ positions }` with `cache-control: public, max-age=60`. [VERIFIED: backend/src/positions.ts:217-219] Verbatim: `.header("cache-control", "public, max-age=60")` / `.send({ positions });`
- Failure: `503 { error: "positions_unavailable" }` with `cache-control: no-store`. [VERIFIED: backend/src/positions.ts:222-225]
- Item shape [VERIFIED: backend/src/positions.ts:9-15]:
  ```ts
  export type Position = {
    title: string;
    description: string;
    timeCommitment: string;
    location: string;
    deadline: string | null;
  };
  ```
  `deadline` is a `YYYY-MM-DD` string (`deadline = dateOnly;`, `raw.slice(0, 10)`) [VERIFIED: backend/src/positions.ts:170-175]. Titles are trimmed and unique. [VERIFIED: backend/src/positions.ts:57, 182-186]
- CORS: `reflect-if-allowed`. A request with no `Origin` (build-time Node fetch) is served. A browser request from an origin that isn't allowed gets `200` without `access-control-allow-origin`, so the browser rejects it and `fetch` throws. [VERIFIED: backend/src/allowedOriginCors.ts:3, 21-24]

### `POST /volunteer-applications`
- Path is `/volunteer-applications` (not `/volunteer`). [VERIFIED: backend/src/volunteer.ts:121, 134]
- `bodyLimit: 8192`, `onRequest: [guard, limit]`, `preValidation: honeypot`. [VERIFIED: backend/src/volunteer.ts:136-139]
- Preflight: `OPTIONS` answers `204` with `access-control-allow-methods: POST`, `access-control-allow-headers: content-type`. A JSON POST triggers preflight, and the backend supports it. [VERIFIED: backend/src/volunteer.ts:120-131]
- Origin guard `require-allowed`: a missing or unknown Origin gets `403 { error: "origin_not_allowed" }` with no ACAO, which the browser sees as a network failure. [VERIFIED: backend/src/volunteer.ts:13-14; allowedOriginCors.ts:14-17]
- Rate limit: `rateLimiter(10, 60 * 60 * 1000)`, so 10 per hour per IP, then `429 { error: "rate_limited" }` plus a `retry-after` header. Cross-origin JS can't read that header, so ignore it. [VERIFIED: backend/src/volunteer.ts:117, 41-47]
- Honeypot field is **`website`**: `const website = body?.website; if (website !== undefined && website !== "") { return reply.code(201).send({ id: randomUUID() }); }`. Schema: `website: { const: "" as const }`. [VERIFIED: backend/src/volunteer.ts:56-59, 107]
- Schema [VERIFIED: backend/src/volunteer.ts:70-109], verbatim:
  - `additionalProperties: false`
  - `required: ["name", "email", "cityCountry", "languages", "helpAreas", "availability", "position", "consent"]`. **`helpAreas` is required, so always send an array, even `[]`.**
  - `textField(n)` = `{ type: "string", minLength: 1, maxLength: n, pattern: "\\S" }` for `name` (100), `cityCountry` (100), `availability` (500), `position` (200)
  - `email: { type: "string", format: "email", maxLength: 254 }`
  - `phone: { type: "string", maxLength: 30 }` (empty string allowed)
  - `languages`: `minItems: 1, maxItems: 5, uniqueItems: true, items: { enum: ["en", "fr", "nl", "de", "uk"] }`
  - `helpAreas`: `maxItems: 5, uniqueItems: true, items: { enum: ["events", "translation", "design", "outreach", "other"] }`
  - `helpNote: { type: "string", maxLength: 1000 }`
  - `consent: { type: "boolean", const: true }`
- Results:
  - `201 { id }` on success, and the same fake `201` on a honeypot hit. [VERIFIED: backend/src/volunteer.ts:162-163]
  - `400 { error: "validation_failed", fields: { position: "enum" } }` when the trimmed title isn't listed. [VERIFIED: backend/src/volunteer.ts:155-159]
  - `503 { error: "positions_unavailable" }` / `503 { error: "storage_unavailable" }`. [VERIFIED: backend/src/volunteer.ts:153, 166]
  - Schema failure: **only the first ajv error** is reported, as `fields: { [field]: e.keyword }`. `field` is the first instance-path segment or the `missingProperty`. Root-level errors (e.g. `additionalProperties`) can come back with no `fields`. [VERIFIED: backend/src/app.ts:32-43]
  - Other client errors: `415 unsupported_media_type`, `413 payload_too_large`, `400 invalid_json` / `bad_request`. [VERIFIED: backend/src/app.ts:7-12, 50-53]
- CORS headers are present on error replies (400, 415, 503), so the browser can read those bodies. [VERIFIED: backend/src/volunteer.test.ts:848-863, 875-876]

**Planner consequence:** the client can't count on the server listing every bad field. Client checks cover every required field. A server `400` usually adds one field error, which the UI-SPEC mapping already handles.

### Local backend
- Port defaults to 3000 (`const port = Number(process.env.PORT) || 3000;`), which clashes with `next dev` (3000). Run the backend with `PORT=8080`. [VERIFIED: backend/src/server.ts:12]
- The backend refuses to start without `STORAGE_API_URL`, `STORAGE_API_KEY`, `POSITIONS_SHEET_PATH`. [VERIFIED: backend/src/server.ts:5-9] So local end-to-end needs the drive API reachable. Without it, verification relies on the mocked tests plus the D-13 state.
- `EXTRA_ALLOWED_ORIGINS=http://localhost:3000` for the dev origin. [VERIFIED: backend/src/config.ts:32-37; backend/.env.example]

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Note |
|---------|---------|---------|------|
| next | 16.3.0 installed (`^16.2.6`) | App Router static export | [VERIFIED: node_modules/next/package.json] |
| react / react-dom | 19.2.6 | UI | [VERIFIED: node_modules/react/package.json] |

### New production dependency
| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| react-markdown | 10.1.0 (latest, published 2025-03-07) | Render position descriptions (D-09) | Locked by D-09. ESM-only, peer `react >=18`, raw HTML escaped by default [VERIFIED: npm registry + github.com/remarkjs/react-markdown readme] |

Don't add `remark-gfm`: bare-URL autolinking needs it, but `[text](url)` and `<https://…>` work in core CommonMark [CITED: react-markdown readme]. Don't add `rehype-raw` (D-09). Don't add `@testing-library/user-event`: `fireEvent` covers everything this form needs.

**Installation:**
```bash
npm install react-markdown@^10.1.0
```

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| react-markdown | npm | 10.1.0 published 2025-03-07 (package ~10 yrs) | ~55.5M/wk | github.com/remarkjs/react-markdown | [OK] | Approved |

`postinstall`: none (`npm view react-markdown scripts.postinstall` empty; seam `postinstall: null`).
**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
 BUILD (next build, Node, no Origin header)
   page.tsx ──fetchPositions()──> GET {BACKEND}/positions
        │        200 {positions:[…]} ─> Position[]  ─┐
        │        200 {positions:[]}  ─> []           ├─> initialPositions prop
        │        503 / timeout / DNS ─> null        ─┘
        └─> static HTML: h1 + intro + <VolunteerClient initialPositions/>
              initial state: list | empty | checking (null)

 BROWSER (hydrated)
   VolunteerClient mount ──fetchPositions({cache:"no-store"})──> GET /positions
        ├─ Position[] (len>0) ─> state=list (replaces build list)
        ├─ []                 ─> state=empty (even if build listed some)
        └─ null ─┬─ had build list ─> keep list silently
                 └─ no build list  ─> state=error (Try again ─> checking ─> refetch)

   state=list ─> cards (Apply ─> set select + focus) + VolunteerForm
        submit ─> client checks ─ fail ─> inline errors + focused summary
                 └ pass ─> submitApplication(payload) ─> POST /volunteer-applications
                      ├─ ok (201)                ─> success panel (focus heading)
                      ├─ validation {fields}     ─> inline + summary
                      │     └ fields.position    ─> positionClosed + refetch positions
                      ├─ rate_limited (429)      ─> send-error notice
                      ├─ unavailable (503/403/…) ─> send-error notice
                      └─ network (throw/abort)   ─> send-error notice
```

### Recommended Project Structure
```
src/
├── lib/volunteer.ts                    # Position type, BACKEND_URL, fetchPositions, submitApplication, formatDeadline. No "server-only".
├── app/volunteer/page.tsx              # metadata + async page: await fetchPositions(), render h1/intro + <VolunteerClient/>
├── app/volunteer/page.module.css       # container (7rem top, 6rem bottom, 42rem column)
├── components/ui/VolunteerClient.tsx   # "use client": positions state machine, cards, notices, owns selected position
├── components/ui/VolunteerClient.module.css
├── components/ui/VolunteerForm.tsx     # "use client": fields, checks, submit, summary, success
├── components/ui/VolunteerForm.module.css
├── locales/types.ts, en.ts             # volunteer.* keys
├── app/sitemap.ts                      # + /volunteer
└── styles/tokens.css                   # + dark --color-error override (UI-SPEC)
```
Splitting cards and form into two files is optional. One file is fine if it stays readable.

### Pattern 1: Build fetch with a "failed" value distinct from "empty"
**What:** The events pattern (`fetchRawEvents` returns `[]` on any failure) loses D-11/D-13 semantics. Return `null` on failure.
**Example:**
```ts
// src/lib/volunteer.ts (shared by server page and client; must NOT import "server-only")
export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.european-resolve.org";

export type Position = {
  title: string;
  description: string;
  timeCommitment: string;
  location: string;
  deadline: string | null;
};

function fetchWithTimeout(url: string, init: RequestInit, ms: number) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(id),
  );
}

/** null = could not load (D-11/D-13); [] = nothing open (P15 D-14). */
export async function fetchPositions(
  init: RequestInit = {},
): Promise<Position[] | null> {
  try {
    const res = await fetchWithTimeout(`${BACKEND_URL}/positions`, init, 10_000);
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body?.positions) ? body.positions : null;
  } catch {
    return null;
  }
}
```
The page calls `fetchPositions()` with no options. The client passes `{ cache: "no-store" }` so the D-15 refetch doesn't get the 60-second browser-cached list (see Pitfall 2).

### Pattern 2: Tagged submit result (no throws reach the UI)
```ts
export type SubmitResult =
  | { kind: "ok" }
  | { kind: "validation"; fields: Record<string, string> }
  | { kind: "rateLimited" }
  | { kind: "unavailable" }
  | { kind: "network" };

export async function submitApplication(payload: ApplicationPayload): Promise<SubmitResult> {
  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${BACKEND_URL}/volunteer-applications`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      15_000,
    );
  } catch {
    return { kind: "network" };
  }
  if (res.status === 201) return { kind: "ok" };
  if (res.status === 429) return { kind: "rateLimited" };
  if (res.status === 400) {
    const body = await res.json().catch(() => null);
    if (body?.error === "validation_failed") return { kind: "validation", fields: body.fields ?? {} };
  }
  return { kind: "unavailable" };
}
```
Note `validation` with empty `fields` (a root-level ajv error). Show the summary with `volunteer.error.invalid` and no field mark, or treat it as `unavailable`. The planner picks one; `unavailable` is simpler.

### Pattern 3: Payload built from form state
```ts
// Values verified against backend/src/volunteer.ts:70-109
{
  position, // exact title from the select
  name: name.trim(),
  email: email.trim(),
  ...(phone.trim() && { phone: phone.trim() }),
  cityCountry: cityCountry.trim(),
  languages,            // e.g. ["en","uk"]; array, unique
  helpAreas,            // always an array, [] when none (required by schema)
  ...(helpNote.trim() && { helpNote: helpNote.trim() }),
  availability: availability.trim(),
  consent: true,
  website: "",          // honeypot value from the hidden input
}
```
Send the honeypot input's actual value, not a hardcoded `""`. Otherwise a bot that fills the field passes as real. Keep checkbox groups as arrays in a fixed order (`["en","fr","nl","de","uk"].filter(...)`). That is simple and avoids `uniqueItems` failures.

### Pattern 4: Derived position selection (no effects)
Keep `position` state and compute what the select shows:
```ts
const titles = positions.map((p) => p.title);
const selected = positions.length === 1 ? titles[0] : titles.includes(position) ? position : "";
```
This covers D-07 (one open, preselected, also in the static HTML), "refreshed list lost the title: reset to empty", and D-15. It needs no `useEffect` syncing.

### Pattern 5: Focus management keyed on a submit counter
Focus the error summary, send-error notice or success heading in a `useEffect` that depends on a `submitCount` (or result-object identity), not on `errors.length`. Otherwise a second failed submit with the same errors doesn't move focus again. Use `ref.current?.focus()` only. **Do not call `scrollIntoView`** (jsdom doesn't implement it, and `scroll-margin-top` + `focus()` already scrolls).

### Pattern 6: Disabled submit until hydrated
```ts
const [hydrated, setHydrated] = useState(false);
useEffect(() => setHydrated(true), []);
<button type="submit" disabled={!hydrated || submitting}>
```
The project ESLint config is only `typescript-eslint` recommended, with no react-hooks plugin, so no lint rule objects. [VERIFIED: eslint.config.mjs] Add `method="post"` and no `action` on the `<form>` anyway. That is belt and braces: even if submit were possible without JS, data never lands in a GET URL.

### Pattern 7: `{email}` placeholder split
```tsx
const withEmail = (text: string) => {
  const [before, after] = text.split("{email}");
  return <>{before}<ObfuscatedEmail email="info@european-resolve.org" />{after}</>;
};
```
`t()` leaves `{email}` untouched when no `email` param is passed (it only replaces keys present in `params`). [VERIFIED: src/locales/index.ts:79-83]

### Pattern 8: Markdown description
```tsx
import Markdown from "react-markdown";

const SAFE_URL = /^(https?:|mailto:)/i;
<Markdown
  allowedElements={["p", "ul", "ol", "li", "strong", "em", "a"]}
  unwrapDisallowed
  urlTransform={(url) => (SAFE_URL.test(url) ? url : "")}
  components={{ a: ({ href, children }) => (href ? <a href={href}>{children}</a> : <>{children}</>) }}
>
  {position.description}
</Markdown>
```
Option names `allowedElements`, `unwrapDisallowed`, `urlTransform`, `components` come from the readme [CITED: github.com/remarkjs/react-markdown readme]. The `components.a` override stops a blocked URL from rendering as `<a href="">`, which would link to the page itself. It also drops `title` and never sets `target` (D-10). Without `unwrapDisallowed`, a disallowed element such as a heading **and its text** is dropped. Keep the flag.

### Pattern 9: Locale typing for English-only keys (D-03)
Verified with `tsc --strict` in a scratch file this session (compiles; a missing English key is a type error):
```ts
// types.ts
export interface VolunteerLocale {
  "volunteer.title": string;
  // ...all volunteer.* keys
}
export interface Locale extends Partial<VolunteerLocale> {
  // existing keys unchanged
}
// en.ts
} satisfies Locale & VolunteerLocale;
// fr/nl/de/uk.ts: unchanged (still `satisfies Locale`)
```
`t()` / `tWithLocale` already handle `undefined` with `?? ""` and fall back to `en`. [VERIFIED: src/locales/index.ts:50-55, 70-75] Adding translations later only means switching a locale file to `satisfies Locale & VolunteerLocale`, with no code changes.

### Anti-Patterns to Avoid
- **Wrapping the page in `LocaleProvider`:** it reads `localStorage["preferred-locale"]` and writes `document.documentElement.lang` [VERIFIED: src/components/ui/LocaleProvider.tsx:49-58]. A visitor who once picked Ukrainian on the Run for Ukraine hub would get `<html lang="uk">` over English copy. That breaks WCAG 3.1.1, and the footer `LegalNotice` would switch to Ukrainian too (it follows the `lang` attribute) [VERIFIED: src/components/layout/LegalNotice.tsx:7-23]. With no provider, `t()` uses the module default `"en"` [VERIFIED: src/locales/index.ts:22]. **Call `t()` directly; don't mount `LocaleProvider` or `useLocale`.** This differs from the UI-SPEC component table and CONTEXT canonical refs, which list `LocaleProvider` as "needed for `t()`". It is not needed: `t()` is a plain function.
- **Reusing `NEXT_PUBLIC_API_URL`:** v1.0 used it (removed in d9c877b / 69dbfae). Cloudflare Pages may still have it set to the old backend [ASSUMED]. Use a new name: **`NEXT_PUBLIC_BACKEND_URL`**.
- **`cache: "no-store"` (or `export const dynamic`) in the server-side fetch:** in App Router this opts the route into request-time rendering, which `output: "export"` can't do [ASSUMED, MEDIUM: community sources + Next caching model]. Pass no cache option at build time.
- **Importing `server-only` in `src/lib/volunteer.ts`:** the client component imports it too.
- **`display: none` on the honeypot:** the UI-SPEC requires off-screen positioning. Keep it out of the tab order (`tabIndex={-1}`) and `aria-hidden` on the wrapper.
- **Logging applicant data to the console** (the old form logged a redacted email). Log nothing.
- **Copying the old `RegistrationForm` error summary as `role="alert"` plus focus.** The UI-SPEC uses focus with `tabIndex={-1}` and `aria-labelledby`. Don't add `role="alert"` as well, or some screen readers read it twice.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Markdown to React | regex or `dangerouslySetInnerHTML` | `react-markdown` (D-09) | XSS, nested lists, escaping |
| URL sanitising | custom HTML sanitizer | `urlTransform` allow-list + no `rehype-raw` | Raw HTML is never parsed into elements |
| Date formatting | manual month table | `Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })` on `${deadline}T00:00:00Z` | Same output on server and client (no hydration mismatch) |
| Timeouts | custom race logic | `AbortController` like `src/lib/events.ts:7-13` | House pattern |
| Contact email | raw `mailto:` | `ObfuscatedEmail` | House anti-spam pattern |
| Spam protection | captcha | backend honeypot + rate limit (already built) | Out of scope (REQUIREMENTS "Spam protection" is future) |

## Common Pitfalls

### Pitfall 1: Build "succeeds" but the preview shows an error
**What goes wrong:** On the Cloudflare preview, the build fetch fails and the client refresh fails too, so the load-error notice shows.
**Why:** `api.european-resolve.org` doesn't resolve yet. Probe this session: `curl: (6) Could not resolve host: api.european-resolve.org` [VERIFIED: curl]. Once it does resolve, the preview origin must also be in `EXTRA_ALLOWED_ORIGINS`, or the browser drops the `GET` (no ACAO header) and the POST (403).
**How to avoid:** Treat it as the expected D-20 state. For later preview checks, use the stable branch alias origin (`https://volunteer-form.<project>.pages.dev`) in `EXTRA_ALLOWED_ORIGINS`, not the per-deploy hash URL [ASSUMED].

### Pitfall 2: D-15 refetch returns the stale list
**What goes wrong:** After `400 fields.position`, the refetch returns the browser-cached response (`max-age=60`) that still lists the removed title.
**How to avoid:** Client fetches use `{ cache: "no-store" }`. It isn't an author request header, so no CORS preflight is added for `GET /positions` (the backend has no `OPTIONS /positions` route) [ASSUMED: Fetch spec appends cache headers after the preflight decision]. Manual check: DevTools shows no `OPTIONS /positions`.

### Pitfall 3: Hydration mismatch
**What goes wrong:** Server HTML and first client render differ.
**Causes:** date formatting without `timeZone: "UTC"`; `hydrated`-dependent text rendered differently on the first client pass; reading `localStorage`.
**How to avoid:** Only the `disabled` attribute depends on `hydrated` (React patches attributes after hydration without a mismatch error, because the first client render matches the server: `disabled`). Format dates with UTC.

### Pitfall 4: Server only reports one field
See Backend Contract. Don't build UI that expects all server errors at once.

### Pitfall 5: Apply clicked after success
The form is replaced by the success panel, so there's no select to focus. Apply should only `preventDefault` and focus when the select ref exists. Otherwise let the native `#apply` jump happen.

### Pitfall 6: Focus doesn't move on repeated failed submits
See Pattern 5.

### Pitfall 7: `helpAreas` omitted
The schema requires it. Sending no key gives `400 fields.helpAreas = "required"`, which the UI shows as "Check this answer." on an optional field. Always send `[]`.

### Pitfall 8: `next dev` and the backend both on port 3000
Start the backend with `PORT=8080` and set `NEXT_PUBLIC_BACKEND_URL=http://localhost:8080` in `.env.local` (gitignored by Next defaults [ASSUMED]).

### Pitfall 9: Em dash slips into copy
Add a test over every `volunteer.*` value in `en.ts`. Note the UI-SPEC uses `…` (ellipsis) in `Sending…` and `Checking open positions…`, which is allowed.

## Code Examples

Server page (pattern from `src/app/events/page.tsx`):
```tsx
// src/app/volunteer/page.tsx
import type { Metadata } from "next";
import { t } from "@/locales";
import { fetchPositions } from "@/lib/volunteer";
import { VolunteerClient } from "@/components/ui/VolunteerClient";
import styles from "./page.module.css";

const URL = "https://european-resolve.org/volunteer";

export const metadata: Metadata = {
  title: t("volunteer.meta.title"),
  description: t("volunteer.meta.description"),
  alternates: { canonical: URL },
  openGraph: { title: t("volunteer.meta.ogTitle"), description: t("volunteer.meta.description"), url: URL, siteName: "European Resolve", locale: "en_BE", type: "website" },
  twitter: { card: "summary", title: t("volunteer.meta.ogTitle"), description: t("volunteer.meta.description") },
};

export default async function VolunteerPage() {
  const initialPositions = await fetchPositions();
  return (
    <section className={styles.volunteer}>
      <h1 className={styles.title}>{t("volunteer.title")}</h1>
      <p className={styles.intro}>{t("volunteer.intro")}</p>
      <VolunteerClient initialPositions={initialPositions} />
    </section>
  );
}
```
**D-05 OG image:** there is no organisation image to reuse. `public/icons/` holds only social-network icons (`bluesky.png`, `facebook.png`, …). `public/og/` holds only `run-for-ukraine-2026.png`. No logo file exists anywhere in `public/` [VERIFIED: ls public, find]. Recommendation: ship without `images` (`twitter.card: "summary"`) and flag the dedicated OG image (already a deferred idea) for the user. Reusing the Run for Ukraine image would mislabel the share.

Sitemap entry:
```ts
{ url: `${BASE_URL}/volunteer`, priority: 0.7 },
```

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| react-markdown `transformLinkUri` / `linkTarget` (≤8) | `urlTransform`, `components.a` (v9+) | Use v10 option names only [CITED: readme] |
| v1.0 `RegistrationForm`: `role="alert"` summary, no `aria-describedby`, `NEXT_PUBLIC_API_URL` | UI-SPEC: focused summary with links, `aria-describedby`, new env var | Use the old form only for field-state structure |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `cache: "no-store"` in a server-component fetch breaks `output: "export"` | Anti-Patterns | Low: the recommendation (no option at build time) is safe either way |
| A2 | `cache: "no-store"` on a browser GET adds no preflight | Pitfall 2 | Client refresh fails on every load. Detect in DevTools; fallback: drop the option and accept 60s staleness (P15 already accepts it) |
| A3 | Cloudflare Pages may still have a stale `NEXT_PUBLIC_API_URL` | Anti-Patterns | None: a new name avoids it regardless |
| A4 | A Cloudflare Pages branch alias origin is stable per branch | Pitfall 1 | Preview CORS must be updated per deploy |
| A5 | `.env.local` is gitignored | Pitfall 8 | Local URL committed; check `.gitignore` before creating it |
| A6 | react-markdown bundle adds ~40-50 KB gzipped to the volunteer page only | Standard Stack | Page weight; acceptable for one page |

## Open Questions (RESOLVED)

1. **OG image (D-05):** no org asset exists. Recommendation: ship text-only metadata, flag for the user.
   RESOLVED: text-only metadata with `twitter.card: "summary"` and no image, flagged for the user (D-05 allows flagging). See 16-01-PLAN.md line 153 ("OG image (D-05)") and the 16-01 metadata truth.
2. **`400 validation_failed` with no `fields`:** show the generic send error (`unavailable`) or the summary with `volunteer.error.invalid`. Recommendation: `unavailable`, since it only happens on a client bug.
   RESOLVED: treated as `unavailable`, and so is a `fields` object naming nothing the form has. See 16-03-PLAN.md line 127 ("Choices recorded") and truth line 46.
3. **UI-SPEC vs this research on `LocaleProvider`:** recommend not mounting it (see Anti-Patterns). The planner should note this deviation in the plan.
   RESOLVED: not mounted; components call `t()` directly. Recorded as a deviation in 16-01-PLAN.md line 152 ("No locale provider") and guarded by the 16-01 Task 1 acceptance grep.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build/test | ✓ | v26.0.0 local (`.nvmrc` 24; CI node 24) | — |
| npm | install | ✓ | 11.12.1 | — |
| Backend `GET /positions` at default URL | build-time pre-render | ✗ (DNS fails) | — | `null`, so the checking state (by design, D-11) |
| Local backend + drive API | manual end-to-end (D-20) | not checked (needs storage creds) | — | Mocked tests; manual step later |

**Missing dependencies with no fallback:** none block the phase.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.5 + @testing-library/react ^16.3.2 + jest-dom (jsdom ^29) |
| Config file | `vitest.config.ts` (includes `src/**/*.test.{ts,tsx}`, `src/**/*.spec.{ts,tsx}`; `@/` alias) |
| Quick run command | `npx vitest run src/__tests__/volunteer` |
| Full suite command | `npm test && npm run typecheck && npm run lint` (baseline: 15 files, 302 tests green in 2.6s this session) |
| Build smoke | `npm run build && grep -q "Checking open positions" out/volunteer.html` (backend unreachable, so the checking state; output file is `out/volunteer.html`, matching the existing `out/about.html`) |

House test patterns to copy:
- Mock a lib module with `vi.mock("@/lib/events", async (importOriginal) => ({ ...actual, fetchEvents: vi.fn().mockResolvedValue([]) }))` and override per test with `vi.mocked(fetchEvents).mockRejectedValue(...)`. [VERIFIED: src/__tests__/events-page.spec.tsx:23-29, 678-684]
- Async server page: `render(await Page())`. [VERIFIED: src/__tests__/profile.test.tsx:37, copy-sweep.test.tsx:88]
- `next/link` mock boilerplate. [VERIFIED: events-page.spec.tsx:7-21]
- `afterEach(cleanup)`. No `user-event`, so use `fireEvent.click/change/submit` and `waitFor`/`findBy*`.
- Backend touch: none expected. If any, `cd backend && npm test`.

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | File | Exists? |
|--------|----------|-----------|------|---------|
| POS-03 | `fetchPositions`: 200 list → array; 200 `[]` → `[]`; 503 → `null`; fetch rejects → `null`; abort/timeout → `null`; body without `positions` array → `null`; called with `${BACKEND_URL}/positions` | unit (`vi.stubGlobal("fetch", vi.fn())`) | `src/__tests__/volunteer-api.test.ts` | ❌ Wave 0 |
| FORM-01/03 | `submitApplication`: 201 → ok; 400 validation → fields; 429 → rateLimited; 503/403/415 → unavailable; reject → network; POST to `/volunteer-applications` with JSON content-type | unit | same | ❌ |
| POS-03 | Page with build list renders cards + form; with `null` renders `role="status"` checking text and no form; with `[]` renders empty notice and no form | integration (`render(await VolunteerPage())`, mock `@/lib/volunteer`) | `src/__tests__/volunteer-page.test.tsx` | ❌ |
| POS-03 | Client refresh: list replaces build list; `[]` replaces list with empty notice; `null` keeps build list; `null` with no build list → load-error + Try again → refetch | component | `src/__tests__/VolunteerClient.test.tsx` | ❌ |
| POS-04 | Empty → notice with contact email, no `form` element | component | same | ❌ |
| FORM-01 | One position preselected (no placeholder option); Apply sets select and focuses it; deadline "Apply by 15 January 2027", hidden when null | component | same | ❌ |
| FORM-01 | Submitting a filled form calls `submitApplication` with trimmed fields, `helpAreas: []`, `consent: true`, `website: ""`, no `phone` key when blank | component | `src/__tests__/VolunteerForm.test.tsx` | ❌ |
| FORM-02 | Exactly one consent checkbox, no newsletter; unticked consent blocks submit with inline message; each required field blocks with its message | component | same | ❌ |
| FORM-03 | Failed check: summary focused, links per field, `aria-invalid` + `aria-describedby`; 400 `fields.position` → positionClosed + `fetchPositions` called again + entries kept; 429/503/network → send-error notice focused, entries kept; 201 → success panel heading focused, names position; button disabled + "Sending…" while pending | component | same | ❌ |
| FORM-03 | SSR markup has disabled submit (pre-hydration) | unit (`renderToStaticMarkup` from `react-dom/server`) | same | ❌ |
| D-09 | Markdown: `**b**` → `<strong>`; `[x](https://…)` kept with no `target`; `[x](javascript:alert(1))` renders no `<a href>`; raw `<script>`/`<img>` not rendered as elements | component | `VolunteerClient.test.tsx` | ❌ |
| FORM-04 | Every `volunteer.*` key in `en` has no `—`; `t()` in `uk` falls back to English for a volunteer key; `sitemap()` lists `/volunteer` once | unit | `src/__tests__/volunteer-copy.test.ts` (or extend `profile.test.tsx` sitemap block) | ❌ |
| FORM-04 | Static export emits `out/volunteer.html` | build smoke | `npm run build` | manual/CI |
| D-20 | Keyboard walk-through + screen reader announcement + local backend end-to-end | manual | — | manual-only (needs browser + backend) |

### Sampling Rate
- **Per task commit:** `npx vitest run src/__tests__/volunteer src/__tests__/Volunteer`
- **Per wave merge:** `npm test && npm run typecheck`
- **Phase gate:** full suite + lint + `npm run build` green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/volunteer-api.test.ts`: lib contract (RED first)
- [ ] `src/__tests__/volunteer-page.test.tsx`, `VolunteerClient.test.tsx`, `VolunteerForm.test.tsx`
- [ ] `src/__tests__/volunteer-copy.test.ts`
- [ ] `npm install react-markdown@^10.1.0` before the markdown tests
- No framework install needed.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Public form |
| V3 Session Management | no | No session |
| V4 Access Control | partial | Backend origin guard (exists); frontend only needs a correct base URL |
| V5 Input Validation | yes | Server ajv schema is authoritative; client light checks + `maxLength`; markdown output encoding by React + react-markdown |
| V6 Cryptography | no | HTTPS only (default URL is https) |
| V8 Data Protection | yes | No PII in console logs, URLs or localStorage; submit disabled before hydration so data never lands in a GET query string |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| XSS via sheet-authored description (raw HTML, `javascript:` links) | Tampering | react-markdown default (no raw HTML), no `rehype-raw`, `urlTransform` allow-list `http/https/mailto`, `allowedElements` subset |
| Bot submissions | Spoofing / DoS | Honeypot `website` (sent with the input's real value) + backend rate limit 10/h/IP |
| PII leak via GET submit without JS | Info disclosure | `disabled` submit until hydrated; `method="post"`, no `action` |
| Leaking applicant data to logs/analytics | Info disclosure | No `console.*` with form data |
| Pointing the form at the wrong backend via a stale env var | Info disclosure | New `NEXT_PUBLIC_BACKEND_URL` name, https default |

## Sources

### Primary (HIGH confidence)
- `backend/src/volunteer.ts`, `positions.ts`, `app.ts`, `allowedOriginCors.ts`, `config.ts`, `server.ts`, `volunteer.test.ts`: contract, read this session
- `src/lib/events.ts`, `events-server.ts`, `app/events/page.tsx`, `components/ui/EventTimeline.tsx`, `locales/index.ts`, `locales/types.ts`, `locales/en.ts`, `LocaleProvider.tsx`, `LegalNotice.tsx`, `ObfuscatedEmail.tsx`, `app/sitemap.ts`, `__tests__/*`: patterns
- `git show d9c877b^:src/components/ui/RegistrationForm.tsx`: old form
- npm registry + gsd package-legitimacy seam: react-markdown 10.1.0 OK
- tsc scratch check: locale typing approach compiles, and a missing en key errors

### Secondary (MEDIUM confidence)
- https://github.com/remarkjs/react-markdown (readme): options, defaultUrlTransform protocols, ESM-only, raw HTML escaped by default

### Tertiary (LOW confidence)
- WebSearch on Next.js `no-store` vs static export ([nextjs.org static exports](https://nextjs.org/docs/app/guides/static-exports), [app-static-to-dynamic-error](https://nextjs.org/docs/messages/app-static-to-dynamic-error), community posts): basis for A1

## Metadata

**Confidence breakdown:**
- Backend contract: HIGH, read from source and tests
- Standard stack: HIGH, one new dep, registry-verified
- Architecture: HIGH, follows the existing events pattern with the null/[] split
- Pitfalls: MEDIUM, A1/A2 are reasoned, not probed

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (stable; re-check if the backend contract changes)
