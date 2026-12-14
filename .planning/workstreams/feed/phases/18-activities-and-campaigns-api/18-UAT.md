---
status: testing
phase: 18-activities-and-campaigns-api
source: [18-VERIFICATION.md]
started: 2026-12-14T01:01:32Z
updated: 2026-12-14T01:01:32Z
---

## Current Test

number: 1
name: Live workbook and docs folder
expected: |
  Only published, OPSEC-checked rows appear, dates match the cells, bodies appear for activities with documents.
awaiting: user response

## Tests

### 1. Live workbook and docs folder
expected: Deploy with the real WORK_WORKBOOK_PATH and WORK_ACTIVITY_DOCS_PATH, then call /activities, /activities/<slug> and /campaigns. Only published, OPSEC-checked rows appear, dates match the cells, bodies appear for activities with documents.
result: [pending]

### 2. Real CORS call from a Pages preview
expected: Load a preview deployment that fetches the API, and curl with an unrelated https://x.pages.dev Origin. The preview origin is echoed in Access-Control-Allow-Origin, the unrelated one is not. The deployed PREVIEW_ORIGIN_SUFFIX is one Pages project.
result: [pending]

### 3. Image grammar against a live conversion
expected: Read an activity whose .docx has an image with a caption or title. No /v1/ text appears in the returned body.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
