# Phase 15: Open positions API - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 15-open-positions-api
**Areas discussed:** Sheet layout, What counts as open, Position identity, Freshness and failure

---

## Sheet layout

| Option | Description | Selected |
|--------|-------------|----------|
| Env-configured URL path | One env var with the drive API path, appended to STORAGE_API_URL | ✓ |
| Hardcoded path in code | Constants in backend/src; a Drive move needs a deploy | |

| Option | Description | Selected |
|--------|-------------|----------|
| Same API key, add grant | Reuse the Phase 14 Bearer key, add `{mount}:read` | ✓ |
| Anonymous mount | No key; relies on the drive API being internal | |

| Option | Description | Selected |
|--------|-------------|----------|
| One language, shown as-is | Staff write each position once | ✓ |
| Per-locale columns | title_en, title_uk, ... with fallback, `?lang=` | |
| Language column per row | Rows tagged per language | |

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed English headers, case/space tolerant | Missing required column makes the sheet invalid | ✓ |
| Exact headers only | Byte-exact match | |

**User's choice:** all recommended options.

---

## What counts as open

| Option | Description | Selected |
|--------|-------------|----------|
| Delete the row | Every listed row is open | ✓ |
| Status column | Open/Closed column | |

| Option | Description | Selected |
|--------|-------------|----------|
| Hide after the deadline day | Auto-close after the deadline (Europe/Brussels) | |
| Deadline is display-only | Shown but not enforced | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Skip the row, log a warning | Incomplete rows left out, others still serve | ✓ |
| Serve whatever is there | Only Title required | |
| Fail the whole list | Any bad row invalidates the sheet | |

| Option | Description | Selected |
|--------|-------------|----------|
| Keep the first duplicate title, log a warning | Titles stay unique | ✓ |

Follow-up, text in a Deadline cell (e.g. "rolling"):

| Option | Description | Selected |
|--------|-------------|----------|
| Skip it, deadline must be a date or empty | Clean ISO date for the page | ✓ |
| Drop the deadline, keep the row | deadline null, warning | |
| Pass the text through | Free string | |

**User's choice:** delete-row closing, display-only deadline, skip bad rows (including non-date deadlines), first duplicate wins.

---

## Position identity

| Option | Description | Selected |
|--------|-------------|----------|
| By title | `position` carries the served title | ✓ |
| By an ID column | Staff maintain a unique id per row | |

| Option | Description | Selected |
|--------|-------------|----------|
| Exact after trimming | Compare as-is | ✓ |
| Case and space insensitive | Tolerant, store canonical title | |

| Option | Description | Selected |
|--------|-------------|----------|
| Just the title | Same record shape as Phase 14 | ✓ |
| Title plus a snapshot | Needs a collection schema change | |

| Option | Description | Selected |
|--------|-------------|----------|
| 422 with field error | Same shape as validation errors, `fields.position` | ✓ |
| Dedicated code | e.g. `position_closed` | |

**Notes:** Phase 14 returns validation errors as 400 `validation_failed`; recorded as "same status and shape as existing validation errors" (400) so the page handles one path.

---

## Freshness and failure

| Option | Description | Selected |
|--------|-------------|----------|
| No backend cache | Rely on the drive API's 5-min cache | ✓ |
| Short in-memory cache | e.g. 60 s | |

| Option | Description | Selected |
|--------|-------------|----------|
| 503 positions_unavailable | Page keeps its build-time list | ✓ |
| 200 with an empty list | Hides outages | |

| Option | Description | Selected |
|--------|-------------|----------|
| 503, store nothing | Position can't be verified | ✓ |
| Accept unchecked | Breaks POS-02 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Same origin rule as POST, max-age=60 | CORS only for european-resolve.org | ✓ |
| CORS allow, no-store | Always fresh | |

Follow-ups (the POST guard 403s on a missing Origin, and Phase 16 runs on a `*.pages.dev` preview):

| Option | Description | Selected |
|--------|-------------|----------|
| GET never 403s; CORS header only for allowed origin | Build fetch without Origin works | ✓ |
| Same 403 guard as POST | Build must fake Origin | |

| Option | Description | Selected |
|--------|-------------|----------|
| Extra allowed origins via env | Empty in production, preview origin while testing | ✓ |
| Leave it to Phase 16 | | |

| Option | Description | Selected |
|--------|-------------|----------|
| No limit on GET | max-age absorbs repeat loads | ✓ |
| Separate, generous limit | e.g. 300/h | |

---

## Claude's Discretion

- GET /positions response shape and field names, env var names, file layout, how the position check is injected, log and message wording.

## Deferred Ideas

- Per-locale position text; status column and auto-hiding after the deadline.
