---
phase: 12-final-copy-legal-footer-and-release
plan: 01
subsystem: layout
tags: [legal, footer, i18n, tdd]
requires: []
provides:
  - organisation data (enterprise number, registered office) and legalNoticeCopy for en, nl, fr, de, uk
  - LegalNotice client component in the root-layout Footer
affects: [12-03, 12-04]
tech-stack:
  added: []
  patterns: [html lang attribute as shared locale signal via useSyncExternalStore + MutationObserver]
key-files:
  created:
    - src/__tests__/legal-footer.test.tsx
    - src/data/organisation.ts
    - src/components/layout/LegalNotice.tsx
  modified:
    - src/components/layout/Footer.tsx
    - src/components/layout/Footer.module.css
key-decisions:
  - "Footer stays a server component; only LegalNotice is client"
  - "uk court kept as Latin 'RPR Leuven' (registry identifier, no sourced transliteration)"
  - "legalNoticeCopy is Record<LocaleCode, ...> so a new locale cannot ship without legal copy"
status: complete
commits: 4
plan_head_before: 59c2160f3f081d2df703f435dc61730ad269262c
plan_head_after: 08cf2949fbb4b19514f2f9e07c5e45666bf832b2
actuals:
  tokens: 6000
  tasks: 2
  commits: 4
---

# Phase 12 Plan 01: Legal footer Summary

Legal identification (enterprise number 1036.998.789, Bosveld 2, 3150 Haacht, RPR Leuven / RPM Louvain) in the footer of every page in en, nl, fr, de and uk, following the page language via the html lang attribute.

## Tasks and commits

| Task | Phase | Commit |
| ---- | ----- | ------ |
| 1 Legal notice end to end (en) | RED | 5c529bd `test(12-01): add failing legal footer tests` |
| 1 | GREEN | 01fc095 `feat(12-01): render legal notice in footer` |
| 2 de, fr, nl, uk copy | RED | e338160 `test(12-01): add failing locale tests for the legal notice` |
| 2 | GREEN | 08cf294 `feat(12-01): add de, fr, nl and uk legal copy` |

## RED evidence

- Task 1: `npm test -- src/__tests__/legal-footer.test.tsx`, exit 1, 5 failed / 1 passed. Failing: "has the KBO enterprise number in dotted format" (expected '' to be '1036.998.789'), "enterprise number passes the Belgian modulo-97 check", "has the registered office" (expected '' to be 'Bosveld 2, 3150 Haacht'), and the two English render tests (html lang undefined / en). All assertion failures against the stub data module.
- Task 2: same command, 6 failed / 11 passed. Failing: "has copy for exactly en, de, fr, nl, uk" (expected ['en'] to deeply equal ['de','en','fr','nl','uk']), "renders nl/fr/de/uk lines" (English fallback shown), "follows a runtime html lang change" (never switched to French).

## Verification

- `npm test`: 14 files, 257 tests pass. `npm run lint` and `npm run typecheck` clean. Prettier check clean on touched files.
- `rm -rf out && npm run build`: exit 0, 17 HTML pages (excluding `_next`); none missing the three English legal lines (includes 404.html).
- Acceptance greps: `1036.998.789` in exactly `src/__tests__/legal-footer.test.tsx` and `src/data/organisation.ts`; LegalNotice referenced twice in Footer.tsx; MutationObserver present; `RPM Louvain` 1, `RPR Leuven` 4, `Номер підприємства` 1.
- Tracer gate: Task 1 verified end to end against the static export before Task 2 expanded.

## Deviations from Plan

None - plan executed as written. Minor note: during Task 1 the data module type was `Partial<Record<LocaleCode,...>> & { en }` (per plan), tightened to a full `Record` in Task 2 (per plan). Stub/cast `key as keyof typeof legalNoticeCopy` in LegalNotice is a harmless type narrowing after `Object.hasOwn`.

## Known Stubs

None.

## Flagged for human (carried from plan)

- Court district "Leuven" is user-derived, not in the KBO extract; to be confirmed in 12-03 Task 2 before merge.

## Threat Flags

None.

## Self-Check: PASSED

Files exist (organisation.ts, LegalNotice.tsx, legal-footer.test.tsx); commits 5c529bd, 01fc095, e338160, 08cf294 are ancestors of HEAD.
