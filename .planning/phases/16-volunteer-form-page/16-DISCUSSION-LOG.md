# Phase 16: Volunteer form page - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 16-volunteer-form-page
**Areas discussed:** Page URL and entry points, Showing and choosing positions, Stale or failed positions data, Form details and after-submit

---

## Page URL and entry points

| Option | Description | Selected |
|--------|-------------|----------|
| /volunteer | Short, top level next to /events, /about, /privacy | ✓ |
| /get-involved | Broader, less specific | |
| /about/volunteer | Under org pages, longer | |

**Entry points:** Sitemap selected; free text: "We'll refer to it from our social media posts". Nav, Footer, home CTA not selected.

| Locale option | Description | Selected |
|--------|-------------|----------|
| Same as event hub | LocaleProvider + LanguageSwitcher, one URL | ✓ (then narrowed) |
| Per-locale URLs | /volunteer/fr etc. | |

**Strings:** Shared files, `volunteer.*` keys ✓ (vs separate files, you decide).

**Lang in link** (?lang= / browser language / both / neither): user answered "for now, let's not localize yet".
**Clarification:** No ?lang= only / English-only page / **English now, i18n-ready ✓**.
**OG preview:** Org default image + volunteer text ✓ (vs new image, you decide).

---

## Showing and choosing positions

| Option | Description | Selected |
|--------|-------------|----------|
| Cards + Apply button | Preselects and focuses the form; form keeps a select | ✓ |
| Radio cards inside the form | List is the first fieldset | |
| Cards + one form per position | Inline form per card | |

**One open:** Preselect ✓ (vs always choose explicitly).
**Deadline:** "Apply by <date>" when set, past shown as-is ✓ (vs hide past, show nothing).
**Description:** Keep line breaks / single paragraph / **Basic markdown ✓**.
**Markdown:** Small built-in subset / **react-markdown ✓** / marked + DOMPurify.
**Links:** Same tab ✓ (vs new tab).

---

## Stale or failed positions data

| Option | Description | Selected |
|--------|-------------|----------|
| Fail the build | Cloudflare keeps last good deploy | |
| Build with a neutral 'loading' state | Client refresh fills it; no-JS sees no list | ✓ |
| Build as 'no positions' | Same as /events degradation | |

**Live empty:** Trust live, show the notice ✓ (vs keep build-time list).
**Closed position on submit:** Inline error + refresh list ✓ (vs inline error only).
**Notice:** Text + contact email ✓ (vs text only, text + social links).
**Both fail:** Error notice + retry + email ✓ (vs reuse no-positions notice).

---

## Form details and after-submit

**Help areas:** Optional ✓ (vs at least one, drop from form).
**Success:** Replace form with thank-you ✓ (vs message above reset form).
**Intro copy:** Claude drafts, user reviews ✓ (vs user provides, no intro).
**Preview env:** Live backend + branch alias / **Backend not deployed yet ✓**.

---

## Claude's Discretion

- Error wording, honeypot field name, env var name, component split, field order, autocomplete, client checks, timeouts.

## Deferred Ideas

- fr/nl/de/uk translations and a LanguageSwitcher on /volunteer
- ?lang= link parameter / browser-language detection
- Dedicated volunteer OG image
- Nav/Footer/home links to /volunteer
