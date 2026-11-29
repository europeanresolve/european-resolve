---
status: testing
phase: 12-final-copy-legal-footer-and-release
source: 12-01-SUMMARY.md, 12-02-SUMMARY.md, 12-03-SUMMARY.md, 12-04-SUMMARY.md, 12-VERIFICATION.md
started: 2026-11-29T23:50:00Z
updated: 2026-11-29T23:50:00Z
---

## Current Test

number: 1
name: Footer layout at desktop, 375px and 320px
expected: |
  On https://european-resolve.org (hard reload), the three legal lines (Enterprise number, Registered office, RPR Leuven) stack in a column under the info@ link, left-aligned on desktop, centred at 375px and 320px, with no horizontal scroll or clipping.
awaiting: user response

## Tests

### 1. Footer layout at desktop, 375px and 320px
expected: Legal lines stack in a column under the email; left-aligned on desktop, centred on narrow widths; no horizontal scroll
result: [pending]

### 2. Footer language switch and reload
expected: Switching FR, NL, DE, UK changes the legal labels (FR: Numéro d'entreprise / Siège social / RPM Louvain; NL: Ondernemingsnummer / Maatschappelijke zetel / RPR Leuven) and the language persists after reload
result: [pending]

### 3. Business card URL in a private window
expected: https://european-resolve.org/about/team/serhiy-onyshchenko (as printed on the card or its QR) loads the profile with photo, no redirect hop
result: [pending]

### 4. Copy read-through
expected: /, /about, /privacy and one profile read as final org copy: Mission and History final, homepage teaser agrees with Mission, no interim wording
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
