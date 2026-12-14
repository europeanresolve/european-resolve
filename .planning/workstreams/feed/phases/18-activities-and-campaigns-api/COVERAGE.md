# API Coverage — drive API (mailbox-org-drive-rest-api)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.

Phase 18 adds two reads to the backend's use of the drive API, with the same key: per-tab sheet reads of `work.xlsx` (D-01) and document reads of `work/activities/<slug>.docx` as Markdown (D-06). The key needs only `<mount>:read` for the work mount (manual deploy step, `backend/.env.example`). Operation list taken from the drive API README (collection operations, content mount routes, operator routes); Phase 15's matrix is re-decided here, not carried over.

| capability | decision | reason |
|---|---|---|
| mount sheet read (`GET /v1/{mount}/{path}.xlsx/{sheet}`) | INTEGRATE | |
| mount document read, docx to Markdown (`GET /v1/{mount}/{path}.docx`) | INTEGRATE | |
| collection create (`POST /v1/{name}`) | INTEGRATE | |
| mount workbook read, all sheets (`GET /v1/{mount}/{path}.xlsx`) | OPT-OUT | explicitly out of scope: D-01 locks per-tab reads; both hit the same cached workbook parse, and a whole-workbook read would also return the Guide tab the backend never reads (D-14) |
| mount image reads (`.../{file}.docx/images/{n}.{ext}`) | OPT-OUT | not needed yet: v1.3 is text-only; image nodes are stripped from bodies (D-09) and no photo or thumbnail column exists (D-26); images are v1.4 (IMG-01 to IMG-04) |
| mount folder listing (`GET /v1/{mount}/{folder}/`) | OPT-OUT | not needed: the backend builds one document path from the env folder and a validated slug (D-06); it never lists |
| conditional read (`If-None-Match`, `304`) | OPT-OUT | explicitly out of scope: no backend cache (P15 D-13); the drive API keeps the ETag cache |
| raw download (`?download`) | OPT-OUT | not needed: the drive API is the single xlsx and docx parse site |
| cache refresh (`POST /cache/refresh`) | OPT-OUT | explicitly out of scope: operator route (grant `cache:refresh`), never on the public-facing backend key; edits show within the 5 minute TTL |
| collection list (`GET /v1/{name}`) | OPT-OUT | not needed: the backend never reads submissions back (Phase 14 D-07, data minimisation) |
| collection get (`GET /v1/{name}/{id}`) | OPT-OUT | not needed: same reason as list |
| collection replace (`PUT /v1/{name}/{id}`) | OPT-OUT | explicitly out of scope: submissions are write-once |
| collection patch (`PATCH /v1/{name}/{id}`) | OPT-OUT | explicitly out of scope: same reason as replace |
| collection delete (`DELETE /v1/{name}/{id}`) | OPT-OUT | not needed yet: erasure and retention belong to v1.2 Phase 17 (todo `drive-api-erasure-for-retention`) |
| `Idempotency-Key` on create | OPT-OUT | explicitly out of scope: unchanged from Phase 14 (threat T-14-06) |
| operator mirror status and rebuild (`GET /mirror/status`, `POST /mirror`) | OPT-OUT | explicitly out of scope: operator routes, never granted to the backend key |
