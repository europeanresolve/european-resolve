---
phase: 12-final-copy-legal-footer-and-release
verified: 2026-11-29T23:40:00Z
status: human_needed
score: 4/4 must-haves verified
covered_files:
  - .planning/phases/12-final-copy-legal-footer-and-release/12-01-PLAN.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-01-SUMMARY.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-02-PLAN.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-02-SUMMARY.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-03-PLAN.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-03-SUMMARY.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-04-PLAN.md
  - .planning/phases/12-final-copy-legal-footer-and-release/12-04-SUMMARY.md
  - public/_redirects
  - src/__tests__/copy-sweep.test.tsx
  - src/__tests__/legal-footer.test.tsx
  - src/components/layout/Footer.module.css
  - src/components/layout/Footer.tsx
  - src/components/layout/LegalNotice.tsx
  - src/data/organisation.ts
covered_digest: "v4:sha256:6e5634d678b70de682af099d1cfb819df2465c2b96c645e7f8a3ad6569090bbb"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Footer wrapping at 320px, 375px and desktop on https://european-resolve.org (includes commit 78f48c6, stack legal details in a column, which landed after the production matrix)"
    expected: "Enterprise number, registered office and court lines stack in a column, no horizontal scroll or clipping at 320px"
    why_human: "Layout rendering; the CSS fix 78f48c6 was never checked in a browser by the agent"
  - test: "Switch language to FR, NL, DE, UK in the live nav, then reload"
    expected: "Footer legal lines change label language (FR: Numéro d'entreprise / Siège social / RPM Louvain; NL: Ondernemingsnummer / Maatschappelijke zetel / RPR Leuven) and persist after reload"
    why_human: "Needs a real browser (html lang MutationObserver and persisted locale); jsdom tests cover the mechanism only"
  - test: "Open https://european-resolve.org/about/team/serhiy-onyshchenko in a private window, from a real printed card or its QR"
    expected: "Profile loads with 200, no redirect hop, photo shown; printed form of the URL matches"
    why_human: "curl proved the profile path only; the physical card was never read"
  - test: "Read through /, /about, /privacy and one team profile"
    expected: "Mission and History read as the final org copy, homepage teaser agrees with Mission, no interim wording"
    why_human: "Copy quality and agreement are editorial judgements; the sweep test proves only the absence of draft markers"
---

# Phase 12: Final copy, legal footer and release Verification Report

**Phase Goal:** Visitors to european-resolve.org get the finished About Us section with the org's own Mission and History copy and a legally complete footer, released in one merge to `main` with every legacy team link still working.
**Verified:** 2026-11-29
**Status:** human_needed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP success criterion) | Status | Evidence |
|---|-----------------------------------|--------|----------|
| 1 | `/about` Mission and History show final org copy, homepage teaser agrees, no draft copy remains | VERIFIED (editorial read pending) | `src/app/about/page.tsx` has Mission and History sections with real prose, no markers. `src/__tests__/copy-sweep.test.tsx` (45 cases) passes, proven by 3 mutation REDs in 12-02 SUMMARY. STATE.md records Mission and History as final and live since Phase 11. Whether the copy is the org's intended text and the teaser agrees needs a human read. |
| 2 | Footer on every page shows enterprise number, registered office and RPR/RPM with court district | VERIFIED | `Footer` is rendered once in `src/app/layout.tsx:39`, so it covers every route. `LegalNotice` renders all three lines from `src/data/organisation.ts` for en, nl, fr, de, uk (`Record<LocaleCode,...>`, so a new locale cannot omit it). Live curl on production: `1036.998.789` present on `/`, `/about`, `/privacy`, `/events`, `/events/2026-run-for-ukraine/`, `/about/team/serhiy-onyshchenko`, and the 404 page. Court confirmed by the user in 12-03 (court_confirmed=yes). |
| 3 | Pre-merge curl matrix on the preview deploy passes: 7 team 301s incl. card URL form, `/team` and `/team/` 301s, photos 200 with no hop, `/r4u/:slug` redirecting | VERIFIED | 12-03 SUMMARY records 80 ok rows on `ziohimself-volunteer-form.european-resolve.pages.dev`, plus the card URL row. `public/_redirects` holds all 7 slugs with and without trailing slash, `/team`, `/team/`, and `/r4u/:slug`; photos deliberately not redirected. |
| 4 | Branch reaches `main` in one merge, same matrix passes against european-resolve.org | VERIFIED (with wording deviation) | 12-04: fast-forward merge to `main`, `origin/main` moved; `origin/main` and `HEAD` are both `78f48c6`. I re-ran the matrix against production now: 7 x (301 no-slash, 301 with-slash, `.png` 200, profile 200) all as expected, `/team` and `/team/` give 301 `/about#team`, `/r4u/test` gives 301 `/events/2026-run-for-ukraine/fundraise/test`. Deviation: the SC says the route move goes live in the same deploy as the final copy, but Phase 11 was deployed on 2026-11-16 (STATE.md, "SUPERSEDED"). Intent (links keep working, matrix passes on production) is met. |

