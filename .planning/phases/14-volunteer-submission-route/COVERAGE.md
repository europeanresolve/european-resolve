# API Coverage — drive API (mailbox-org-drive-rest-api)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.

Phase 14 calls the drive API from the backend only, with a key granted `volunteer-applications:create` and nothing else (least privilege, BACK-02). Operation list taken from the drive API README (collection operations table, mount routes, operator mirror routes).

| capability | decision | reason |
|---|---|---|
| collection create (`POST /v1/{name}`) | INTEGRATE | |
| collection list (`GET /v1/{name}`) | OPT-OUT | not needed: the backend never reads submissions back; staff read the mirrored sheet (D-07, data minimisation) |
| collection get (`GET /v1/{name}/{id}`) | OPT-OUT | not needed: same reason as list; the success reply only carries the id (D-08) |
| collection replace (`PUT /v1/{name}/{id}`) | OPT-OUT | explicitly out of scope: submissions are write-once, there is no edit flow in milestone v1.2 |
| collection patch (`PATCH /v1/{name}/{id}`) | OPT-OUT | explicitly out of scope: same reason as replace |
| collection delete (`DELETE /v1/{name}/{id}`) | OPT-OUT | not needed yet: erasure and retention belong to Phase 17 (todo `drive-api-erasure-for-retention`) |
| `Idempotency-Key` on create | OPT-OUT | explicitly out of scope: a duplicate row after a timeout is accepted (threat T-14-06, research Pitfall 5) |
| mount folder listing, workbook and sheet reads (`GET /v1/{mount}/...`) | OPT-OUT | not needed yet: Phase 15 reads `positions.xlsx` through the sheet route |
| mount document, download and image reads | OPT-OUT | not needed: the volunteer form has no documents or images |
| operator mirror status and rebuild (`GET /mirror/status`, `POST /mirror`) | OPT-OUT | explicitly out of scope: operator routes, never granted to the public-facing backend key |
