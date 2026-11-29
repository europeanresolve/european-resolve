---
title: Forms backend architecture (volunteer form + open positions)
date: 2026-11-29
context: /gsd-explore session on a TS backend for european-resolve.org that stores form submissions through mailbox-org-drive-rest-api (deployed at storage.european-resolve.org)
---

# Forms backend architecture

## Decisions

- **One package.** `backend/` (today `@european-resolve/email-ops`) grows into the form service. The server is the Docker image's default command; the existing email/DMARC scripts keep running from the same image (`docker run … npm run process-dmarc-reports`).
- **Self-hosted.** The image runs next to mailbox-org-drive-rest-api on our own infrastructure, not as a Cloudflare Pages Function.
- **Storage API stays internal.** The browser talks only to our backend. The backend reaches the storage API over the internal network and holds its API key; no `anonymous` create is exposed on `storage.european-resolve.org`.
- **Hardening already in the storage API** (per its README and `src/collections/hardening.ts`): JSON Schema validation, payload/content-type limits (415 before parse), CORS origin allow-list, honeypot, per-IP rate limit, minimal `{ id, createdAt }` response, formula-like text (`=`, `+`, `-`, `@`) written to `.xlsx` as plain text. Our backend still validates at its own trust boundary (it is the public surface now). XSS risk is low: the site never renders submissions.
- **Build separation.**
  - Cloudflare `next build` already ignores `backend/` (`tsconfig.json` exclude, eslint ignore, vitest includes `src/**` only, separate `backend/package-lock.json`, no npm workspaces).
  - `.github/workflows/ci.yml`: add `paths-ignore: [backend/**]`.
  - New `.github/workflows/backend.yml` with `paths: [backend/**]`: test, then build and push the image to ghcr.io, copying the drive API's `ci.yml` docker job (buildx, `docker/metadata-action` tags `type=ref,event=branch` + `type=sha`, push only on `main` after tests).
  - Cloudflare Pages build watch paths must exclude `backend/**` (dashboard setting).
- **Volunteer form fields:** name, email, optional phone, city/country, languages (en/fr/nl/de/uk), how they'd like to help (events, translation, design, outreach, other + free text), availability, one required consent to store the data so the team can contact them about volunteering. No newsletter consent (newsletter unavailable).
- **One position per submission, listed positions only.** No "general interest" option; special cases go through existing contacts. When no positions are open, the page shows that instead of the form.
- **Open positions** come from `positions.xlsx` on Drive, columns: title, description, time commitment, location, deadline (optional).
  - Backend serves `GET /positions` from the storage API's sheet-as-JSON endpoint.
  - Site follows the events-page pattern: pre-rendered at build, refreshed client-side.
  - Backend rejects a submission whose position is not in the current list.
  - **Blocked on** drive API Phase 4 plan `04-01` (sheet tracer), not yet built.
- **Retention:** submissions deleted after one month, or earlier on request. `/privacy` must describe this form, its purpose and the retention.
- **Other forms:** likely, internal ones, later. Not analysed; start with a single volunteer route and generalise when the second form arrives.
- **CAPTCHA:** planned after the functional forms work. Everything stays on our infrastructure, so self-hosted proof-of-work only.

## CAPTCHA research (2026-11-29)

**Research (admitted, with sources):**

- ALTCHA is MIT, widget `altcha` 3.7.0 (2026-11-20), server `altcha-lib` 2.10.0 (2026-11-21), with Fastify/Express/Hono/Next.js adapters. Verification needs a `store` for replay protection (in-memory `CappedMap` for one instance, Redis for several). Sources: https://www.npmjs.com/package/altcha, https://github.com/altcha-org/altcha-lib/blob/main/docs/store.md
- ALTCHA ships i18n for en, fr-fr, nl, de, uk and claims WCAG 2.2 AA / EAA compliance with an audio fallback (vendor claim, not an independent audit). Source: https://github.com/altcha-org/altcha
- Cap is Apache-2.0; `validateToken` is single-use by default; storage hooks are yours to write; `@cap.js/server` last released 4.0.5 on 2025-12-14. Source: https://github.com/tiagozip/cap/blob/main/docs/guide/server.md
- Cap has no built-in nl or uk translations. Source: https://github.com/tiagozip/cap/blob/main/docs/guide/widget.md
- mCaptcha excluded: AGPL, no push since 2025-10-07.

**Unresolved (could not stand behind):**

- Whether either widget is safe in the static export (SSR) — unresolved: unverifiable. Plan to load it in a `'use client'` component via `useEffect` or a dynamic import.

Lead option: ALTCHA, with a replay store configured.

## Open questions

- Who on the team can open the submissions spreadsheet (access list for the privacy page and the Drive mount)?
- How the one-month deletion is done: the drive API's GDPR erasure is still planned (its v2.0), and Drive keeps old file versions and trash, so deleting a record and regenerating the mirror does not erase it. See [[drive-api-erasure-for-retention]] todo.
