---
phase: 19
review: 19-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "Request timeout is cleared before the response body is read"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Rows are cast to `Activity[]` without validation, so a null or malformed row throws or ships broken markup"
  - id: WR-03
    severity: warning
    disposition: open
    title: "`visibleActivities` treats empty or non-ISO date strings as visible"
  - id: WR-04
    severity: warning
    disposition: open
    title: "Keyboard focus ring on carousel cards is likely clipped by the scroll container"
  - id: IN-01
    severity: info
    disposition: open
    title: "`fillTemplate` replaces keys sequentially, so a value containing `{otherKey}` is re-substituted"
  - id: IN-02
    severity: info
    disposition: open
    title: "`loadCampaignsOrThrow` fails the `/work` build when there are zero campaigns"
  - id: IN-03
    severity: info
    disposition: open
    title: "`useFreshActivities` effect omits `limit` from its dependencies and has no catch"
  - id: IN-04
    severity: info
    disposition: open
    title: "The build-smoke cleanup deletes `.next` and `out` unconditionally"
  - id: IN-05
    severity: info
    disposition: open
    title: "Vacuous assertions and ambient-env dependence in tests"
open: 9
total: 9
recorded: 2026-12-14T09:21:37.502Z
---

# Phase 19: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
