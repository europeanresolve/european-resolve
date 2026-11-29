# Phase 12 Context: Final copy, legal footer and release

## Locked facts (from user, verified against KBO Public Search extract dated 2026-11-28)
- Legal name: European Resolve, ASBL/VZW (Vereniging zonder winstoogmerk), active since 2026-04-17
- Enterprise number: 1036.998.789 (display with dots; KBO format)
- Registered office: Bosveld 2, 3150 Haacht
- RPR/RPM court district: Leuven (Haacht is in the Leuven judicial arrondissement; NOT in the KBO extract, derived by the user, flag for one-time confirmation). Display "RPR Leuven" (nl, de, en) and "RPM Louvain" (fr); uk to be decided by planner, informal register rules in CLAUDE.md.

## Scope notes
- Mission and History copy are already final and live (STATE.md); ABOUT-03/04 reduce to a verification sweep for interim/draft copy.
- LEGAL-01: footer on every page, all 5 locales (en, de, fr, nl, uk). No em dashes in copy.
- QA-02 and release gate follow the Phase 11 pattern (11-04): human push to feature branch, Cloudflare preview curl matrix, single merge to main, same matrix against production.
- TDD requested by user: legal data and footer rendering get tests first.
