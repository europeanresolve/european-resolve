---
status: complete
phase: 12-final-copy-legal-footer-and-release
source: 12-01-SUMMARY.md, 12-02-SUMMARY.md, 12-03-SUMMARY.md, 12-04-SUMMARY.md, 12-VERIFICATION.md
started: 2026-11-29T23:50:00Z
updated: 2026-11-30T00:10:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Footer layout at desktop, 375px and 320px
expected: Legal lines stack in a column under the email; left-aligned on desktop, centred on narrow widths; no horizontal scroll
result: pass

### 2. Footer language switch and reload
expected: Switching FR, NL, DE, UK changes the legal labels (FR: Numéro d'entreprise / Siège social / RPM Louvain; NL: Ondernemingsnummer / Maatschappelijke zetel / RPR Leuven) and the language persists after reload
result: pass

### 3. Business card URL in a private window
expected: https://european-resolve.org/about/team/serhiy-onyshchenko (as printed on the card or its QR) loads the profile with photo, no redirect hop
result: pass

### 4. Copy read-through
expected: /, /about, /privacy and one profile read as final org copy: Mission and History final, homepage teaser agrees with Mission, no interim wording
result: pass

## Summary

total: 4
passed: 4
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps
