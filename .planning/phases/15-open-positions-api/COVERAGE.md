# API Coverage — drive API (mailbox-org-drive-rest-api)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.

Phase 15 adds one read to the backend's use of the drive API: the read-only sheet route for `positions.xlsx`, with the same key, which gains only `<mount>:read` (D-02, least privilege). Operation list taken from the drive API README (collection operations table, content mount routes, operator routes); Phase 14's matrix is re-decided here, not carried over.

| capability | decision | reason |
|---|---|---|
| mount sheet read (`GET /v1/{mount}/{path}.xlsx/{sheet}`) | INTEGRATE | |
| collection create (`POST /v1/{name}`) | INTEGRATE | |
| mount workbook read, all sheets (`GET /v1/{mount}/{path}.xlsx`) | OPT-OUT | not needed: positions live in one named sheet (D-01); a workbook read returns the same rows plus sheets the backend ignores |
| mount folder listing (`GET /v1/{mount}/{folder}/`) | OPT-OUT | not needed: the backend reads one configured file path (D-01) |
| conditional read (`If-None-Match`, `304`) | OPT-OUT | explicitly out of scope: no backend cache (D-13); the drive API keeps the ETag cache |
| raw download (`?download`) | OPT-OUT | not needed: the backend never parses xlsx itself; the drive API is the single parse site |
| mount document and image reads | OPT-OUT | not needed: positions have no documents or images |
| cache refresh (`POST /cache/refresh`) | OPT-OUT | explicitly out of scope: operator route (grant `cache:refresh`), never on the public-facing backend key; a sheet edit shows within the drive API TTL (D-13) |
| collection list (`GET /v1/{name}`) | OPT-OUT | not needed: the backend never reads submissions back (Phase 14 D-07, data minimisation) |
| collection get (`GET /v1/{name}/{id}`) | OPT-OUT | not needed: same reason as list |
| collection replace (`PUT /v1/{name}/{id}`) | OPT-OUT | explicitly out of scope: submissions are write-once in milestone v1.2 |
| collection patch (`PATCH /v1/{name}/{id}`) | OPT-OUT | explicitly out of scope: same reason as replace |
| collection delete (`DELETE /v1/{name}/{id}`) | OPT-OUT | not needed yet: erasure and retention belong to Phase 17 (todo `drive-api-erasure-for-retention`) |
| `Idempotency-Key` on create | OPT-OUT | explicitly out of scope: unchanged from Phase 14 (threat T-14-06) |
| operator mirror status and rebuild (`GET /mirror/status`, `POST /mirror`) | OPT-OUT | explicitly out of scope: operator routes, never granted to the backend key |
