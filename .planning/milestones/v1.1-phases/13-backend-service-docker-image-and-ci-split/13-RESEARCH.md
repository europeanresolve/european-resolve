# Phase 13: Backend service, Docker image and CI split - Research

**Researched:** 2026-11-29
**Domain:** Node/TypeScript service packaging (Fastify 5), Docker, GitHub Actions path-filtered workflows, ghcr.io
**Confidence:** HIGH (the whole recommended shape was prototyped end to end in a scratch copy of `backend/` this session: tests, typecheck, image build, container run, email scripts from the image)

## Summary

`backend/` today is `@european-resolve/email-ops`: two one-off CLI scripts (`send-deployment-update`, `process-dmarc-reports`) run by hand from a laptop via `node --import tsx src/*.ts`. No workflow runs them or tests them; `.github/workflows/ci.yml` is site-only and runs on every push to `main`. The site build already ignores `backend/` (root `tsconfig.json` exclude, eslint ignore, separate lockfile).

The smallest change that meets the goal: add `fastify` and two files (`src/app.ts` with `buildApp()` + `GET /health`, `src/server.ts` that listens on `0.0.0.0:$PORT` and closes on SIGTERM), move `tsx` from devDependencies to dependencies so the image runs TypeScript exactly the way the npm scripts already do, add a single-stage `backend/Dockerfile` + `backend/.dockerignore`, add `backend.yml` (copy of the drive API's `image` job, plus a test job), and add `paths-ignore` to `ci.yml`. No compile step, no script rewrites, no new config module.

I built exactly this in `scratchpad/backend`: 16/16 tests pass (14 existing + 2 new `app.inject` tests), `tsc --noEmit` clean, `docker build` OK on `node:26-slim`, `/health` answers from inside the container and through a host port mapping, `docker stop` exits 0 in under 1 s, and both email scripts run from the same image via `npm run …`. Three container gotchas surfaced and are documented below (read-only `/app` for the `node` user, docker `--env-file` keeping quotes, npm update-notifier noise).

**Primary recommendation:** Keep tsx as the runtime (no `tsc` build), single-stage `node:26-slim` image, `CMD ["node","--import","tsx","src/server.ts"]`; scripts run as `docker run … <image> npm run <script>:live` with `backend/.env` bind-mounted at `/app/.env`.

## Phase Requirements

No requirement IDs are assigned (ROADMAP "Requirements: TBD"), and `.planning/REQUIREMENTS.md` has no backend/forms/CI entries (grep for `backend|form|Docker|CI` returned nothing). Derived acceptance criteria for the planner (suggested IDs, not in REQUIREMENTS.md):

| ID (proposed) | Acceptance criterion | Research support |
|----|-------------|------------------|
| BE-01 | `backend/` contains a Fastify app; `GET /health` returns 200 `{"status":"ok"}`; tests use `app.inject` without opening a port | Pattern 1, Code Examples; prototyped |
| BE-02 | `npm start` (and the image's default CMD) listens on `0.0.0.0`, port `PORT` (default 3000), and exits cleanly on SIGTERM | Pattern 2, Pitfall 1 and 2; prototyped |
| BE-03 | `backend/Dockerfile` builds an image whose default command is the server and from which `npm run send-deployment-update …` and `npm run process-dmarc-reports …` still run | Pattern 3, Pitfalls 3 to 5; prototyped |
| CI-01 | New `.github/workflows/backend.yml`: triggered by `backend/**` (and itself), runs typecheck + tests, then buildx build; pushes to ghcr.io only on `main` after tests pass | Pattern 4; drive API job verified working in same org |
| CI-02 | `.github/workflows/ci.yml` does not run for pushes that only touch `backend/**` | Pattern 5; GitHub docs |
| OPS-01 (manual, out of repo) | Cloudflare Pages build watch paths exclude `backend/**` | `.planning/todos/pending/cloudflare-watch-paths-exclude-backend.md` |

## Project Constraints (from CLAUDE.md)

- Every push to `main` deploys the site (Cloudflare Pages). Backend-only merges will still trigger a Pages build until the dashboard watch-path change (OPS-01) is made. Work stays on the branch until ready.
- GDPR / data minimization: the image must not contain `.env` or recipient TSVs. `.dockerignore` is mandatory (Pitfall 6).
- TypeScript strict mode; double quotes; semicolons; named exports; arrow functions for callbacks. `import type` for types. (Applies to the new `app.ts` / `server.ts`.)
- No payment processing; not relevant to this phase.
- Localization rules (no em dash, informal Ukrainian) apply to user-facing copy only; this phase adds none. The health response is not user copy.
- GSD workflow enforcement: edits go through `/gsd-execute-phase`.
- Note: CLAUDE.md's stack table describes the site (TS ^6, Next). `backend/` is a separate package with its own versions (TS ^5.6, vitest ^4.1.5, `@types/node` ^22). Do not align them in this phase.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| HTTP service (`/health` now, form routes later) | API / Backend (self-hosted container) | — | Architecture note: self-hosted next to the drive API, not a Pages Function |
| Email/DMARC operator scripts | API / Backend (same image, one-shot `docker run`) | Operator laptop (unchanged `npm run …:live`) | Note: "the existing email/DMARC scripts keep running from the same image" |
| Image build + publish | CI (`backend.yml`) → ghcr.io | — | Copy of drive API `image` job |
| Site build/test | CI (`ci.yml`) + Cloudflare Pages | — | Must stop reacting to `backend/**` |

## Current State (verified this session)

**`backend/package.json`** [VERIFIED: backend/package.json:2-28]:
```
"name": "@european-resolve/email-ops",
"type": "module",
"test": "vitest run",
"send-deployment-update": "node --import tsx src/send-deployment-update.ts",
"send-deployment-update:live": "node --env-file=.env --import tsx src/send-deployment-update.ts",
"process-dmarc-reports": "node --import tsx src/process-dmarc-reports.ts",
"process-dmarc-reports:live": "node --env-file=.env --import tsx src/process-dmarc-reports.ts"
dependencies: "fast-xml-parser": "^5.11.1", "fflate": "^0.8.3", "imapflow": "^2.0.5", "mailparser": "^3.9.28", "nodemailer": "^9.0.3"
devDependencies: "@types/mailparser": "^3.4.6", "@types/node": "^22.0.0", "@types/nodemailer": "^8.0.1", "tsx": "^4.19.0", "typescript": "^5.6.0", "vitest": "^4.1.5"
```
There is no `typecheck`, `start` or `lint` script. `tsx` is a devDependency, so `npm ci --omit=dev` alone would break every script in the image.

**`backend/tsconfig.json`** [VERIFIED: backend/tsconfig.json:4-5,14-15]: `"module": "NodeNext"`, `"moduleResolution": "NodeNext"`, `"include": ["src"]`, `"exclude": ["node_modules", "dist", "src/**/*.test.ts"]`. Relative imports use `.js` suffixes (e.g. `from "./lib/recipients.js"`), so Node's native type stripping cannot run `src/*.ts` without rewriting every import. This is why tsx stays.

**`backend/vitest.config.ts`** [VERIFIED: backend/vitest.config.ts:5-6]: `environment: "node"`, `include: ["src/**/*.test.ts"]`. A new `src/app.test.ts` is picked up with no config change (prototyped: 16 tests pass).

**`.github/workflows/ci.yml`** [VERIFIED: .github/workflows/ci.yml:3-5,15]: `on: push: branches: [main]`, `node-version: 24`. Single job `quality` (lint, typecheck, test, build) at repo root. No backend job anywhere; only one workflow file exists.

**How the email scripts run today:** manually, from `backend/`, by an operator (`backend/docs/dmarc-reports.md:27` shows `npm run process-dmarc-reports:live -- --dry-run`). No workflow invokes them. [VERIFIED: grep + file listing]

**Script file side effects that matter in a container:**
- `send-deployment-update.ts` reads `process.env.DEPLOYMENT_RECIPIENTS_TSV ?? "/tmp/registrations.tsv"` and writes preview to `"deployment-update-preview.html"` in cwd unless `--out` is given [VERIFIED: backend/src/send-deployment-update.ts:17-18,30-33].
- `process-dmarc-reports.ts` writes summaries to `join(process.cwd(), "output")` [VERIFIED: backend/src/process-dmarc-reports.ts:26].
- Both guard their `main()` with `process.argv[1]?.endsWith("<name>.ts") || …endsWith("<name>.js")`, so running them via `node --import tsx src/<name>.ts` in the image works unchanged (prototyped).

**Root isolation already in place** [VERIFIED: tsconfig.json:41-44 `"exclude": ["node_modules", "backend"]`; eslint.config.mjs:5 `ignores: [".next/", "out/", "node_modules/", "backend/"]`].

**Baseline:** `npm ci && npx vitest run` in a copy of `backend/` on Node 26.0.0: 4 files, 14 tests pass; `npx tsc --noEmit` clean. [VERIFIED: run this session]

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `fastify` | ^5.12.8 (latest, published 2026-11-02) | HTTP server, `inject()` for tests | Named in the phase goal; same version the drive API pins (`"fastify": "5.12.8"` in its package.json) [VERIFIED: npm registry + drive API package.json] `fastify` [WARNING: flagged as suspicious (reason: "too-new", 27 days old release) — verify before using.] |
| `tsx` | ^4.19.0 (already in lockfile; latest 4.23.15) | Runtime TS loader in the image | Already how every npm script runs; just move it to `dependencies` [VERIFIED: npm registry, legitimacy OK] |
| `node:26-slim` | Node 26 | Image base | Same base as the drive API Dockerfile; local tests and the prototype image ran on Node 26 [VERIFIED: prototype] |

No other packages. Do not add `@fastify/cors`, `@fastify/rate-limit`, env-schema, pino-pretty, etc. in this phase: there is no browser-facing route yet. CORS/validation arrive with the volunteer form phase.

**Installation:**
```bash
cd backend
npm install fastify@^5.12.8
npm pkg set dependencies.tsx="^4.19.0" && npm pkg delete devDependencies.tsx && npm install
npm pkg set scripts.start="node --import tsx src/server.ts" scripts.typecheck="tsc --noEmit"
```
(Prototyped: lockfile updates cleanly, `npm ci --omit=dev` in the image then includes tsx.)

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| tsx at runtime | `tsc` build to `dist/` + multi-stage (drive API style) | Smaller runtime, no esbuild in image, but npm scripts point at `src/*.ts` via tsx, so either two script sets or the note's `docker run … npm run process-dmarc-reports` breaks. More diff for no gain at this size. |
| tsx | Node native type stripping | Requires rewriting all `.js` import suffixes to `.ts` + tsconfig changes. Not minimal. |
| `node:26-slim` | `node:24-slim` (matches site `ci.yml`) | Either works; 26 matches the drive API on the same host and was the version actually tested. |

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| fastify | npm | latest release 2026-11-02 (project: years) | 22.5M/wk | github.com/fastify/fastify | [SUS] ("too-new" release) | Flagged — planner must add checkpoint:human-verify before install. Low real risk: official repo, no postinstall, same version already used by the drive API. |
| tsx | npm | 2026-09-20 latest | 133.8M/wk | github.com/privatenumber/tsx | [OK] | Approved (already installed; moved dev → prod) |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** fastify (checkpoint before `npm install fastify`)
Postinstall scripts: none for either (`postinstall: null` from the legitimacy seam).

## Architecture Patterns

### System Architecture Diagram

```
git push (branch or main)
   |
   +-- changed files all under backend/** ? --yes--> ci.yml SKIPPED (paths-ignore)
   |                                     \--no---> ci.yml: lint/typecheck/test/next build (site)
   |
   +-- any change under backend/** or backend.yml ?
           |
           v
     backend.yml / job "test" (working-directory backend):
       npm ci -> npm run typecheck -> npm test
           | needs
           v
     backend.yml / job "image": buildx build context=backend
           |
           +-- ref == main && event == push ? --yes--> login ghcr.io, push tags main + sha-<short>
           \-- otherwise --> build only (Dockerfile validated, nothing pushed)

ghcr.io image (self-hosted host, next to drive API)
   default CMD: node --import tsx src/server.ts  --> Fastify on 0.0.0.0:$PORT  --> GET /health
   override:    npm run process-dmarc-reports:live -- ...   (one-shot, .env bind-mounted)
   override:    npm run send-deployment-update:live -- ...  (one-shot, .env + TSV mounted)
```

### Recommended Project Structure
```
backend/
├── Dockerfile          # new, single stage
├── .dockerignore       # new, keeps .env/output/node_modules out
├── package.json        # + fastify, tsx moved to deps, + start, + typecheck
└── src/
    ├── app.ts          # new: buildApp() -> FastifyInstance, routes
    ├── app.test.ts     # new: inject tests
    ├── server.ts       # new: listen + signal handling (not unit-tested)
    └── …existing scripts unchanged
.github/workflows/
├── ci.yml              # + paths-ignore
└── backend.yml         # new
```

### Pattern 1: `buildApp()` factory, separate from `listen()`
**What:** `app.ts` builds and returns the Fastify instance; `server.ts` is the only file that calls `listen()`. Tests call `app.inject()` (no socket).
**When:** Always; it is what the drive API does (`buildApp` in `src/app.ts`, `start()` in `src/server.ts`).
Keep `PORT` parsing inline in `server.ts` (`Number(process.env.PORT) || 3000`) in the same style as `src/config.ts`; do not add it to the frozen `config` object unless a test needs it.

### Pattern 2: Container-safe listen
`host: "0.0.0.0"` and a SIGTERM/SIGINT handler that awaits `app.close()`. Fastify does not install signal handlers itself; its docs only document `close()` [CITED: fastify.dev/docs/latest/Reference/Server].

### Pattern 3: One image, default CMD = server, scripts via command override
Default `CMD` runs `node` directly (not `npm start`), so node is PID 1 and receives SIGTERM. Scripts are one-shot: `docker run --rm … <image> npm run <script>`.

### Pattern 4: `backend.yml` = drive API `image` job + a test job
Copy from `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api/.github/workflows/ci.yml` (`image` job). That job ran green and pushed `ghcr.io/europeanresolve/mailbox-org-drive-rest-api` on 2026-11-23 in the same GitHub org with these exact action versions: `actions/checkout@v7`, `docker/setup-buildx-action@v4`, `docker/login-action@v4`, `docker/metadata-action@v6`, `docker/build-push-action@v7`; the test jobs used `actions/setup-node@v7` [VERIFIED: gh run view log of the successful run]. Changes from the original: `context: backend`, image name gets a `-backend` suffix, `defaults.run.working-directory: backend`, npm instead of pnpm, `cache-dependency-path: backend/package-lock.json`.

### Pattern 5: `ci.yml` path exclusion
`paths-ignore` under `on.push`, next to the existing `branches: [main]`. GitHub runs the workflow unless every changed path matches, and branch + path filters must both match [CITED: docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions]. You cannot combine `paths` and `paths-ignore` on one event [CITED: same].

### Anti-Patterns to Avoid
- **`CMD ["npm","start"]`:** npm becomes PID 1 and signal forwarding gets murkier; use `node` directly. (Scripts via `npm run` are fine: they are one-shot.)
- **Multi-stage `tsc` build "because the drive API does it":** breaks the `npm run <script>` contract in the image (Alternatives table).
- **Adding `pull_request` and `push` triggers both:** same-repo PR branches then run twice. `push` on any branch with `paths` is enough (the repo has no branch protection or required checks: `gh api …/branches/main/protection` → "Branch not protected").
- **Building `config.ts`-style env schema, CORS, rate limit now:** no public route yet.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTTP routing/testing | `node:http` + custom test harness | Fastify `inject()` | No socket, no port races in tests |
| Image tags/labels | shell `git rev-parse` tag logic | `docker/metadata-action@v6` (`type=ref,event=branch`, `type=sha`) | Also sets OCI labels incl. source repo |
| Registry auth | PAT secrets | `GITHUB_TOKEN` + job `permissions: packages: write` | Repo default token is read-only (verified below) |
| TS at runtime | custom loader / import rewriting | tsx (already used) | Zero script changes |

## Common Pitfalls

### Pitfall 1: Fastify listens on localhost by default
**What goes wrong:** Container starts, health check inside works, port mapping from the host or other containers gets nothing.
**Why:** default `host: 'localhost'`; docs: "When deploying to a Docker, and potentially other, containers, it is advisable to listen on `0.0.0.0`" [CITED: fastify.dev/docs/latest/Reference/Server].
**Avoid:** `app.listen({ port, host: process.env.HOST ?? "0.0.0.0" })`. Verified from host via `-p 13999:3000` in the prototype.

### Pitfall 2: Node as PID 1 and SIGTERM
**What goes wrong:** `docker stop` waits the full 10 s timeout and SIGKILLs (exit 137). [ASSUMED: well-known PID-1 behaviour, not reproduced this session]
**Avoid:** explicit `process.once("SIGTERM"|"SIGINT", …app.close()…)`. With the handler, the prototype stopped in under 1 s with exit code 0 [VERIFIED: probe].

### Pitfall 3: `/app` is not writable by the `node` user
**What goes wrong:** `npm run send-deployment-update -- --preview` (default `--out deployment-update-preview.html`) fails with `Error: EACCES: permission denied, open 'deployment-update-preview.html'` [VERIFIED: probe output]. `process-dmarc-reports` writes `/app/output` (cwd) and hits the same problem.
**Avoid:** in the Dockerfile, before `USER node`: `RUN mkdir output && chown node:node output`. Document `--out /out/preview.html` with `-v "$PWD/out:/out"` for the preview, and `-v "$PWD/output:/app/output"` for DMARC summaries. (Bind-mount ownership on a Linux host follows the host dir; node is uid 1000 in the official image [ASSUMED].)

### Pitfall 4: `docker --env-file` keeps quotes; `node --env-file` strips them
**What goes wrong:** `.env.example` has `SMTP_FROM="Run for Ukraine 2026 <noreply@european-resolve.org>"`. Probe: docker `--env-file` gives `"\"Run for Ukraine 2026 <noreply@european-resolve.org>\""`; `node --env-file` gives `"Run for Ukraine 2026 <noreply@european-resolve.org>"` [VERIFIED: probe output]. The From header would carry literal quotes.
**Avoid:** don't use docker `--env-file` with this file. Bind-mount it and use the existing `:live` scripts: `docker run --rm -v "$PWD/backend/.env:/app/.env:ro" <image> npm run process-dmarc-reports:live -- --dry-run`. Prototyped: env loaded, script proceeded to connect.

### Pitfall 5: npm update-notifier noise in script output
`npm run` inside the image printed `npm notice New major version of npm available! 11.20.0 -> 12.2.3` [VERIFIED: probe]. Add `ENV NPM_CONFIG_UPDATE_NOTIFIER=false` in the Dockerfile.

### Pitfall 6: Secrets baked into the image
`docker build backend` on a laptop sends `backend/.env`, `output/` and any preview HTML in the context; `.gitignore` does not apply to Docker. `backend/.gitignore` lists `deployment-update-preview.html`, `output/`, `.env`. **Avoid:** `backend/.dockerignore` with `node_modules`, `.env*`, `output`, `deployment-update-preview.html`. (CI checkouts have no `.env`, so this only bites local builds, but that is exactly where real recipient data lives.)

### Pitfall 7: setup-node npm cache looks at the root lockfile
**What goes wrong:** `cache: npm` hashes the root `package-lock.json` by default, so the backend cache key is wrong / misses. [ASSUMED from setup-node behaviour]
**Avoid:** `cache-dependency-path: backend/package-lock.json`.

### Pitfall 8: GITHUB_TOKEN is read-only in this repo
`gh api repos/europeanresolve/european-resolve/actions/permissions/workflow` → `"default_workflow_permissions":"read"` [VERIFIED]. The image job needs `permissions: { contents: read, packages: write }` (as in the drive API job).

### Pitfall 9: Backend-only merges still rebuild the site
`paths-ignore` stops GitHub CI only. Cloudflare Pages builds on every push to `main` until the dashboard watch-path exclusion is set (manual, OPS-01). Harmless (same site output), but worth a human step in the plan.

### Pitfall 10: Image name and architecture
`ghcr.io/${GITHUB_REPOSITORY,,}` here would be `ghcr.io/europeanresolve/european-resolve` (repo `europeanresolve/european-resolve`, verified via `git remote -v`), which hides that it is the backend. Use `ghcr.io/${GITHUB_REPOSITORY,,}-backend`. Builds are amd64 only (runner arch), like the drive API; fine if the host is amd64 [ASSUMED].

## Code Examples

All below were run in the prototype (scratchpad copy of `backend/`).

### src/app.ts
```typescript
import Fastify from "fastify";

export const buildApp = (opts: { logger?: boolean } = {}) => {
  const app = Fastify({ logger: opts.logger ?? false });
  app.get("/health", async () => ({ status: "ok" }));
  return app;
};
```

### src/server.ts
```typescript
import { buildApp } from "./app.js";

const app = buildApp({ logger: true });
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST ?? "0.0.0.0";

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    app.close().then(() => process.exit(0), () => process.exit(1));
  });
}

await app.listen({ port, host });
```
Top-level await type-checks with the existing `"module": "NodeNext"` + `"type": "module"` (prototype `tsc --noEmit` clean).

### src/app.test.ts (RED first: fails on missing `./app.js`)
```typescript
import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

describe("buildApp", () => {
  it("GET /health returns 200 ok", async () => {
    const app = buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
    await app.close();
  });

  it("unknown route is 404", async () => {
    const app = buildApp();
    const res = await app.inject({ url: "/nope" });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});
```

### backend/Dockerfile
```dockerfile
FROM node:26-slim
ENV NODE_ENV=production NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY tsconfig.json ./
COPY src ./src
RUN mkdir output && chown node:node output
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD ["node","-e","fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","--import","tsx","src/server.ts"]
```
(The prototype lacked the `output` line and the notifier env; both gaps are Pitfalls 3 and 5. The HEALTHCHECK line is copied from the drive API Dockerfile. Prototype image size: 430 MB on arm64.) Copying `tsconfig.json` is harmless and keeps tsx's resolution identical to local runs.

### backend/.dockerignore
```
node_modules
.env*
output
deployment-update-preview.html
```

### .github/workflows/backend.yml
```yaml
name: Backend

on:
  push:
    paths:
      - "backend/**"
      - ".github/workflows/backend.yml"

concurrency:
  group: backend-${{ github.ref }}
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
          cache-dependency-path: backend/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test

  image:
    needs: test
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - name: Derive lowercase image name from the repository
        run: echo "IMAGE=ghcr.io/${GITHUB_REPOSITORY,,}-backend" >> "$GITHUB_ENV"
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - id: meta
        uses: docker/metadata-action@v6
        with:
          images: ${{ env.IMAGE }}
          tags: |
            type=ref,event=branch
            type=sha
      - uses: docker/build-push-action@v7
        with:
          context: backend
          push: ${{ github.event_name == 'push' && github.ref == 'refs/heads/main' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
```
The `image` job runs on branches too (build only, no push), so the Dockerfile is validated on this branch before merge.

### .github/workflows/ci.yml change
```yaml
on:
  push:
    branches: [main]
    paths-ignore:
      - "backend/**"
      - ".github/workflows/backend.yml"
```

### Running scripts from the image (doc snippet for backend/docs)
```bash
IMG=ghcr.io/europeanresolve/european-resolve-backend:main
docker run --rm -v "$PWD/backend/.env:/app/.env:ro" -v "$PWD/output:/app/output" \
  "$IMG" npm run process-dmarc-reports:live -- --dry-run
docker run --rm -v /tmp/registrations.tsv:/tmp/registrations.tsv:ro -v "$PWD/out:/out" \
  "$IMG" npm run send-deployment-update -- --preview --out /out/preview.html
```
Both prototyped (DMARC: env loaded, reached IMAP connect; preview: `Preview written to /out/p.html`).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `backend/` = laptop-only CLI package, untested in CI | Same package + Fastify server, tested and imaged in `backend.yml` | This phase | Email scripts gain a CI test gate for the first time |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Node as PID 1 without a handler ignores SIGTERM (10 s stop, exit 137) | Pitfall 2 | Low: the handler is cheap either way |
| A2 | setup-node `cache: npm` uses the root lockfile unless `cache-dependency-path` is set | Pitfall 7 | Low: cache miss / wrong key only |
| A3 | Deployment host is amd64 | Pitfall 10 | Image will not run on an arm64 host; add `platforms:` + QEMU then |
| A4 | Image name `ghcr.io/europeanresolve/european-resolve-backend` is acceptable | Pitfall 10, backend.yml | Naming only; changing later breaks pull references |
| A5 | `node` user is uid 1000 in `node:26-slim` (bind-mount write perms on Linux) | Pitfall 3 | Operator may need `--user "$(id -u):$(id -g)"` |
| A6 | A new ghcr package in the org is created private by default and needs `docker login` on the host or a visibility change | Open Questions | Host pull fails until resolved; does not block this phase |

## Open Questions (RESOLVED)

1. **ghcr package visibility / host pull auth.** First push creates `european-resolve-backend` in the `europeanresolve` org. The drive API push worked in the same org, so creation is allowed; visibility is unknown. Recommendation: verify after the first `main` push (`gh` needs `read:packages` scope; current token lacks it). Not a phase blocker.
   RESOLVED: 13-03 Task 2 probes visibility anonymously after the first main push, records `visibility=public|private` in 13-03-SUMMARY.md, and hands the public/private and host pull-auth choice to a UAT human-check.
2. **Deploying/running the container on the host (compose, network with the drive API).** Out of scope for this phase per the goal (ends at "image on ghcr.io"). The drive API repo has no compose file for production to copy (`deploy/` holds only Kong files).
   RESOLVED: out of scope for Phase 13. The plans end at the image published on ghcr.io (13-03); host deployment belongs to a later phase.
3. **Node 24 vs 26.** Recommend 26 (tested; matches drive API). Planner may pick 24 to match the site's `ci.yml`; then also use `node:24-slim`. Either way, `setup-node` and the base image must match.
   RESOLVED: Node 26. The base image is `node:26-slim` (13-01 Task 2) and `backend.yml` uses `setup-node` `node-version: 26` (13-02 Task 1); the site's `ci.yml` stays on Node 24.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | backend tests | ✓ | v26.0.0 | — |
| npm | install | ✓ | 11.12.1 | — |
| Docker daemon | local image build/smoke | ✓ | 29.9.3 (linux/aarch64) | rely on CI build |
| buildx | local multi-arch (not needed) | ✓ | v0.38.1 | — |
| gh CLI | verify workflow runs after push | ✓ | (authenticated; no `read:packages` scope) | GitHub web UI |
| actionlint | workflow lint | ✗ | — | push branch and read `gh run list --workflow backend.yml` |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.5 (resolved 4.1.11), `environment: "node"` |
| Config file | `backend/vitest.config.ts` (no change needed) |
| Quick run command | `cd backend && npx vitest run src/app.test.ts` |
| Full suite command | `cd backend && npm run typecheck && npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BE-01 | `/health` 200 `{status:"ok"}`; unknown route 404 | unit (`app.inject`) | `cd backend && npx vitest run src/app.test.ts` | ❌ Wave 0 (`src/app.test.ts`) |
| BE-01 | existing 14 script tests still pass | unit | `cd backend && npm test` | ✅ |
| BE-02 | server binds 0.0.0.0:$PORT, clean SIGTERM | smoke (docker) | `docker build -t er-backend backend && docker run -d --name erb -p 13999:3000 er-backend && sleep 3 && node -e "fetch('http://127.0.0.1:13999/health').then(r=>process.exit(r.ok?0:1))" && docker stop erb && test "$(docker inspect -f '{{.State.ExitCode}}' erb)" = 0; docker rm -f erb` | n/a (command) |
| BE-03 | scripts run from image | smoke (docker) | `docker run --rm -v "$PWD/backend/src/fixtures:/data:ro" -e DEPLOYMENT_RECIPIENTS_TSV=/data/recipients.tsv -v "$PWD/tmp-out:/out" er-backend npm run send-deployment-update -- --preview --out /out/p.html` → prints `Preview written to /out/p.html` | n/a |
| BE-03 | image has no secrets | smoke | `docker run --rm er-backend sh -c 'ls -a /app'` shows no `.env` | n/a |
| CI-01 | backend.yml runs test → image on branch push, push only on main | manual-ish | after pushing the branch: `gh run list --workflow backend.yml -L 1` = success, image job "build only"; after merge: tags `main`, `sha-…` on ghcr | n/a |
| CI-02 | ci.yml skipped for backend-only pushes | manual | after a backend-only push to main: `gh run list --workflow ci.yml` shows no new run | n/a |
| OPS-01 | Cloudflare watch paths | manual (dashboard) | human checkpoint | n/a |

TDD notes for the planner: only BE-01 has cheap testable I/O (RED: write `app.test.ts`, run, fails on missing module; GREEN: `app.ts`). `server.ts`, Dockerfile and workflows are not unit-testable; verify them with the docker smoke commands and a branch push. Do not invent unit tests for `PORT` parsing (one line).

### Sampling Rate
- **Per task commit:** `cd backend && npm test`
- **Per wave merge:** `cd backend && npm run typecheck && npm test` + docker smoke (BE-02, BE-03)
- **Phase gate:** branch push shows `backend.yml` green (test + build-only image) before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `backend/src/app.test.ts` covers BE-01
- [ ] `typecheck` script in `backend/package.json` (needed by backend.yml)
- Framework install: none (vitest present)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | no authenticated routes yet |
| V3 Session Management | no | — |
| V4 Access Control | no | `/health` is public by design and returns no data |
| V5 Input Validation | not yet | Fastify JSON-schema route validation arrives with the form phase |
| V6 Cryptography | no | — |
| V14 Configuration | yes | non-root `USER node`, `.dockerignore` excludes `.env*`, secrets only via mounted `.env` at run time, `GITHUB_TOKEN` least privilege (`packages: write` on image job only) |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| `.env` / recipient TSV copied into a pushed image | Information disclosure | `.dockerignore`; smoke check `ls -a /app` |
| Image pushed from an untested or non-main ref | Tampering | `needs: test`; push and login gated on `push` + `refs/heads/main` |
| Over-privileged workflow token | Elevation | workflow-level `permissions: contents: read`; `packages: write` only on the image job |
| Health endpoint leaking internals | Information disclosure | return only `{"status":"ok"}` |

## Sources

### Primary (HIGH confidence)
- Codebase reads this session: `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/src/send-deployment-update.ts:17-34`, `backend/src/process-dmarc-reports.ts:26`, `.github/workflows/ci.yml`, root `tsconfig.json`, `eslint.config.mjs`, `.planning/notes/forms-backend-architecture.md`, seed SEED-261129-aox
- Drive API repo `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api`: `.github/workflows/ci.yml`, `Dockerfile`, `.dockerignore`, `package.json`, `src/server.ts`; successful run of its `image` job on 2026-11-23 (gh run log)
- Prototype in `/private/tmp/claude-502/-Users-serhiy-orca-workspaces-european-resolve-volunteer-form/6ed244d9-fc37-4dc4-8e94-25f204b6dca2/scratchpad/backend` (tests, tsc, docker build/run/stop, script runs, env-file quote probe, EACCES probe)
- npm registry: fastify 5.12.8, tsx 4.23.15; gsd package-legitimacy seam
- `gh api`: repo visibility public/org, main not protected, default workflow token `read`

### Secondary (MEDIUM confidence)
- https://fastify.dev/docs/latest/Reference/Server/ (default host, 0.0.0.0 advice for Docker, `close()`)
- https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions (paths / paths-ignore semantics)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, prototyped with the exact versions
- Architecture: HIGH, mirrors a pipeline already green in the same org; container behaviour probed
- Pitfalls: HIGH for 1, 3, 4, 5, 6, 8 (reproduced or verified); MEDIUM/ASSUMED for 2, 7, 10

**Research date:** 2026-11-29
**Valid until:** 2026-12-29
