# Phase 14: Volunteer submission route - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 14-volunteer-submission-route
**Areas discussed:** Public hosting, Storage API link, Abuse responses, Payload shape

---

## Public hosting

| Question | Options | Selected |
|----------|---------|----------|
| Hostname | api.european-resolve.org / forms.european-resolve.org / same host as storage | api.european-resolve.org |
| TLS and client IP | reverse proxy / Cloudflare proxy / not decided | Cloudflare proxy |
| Deployment in scope | code only / include deploy | Code only |

## Storage API link

| Question | Options | Selected |
|----------|---------|----------|
| Auth | API key from env / researcher decides | API key from env |
| Collection | volunteers / volunteer-applications | volunteer-applications |
| Storage down | 503, nothing queued / queue on disk | 503, nothing queued |
| Success body | 201 {id} / 204 | 201 {id} |

## Abuse responses

| Question | Options | Selected |
|----------|---------|----------|
| Honeypot | fake 201 / 400 | Fake 201 |
| Rate limit | 5 per hour / 10 per hour / 3 per 10 min | 10 per hour |
| Error body | {error, fields?} / Fastify default | {error, fields?} |

## Payload shape

| Question | Options | Selected |
|----------|---------|----------|
| Position | required string / optional until Phase 15 | Required non-empty string |
| Help areas | enum list + free text / single free text | Enum list + free text |
| Limits | enum list with caps / different caps | Enum list, caps |
| Schema home | backend only / shared file | Backend only |

## Method

User passed `TDD` with the phase number. Recorded as D-01 (test-first).

## Claude's Discretion

Validation library, rate-limit implementation, route path, error code names.

## Deferred Ideas

ALTCHA, shared rate-limit store, deploy runbook.
