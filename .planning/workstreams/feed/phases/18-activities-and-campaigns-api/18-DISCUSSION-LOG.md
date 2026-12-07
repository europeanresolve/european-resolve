# Phase 18: Activities and campaigns API - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 18-activities-and-campaigns-api
**Areas discussed:** Sheet layout, Activity bodies, Preview CORS, Content guide

---

## Sheet layout

| Option | Description | Selected |
|--------|-------------|----------|
| One workbook, tabs | work.xlsx with Activities, Campaigns, Campaign stats tabs; one env var | ✓ |
| Separate files | activities.xlsx and campaigns.xlsx, like positions.xlsx | |

| Option | Description | Selected |
|--------|-------------|----------|
| Stats tab, one row each | campaign slug, value, unit/currency, label, order | ✓ |
| Fixed columns | stat1..stat3 columns on the campaign row | |

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed list | unknown values skip the row; delivery triggers the OPSEC gate | ✓ |
| Free text, 'delivery' reserved | typos could bypass the gate | |

| Option | Description | Selected |
|--------|-------------|----------|
| Checkbox + initials | published checkbox, opsec_checked initials | ✓ |
| Two checkboxes | no record of who checked | |
| Status column | draft / ready / published | |

**User's choice:** all recommended options. Exact type list and column names left to Claude, proposed in the guide.

---

## Activity bodies

| Option | Description | Selected |
|--------|-------------|----------|
| Subfolder next to workbook | …/work/activities/<slug>.docx | ✓ |
| Same folder as workbook | files side by side | |

| Option | Description | Selected |
|--------|-------------|----------|
| Serve without body | missing docx still lists the activity | ✓ |
| Hold it back | no docx means not published | |

| Option | Description | Selected |
|--------|-------------|----------|
| 503, like positions | never answer as if the body were empty | ✓ |
| Serve without body | transient error publishes a body-less page | |

**User's choice:** all recommended options.

---

## Preview CORS

| Option | Description | Selected |
|--------|-------------|----------|
| Branch alias in env | EXTRA_ALLOWED_ORIGINS, no code change | |
| Pattern for this project | any https://<label>.european-resolve.pages.dev | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Same list for all | GET CORS and volunteer POST share one check | ✓ |
| GET routes only | previews read but never write | |

| Option | Description | Selected |
|--------|-------------|----------|
| Env-configured | PREVIEW_ORIGIN_SUFFIX, empty = off, one DNS label, https only | ✓ |
| Always on, hardcoded | no off switch | |

**User's choice:** pattern (not the recommended env alias), shared check, env-configured switch.

---

## Content guide

| Option | Description | Selected |
|--------|-------------|----------|
| Guide tab in the workbook | repo keeps the source text | ✓ (modified) |
| Doc in the Drive folder | GUIDE.docx next to the workbook | |
| Repo docs only | editors in Drive won't see it | |

| Option | Description | Selected |
|--------|-------------|----------|
| Privacy owner, before go-live | tracked manual step before phase 22 | |
| Privacy owner, in phase 18 | phase 18 blocked on sign-off | |
| You review it | user approves during phase 18 verification | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Anyone but the author | second person checks delivery posts | |
| Author may self-check | column only records confirmation | ✓ |

**User's choice:** "guide tab in work.xlsx (containing summary and a link to the full guide), backend never reads it, the repo keeps the source (work-content-guide.md)." User reviews the guide; author may self-check.

---

## Claude's Discretion

- Column names, type list, partners format, campaign status values
- Response shapes, sort order, error codes, env var names, file layout
- Location of work-content-guide.md in the repo and the Guide tab link target

## Deferred Ideas

- Images (v1.4), editor publish button (future)
