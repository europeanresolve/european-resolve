# Phase 13: Backend service, Docker image and CI split - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 8
**Analogs found:** 8 / 8 (in-repo or drive API repo; all prototyped in RESEARCH.md)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `backend/src/app.ts` (new) | service factory | request-response | drive API `src/app.ts` (`buildApp`) | exact (external) |
| `backend/src/server.ts` (new) | entry point | request-response | drive API `src/server.ts`; env style from `backend/src/config.ts:4` | exact (external) |
| `backend/src/app.test.ts` (new) | test | request-response | `backend/src/process-dmarc-reports.test.ts:1-15` | role-match |
| `backend/package.json` (modify) | config | n/a | itself (scripts block uses `node --import tsx src/*.ts`) | exact |
| `backend/Dockerfile` (new) | config | n/a | drive API `Dockerfile` (HEALTHCHECK line 18) | role-match (single stage, not multi-stage) |
| `backend/.dockerignore` (new) | config | n/a | `backend/.gitignore` (`.env`, `output/`, `deployment-update-preview.html`) | role-match |
| `.github/workflows/backend.yml` (new) | CI config | batch | drive API `.github/workflows/ci.yml` job `image` (line 45+) + `.github/workflows/ci.yml` | exact (external) |
| `.github/workflows/ci.yml` (modify) | CI config | batch | itself, lines 3-5 | exact |
| `backend/docs/dmarc-reports.md` (optional modify) | doc | n/a | itself, line 27 | exact |

Drive API repo: `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api` (all cited files git-tracked). Reference only, never edit it.

## Pattern Assignments

### `backend/src/app.ts` (service factory)
Analog: drive API `src/app.ts`, which has a `buildApp()` factory and no `listen()`. Use the prototyped code from RESEARCH.md "Code Examples / src/app.ts" exactly: a named arrow export `buildApp`, `Fastify({ logger: opts.logger ?? false })`, and `GET /health` returning `{ status: "ok" }`. House style: double quotes, semicolons, named export.

### `backend/src/server.ts` (entry point)
Analog: drive API `src/server.ts`. Env parsing follows `backend/src/config.ts:4`:
```typescript
port: Number(process.env.SMTP_PORT) || 465,
```
So use `Number(process.env.PORT) || 3000` and `process.env.HOST ?? "0.0.0.0"` inline. Do not add these to the frozen `config`. Import with a `.js` suffix (`"./app.js"`), which NodeNext requires and the existing scripts already do. Copy the RESEARCH.md server.ts block: a `process.once` SIGTERM/SIGINT loop calling `app.close()`, then top-level `await app.listen({ port, host })`. Do not unit-test it.

### `backend/src/app.test.ts` (test)
Analog: `backend/src/process-dmarc-reports.test.ts:1-2`:
```typescript
import { describe, expect, it } from "vitest";
import { parseCliOptions } from "./process-dmarc-reports.js";
```
Use the same import style with `{ buildApp } from "./app.js"`. Use `app.inject`, then `await app.close()` in each test (RESEARCH.md test block). No vitest config change is needed because `include: ["src/**/*.test.ts"]` already picks it up.

### `backend/package.json` (modify)
Existing scripts pattern: `"process-dmarc-reports": "node --import tsx src/process-dmarc-reports.ts"`. Add:
- `"start": "node --import tsx src/server.ts"`
- `"typecheck": "tsc --noEmit"`

Move `tsx` from devDependencies to dependencies, add `fastify@^5.12.8`, and update the lockfile with `npm install`. Fastify is flagged [SUS] "too-new", so the plan needs a human-verify checkpoint before the install. Do not change the package name or the TS/@types versions.

### `backend/Dockerfile` (new)
Analog: drive API `Dockerfile`. Copy only line 18 (HEALTHCHECK) and the `node:26-slim` base. Do not copy its multi-stage tsc build. Use the RESEARCH.md Dockerfile verbatim. It includes `ENV NPM_CONFIG_UPDATE_NOTIFIER=false` and `RUN mkdir output && chown node:node output` before `USER node`, plus `CMD ["node","--import","tsx","src/server.ts"]` (node as PID 1, not npm).

### `backend/.dockerignore` (new)
Mirror `backend/.gitignore` entries: `node_modules`, `.env*`, `output`, `deployment-update-preview.html`. This is a GDPR requirement because local build contexts contain real recipient data.

### `.github/workflows/backend.yml` (new)
- **Test job:** copy the step shape from `.github/workflows/ci.yml` (checkout, setup-node with `cache: npm`, then `npm ci` and the npm run steps). Changes: action versions `@v7`, `node-version: 26`, `cache-dependency-path: backend/package-lock.json`, and `defaults.run.working-directory: backend`.
- **Image job:** copy drive API `.github/workflows/ci.yml` job `image` (line 45 onward). Changes: `needs: test`, `context: backend`, image `ghcr.io/${GITHUB_REPOSITORY,,}-backend`, and push/login only when `github.event_name == 'push' && github.ref == 'refs/heads/main'`. It needs job-level `permissions: { contents: read, packages: write }` because the repo default token is read-only.
- The full file is in RESEARCH.md lines 315-379.

### `.github/workflows/ci.yml` (modify)
Current lines 3-5:
```yaml
on:
  push:
    branches: [main]
```
Add `paths-ignore: ["backend/**", ".github/workflows/backend.yml"]` under `push`. Leave the jobs unchanged.

## Shared Patterns
- **Runtime:** everything runs through `node --import tsx src/<file>.ts` (package.json scripts). The image keeps that contract, with no tsc build.
- **Imports:** relative `.js` suffixes (NodeNext), `import type` for types, named exports.
- **Env:** inline `process.env.X ?? default` / `Number(...) || default` (config.ts).
- **Secrets:** never in the image. The `.env` is bind-mounted at `/app/.env` and used by the `:live` scripts. Do not use docker `--env-file` (it keeps quotes, Pitfall 4).

## No Analog Found
None. Out of scope: the Cloudflare Pages watch-path exclusion (OPS-01) is a manual dashboard step, so it gets a human checkpoint.

## Metadata
**Search scope:** `backend/`, `.github/workflows/`, drive API repo (`Dockerfile`, `src/app.ts`, `src/server.ts`, `.github/workflows/ci.yml`)
**Files scanned:** ~12
