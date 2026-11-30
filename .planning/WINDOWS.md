---
schema_version: 1
open_count: 1
waived_count: 0
fixed_count: 0
total_count: 1
last_updated: 2026-11-30T19:31:05.844Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 16 | unrun-verify | .planning/phases/16-volunteer-form-page/16-04-PLAN.md |  | Task 2 human-check: /volunteer layout at 320-375px light/dark | open |  | 2026-11-30T19:31:05.844Z |  |

````json
[
  {
    "id": 1,
    "kind": "unrun-verify",
    "phase": "16",
    "file": ".planning/phases/16-volunteer-form-page/16-04-PLAN.md",
    "line": null,
    "description": "Task 2 human-check: /volunteer layout at 320-375px light/dark",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-30T19:31:05.844Z",
    "resolved_at": null,
    "milestone": "v1.2"
  }
]
````
