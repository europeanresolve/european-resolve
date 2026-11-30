---
status: testing
phase: 16-volunteer-form-page
source: [16-VERIFICATION.md]
started: 2026-11-30T19:48:00Z
updated: 2026-11-30T19:48:00Z
---

## Current Test

number: 1
name: Local E2E (D-20)
expected: |
  Backend on :8080 with drive API env; NEXT_PUBLIC_BACKEND_URL in .env.local.
  Submit one application: thank-you names position; one record in volunteer collection; no OPTIONS on /positions.
awaiting: user response

## Tests

### 1. Local E2E (D-20): backend on :8080 with drive API env, NEXT_PUBLIC_BACKEND_URL in .env.local, submit one application
expected: Thank-you names position; one record in volunteer collection; no OPTIONS on /positions
result: [pending]

### 2. Live sheet: add/remove positions.xlsx row after cache TTL; submit after removing selected position
expected: Reload shows new row without rebuild; closed position shows D-15 message, refetch, entries kept
result: [pending]

### 3. VoiceOver keyboard walk-through on /volunteer (empty submit, summary links, success, backend stopped)
expected: Visual tab order; honeypot skipped; Apply focuses select; summary, send-error and thank-you focused and announced; visible focus ring (roadmap SC3)
result: [pending]

### 4. Cloudflare preview on feature branch ZioHimself/volunteer-form (never main)
expected: Build succeeds; without deployed backend shows checking then load-error with Try again; production has no /volunteer
result: [pending]

### 5. No-JS load of built /volunteer (serve out or preview)
expected: Pre-rendered state readable; Send disabled when list pre-rendered; noscript contact line visible
result: [pending]

### 6. Viewport layout (16-04): npm run dev, /volunteer at 375px and 320px, light and dark
expected: Centre column, no horizontal scroll; first card or notice on first screen at 375px; readable text and input borders including field errors
result: [pending]

### 7. WCAG contrast on /volunteer (16-04 backstop)
expected: Text/background pairs ≥4.5:1 and input borders ≥3:1 in light and dark with --color-red-60 error override
result: [pending]

### 8. Long titles at 320px (16-01 backstop)
expected: Titles and bare URLs stay inside cards at 320px width
result: [pending]

### 9. BMP emoji at maxLength (16-02 backstop)
expected: Emoji-filled fields at maxLength are not rejected by backend for UTF-16 vs code point length
result: [pending]

## Summary

total: 9
passed: 0
issues: 0
pending: 9
skipped: 0
blocked: 0

## Gaps