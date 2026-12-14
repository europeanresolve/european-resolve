# Phase 18 code review disposition

Source: 18-REVIEW.md (standard depth, 17 files). Advisory; recorded by the execute-phase orchestrator.

| Finding | Severity | Disposition | Note |
|---------|----------|-------------|------|
| WR-01 | Warning | open | stripImages can leave an internal /v1/<mount>/ path in the public body |
| WR-02 | Warning | open | PREVIEW_ORIGIN_SUFFIX three-label floor accepts s3.amazonaws.com |
| IN-01 | Info | open | /positions rows without Deadline key now publish deadline null |
| IN-02 | Info | open | Future-dated OPSEC-checked activities are served (decision for the user) |
| IN-03 | Info | open | Date cell with surrounding whitespace drops the row |
| IN-04 | Info | open | Missing body vs wrong docs folder look identical |
| IN-05 | Info | open | Duplicated 404 check, repeated campaign warnings |
