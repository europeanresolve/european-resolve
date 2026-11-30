---
title: Decide how volunteer submissions are deleted after one month
date: 2026-11-29
priority: high
audit_acknowledged:
  milestone: v1.1
  at: 2026-11-30
---

Retention is one month, or earlier on request. The drive API's GDPR erasure is still planned (its v2.0): Drive keeps old `.xlsx` versions and moves deleted files to the trash, so deleting a record and regenerating the mirror does not erase the data. Before the volunteer form goes live, either bring the erasure procedure forward in the drive API (see its README "GDPR erasure (planned)") or document a manual procedure (delete record, delete mirror, purge trash and versions, regenerate).

Context: `.planning/notes/forms-backend-architecture.md`