**Score:** 4/4 truths verified, 0 behavior-unverified.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/data/organisation.ts` | Enterprise number, office, per-locale labels and court | VERIFIED | 5 locales, no stubs, no em dashes |
| `src/components/layout/LegalNotice.tsx` | Locale-following legal lines | VERIFIED | Client component, `useSyncExternalStore` on `html lang`, falls back to en |
| `src/components/layout/Footer.tsx` | Mounts LegalNotice | VERIFIED | Imported and rendered |
| `src/__tests__/legal-footer.test.tsx` | Tests incl. modulo-97 check, runtime lang switch | VERIFIED | Passes |
| `src/__tests__/copy-sweep.test.tsx` | Draft-copy sweep | VERIFIED | Passes; mutation-proven |
| `public/_redirects` | Legacy team and r4u redirects | VERIFIED | 15 lines present, matches production behavior |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `src/app/layout.tsx` | `Footer` | `<Footer />` at line 39 | WIRED |
| `Footer` | `LegalNotice` | import + render | WIRED |
| `LegalNotice` | `organisation` / `legalNoticeCopy` | import, values rendered | WIRED |
| `<html lang>` | `LegalNotice` | MutationObserver | WIRED (browser switch is a human item) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full test suite | `npx vitest run` | 15 files, 302 passed | PASS |
| Typecheck | `npm run typecheck` | exit 0 | PASS |
| Production redirects, photos, profiles | `curl` over 7 slugs, `/team`, `/team/`, `/r4u/test` | all as specified | PASS |
| Legal number on production pages | `curl ... \| grep -c 1036.998.789` | 1 on every checked page incl. 404 | PASS |

### Probe Execution

No probes declared. SKIPPED.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| LEGAL-01 | 12-01 | Footer on every page shows enterprise number, registered office, RPR/RPM court | SATISFIED | See truth 2 |
| ABOUT-03 | 12-02 | Mission shows final org copy | SATISFIED (human read pending) | See truth 1 |
| ABOUT-04 | 12-02 | History shows org copy | SATISFIED (human read pending) | See truth 1 |
| QA-02 | 12-03, 12-04 | Redirects verified with curl on preview before merge, `/r4u/:slug` still works | SATISFIED | See truths 3 and 4 |

No orphaned requirements: REQUIREMENTS.md maps exactly these four IDs to Phase 12. Their checkboxes and traceability rows still read Pending and need updating by the orchestrator.

### Anti-Patterns Found

None. No TBD/FIXME/XXX/TODO markers in the touched files (the copy-sweep test enforces this).

### Notes and Residual Risks (non-blocking)

- `78f48c6` (footer CSS stack fix) came after the 12-04 production matrix. CSS only; the production curl above runs on that deploy but visual correctness is unchecked (human item 1).
- Merge and branch push were done by the agent on explicit user approval, not by a human as ADR-002 normally requires. Recorded in the SUMMARYs; not a goal gap.
- uk court is shown as Latin "RPR Leuven" (registry identifier, deliberate, per 12-01).
- `www.european-resolve.org` has no DNS; out of scope for this phase.
- The court district "Leuven" was derived by the user, not taken from the KBO extract; the user confirmed it in 12-03.
- 12-03 and 12-04 SUMMARY files are hand-written and brief; their matrix output is consistent with my independent re-run.

### Human Verification Required

See the `human_verification` frontmatter: footer wrapping at 320px, FR/NL/DE/UK language switch plus reload, card URL in a private window, copy read-through.

### Gaps Summary

No gaps. All four success criteria hold against the code and against live production. The status is `human_needed` only because four browser or editorial checks cannot be automated.

---

_Verified: 2026-11-29_
_Verifier: Claude (gsd-verifier)_
