---
phase: 16-volunteer-form-page
reviewed: 2026-11-30T19:43:00Z
recorded: 2026-11-30T20:48:40Z
source: 16-REVIEW.md
---

# Phase 16: Review disposition

| ID | Severity | Summary | Disposition | Notes |
|----|----------|---------|-------------|-------|
| CR-01 | critical | `formatDeadline` throws on invalid ISO dates | **fixed** | Commits `b1d8d9a`, `9108ee7` |
| WR-01 | warning | `setLoadFailed` inside `setPositions` updater | **fixed** | Commit `9108ee7` |
| WR-02 | warning | Empty build + failed refresh shows empty notice | **fixed** | Commits `9108ee7`, `8691286` |
| WR-03 | warning | Honeypot 201 shows thank-you | **fixed** | Client silent reject; `54d89e4` |
| IN-01 | info | Duplicate `CopyWithEmail` | open | Out of fix scope |
| IN-02 | info | No position JSON shape guard in `fetchPositions` | open | Out of fix scope |