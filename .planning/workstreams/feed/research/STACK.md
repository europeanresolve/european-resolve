# Stack Research

**Domain:** Activity feed on a Next.js 16 static export (Markdown bodies from Drive .docx, scheduled Cloudflare Pages rebuilds)
**Researched:** 2026-12-06
**Confidence:** HIGH for the rendering and sanitising choice (checked against the repo, the npm registry and bundle sizes measured locally). MEDIUM for the rebuild trigger (official Cloudflare and GitHub docs, but the seam rates WebFetch as LOW and nothing has been run end to end yet).

## Bottom line

**Add one dependency: `remark-gfm@^4.0.1`.** Everything else v1.3 needs is already in the repo.

- `react-markdown@10.1.0` is **already a production dependency**. `src/components/ui/VolunteerClient.tsx` uses it with an element allowlist (`allowedElements` + `unwrapDisallowed`) and a scheme-allowlist `urlTransform`. That same pipeline covers both the build render and the client render, with no separate sanitiser.
- It builds React elements, not an HTML string. Raw HTML in the Markdown is dropped unless `rehype-raw` is added, and `dangerouslySetInnerHTML` is never used. So there is no HTML string for DOMPurify, sanitize-html or rehype-sanitize to clean. The allowlist plus `urlTransform` *is* the sanitiser, and it runs the same way on the server and in the browser.
- Rebuilds need no package: a GitHub Actions workflow with `schedule` and `workflow_dispatch` that POSTs to a Cloudflare Pages deploy hook.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `react-markdown` (already installed) | 10.1.0 (latest on npm, checked 2026-12-06) | Markdown to React for activity bodies, both at build (server component) and in the client router for slugs posted after the last build | Already shipped and tested (VolunteerClient tests run under Vitest + jsdom, so ESM is fine). It works in a React Server Component: the synchronous `<Markdown>` has no hooks, so a component that is **not** marked `'use client'` renders to static HTML and adds **0 bytes** of client JS on pre-baked `/work/<slug>` pages. Import the same component into the client 404 router and it gets bundled only there. One renderer means output is identical whether a page was built ahead or rendered on the fly. |
| `remark-gfm` (**new**) | 4.0.1 (latest on npm) | GFM tables, strikethrough and task lists | The drive API emits GFM on purpose: `mailbox-org-drive-rest-api/src/content/docx-read.ts` has a custom `gfmTables` rule plus `turndown-plugin-gfm` `strikethrough` and `taskListItems`. Plain CommonMark (react-markdown's default) shows a Word table as raw pipe text and `~text~` as literal tildes. remark-gfm supports single-tilde strikethrough by default, which matches what turndown emits. Pass it as `remarkPlugins={[remarkGfm]}`. |
| GitHub Actions `schedule` + `workflow_dispatch` | n/a | Nightly rebuild, plus a manual "publish now" button | No new runtime: one workflow file and one secret. The Pages deploy hook is an unauthenticated POST URL ("the URL itself is the credential"), so a single `curl -fsS -X POST "$HOOK"` is enough. `workflow_dispatch` is the publish trigger, run from the GitHub Actions UI or the mobile app. |

### Supporting Libraries (already installed, reuse them)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `sharp` | ^0.35.3 (package.json) | Bake each activity's OG/thumbnail image into `public/work/` at build | Copy `processEventThumbnails` in `src/lib/events-server.ts`. Link previews then don't depend on the backend being up, and `og:image` gets a stable absolute URL. |
| `server-only` | ^0.0.1 | Guard `src/lib/work-server.ts` (build-time fetch) | Same split as `events.ts` / `events-server.ts`. |
| Built-in `fetch` + `AbortController` | Node 24 (CI) | Build-time and client fetches of `GET /activities` and `GET /campaigns` | Existing `fetchWithTimeout` pattern. **But see the build-failure rule below:** the build must not degrade to `[]` the way events do. |

### Backend (no new dependencies)

| Item | Why |
|------|-----|
| `GET /activities`, `GET /campaigns`: copy `backend/src/positions.ts` | Map only known columns. The drive API exposes hidden sheets and columns. |
| Pass the body through as the Markdown string; **do not** convert to HTML in the backend | Keeps one renderer (frontend), and the backend stays a column mapper. |
| **Image proxy route** (e.g. `GET /activities/:slug/images/:file`) *or* rewrite image URLs | The drive API emits `![alt](/v1/{mount}/file.docx/images/n.ext)`, a path on the **internal** API that browsers cannot reach. Either the backend proxies those bytes, or the frontend `urlTransform` (it receives `(url, key, node)`, so it can target `key === "src"`) rewrites `/v1/...` to the proxy URL. Without one of these, every embedded image breaks. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Vitest + jsdom (existing) | Unit-test the shared `<ActivityBody>` allowlist | Test that `javascript:` links come out empty, raw `<script>` is dropped, tables render, and `/v1/` image URLs are rewritten. VolunteerClient tests already show the pattern. |

## Installation

```bash
# The only new dependency (frontend)
npm install remark-gfm@^4.0.1

# Backend: nothing
```

## Integration Shape

```
src/components/ui/ActivityBody.tsx   // NO 'use client'. <Markdown remarkPlugins={[remarkGfm]} allowedElements urlTransform components>
  used by  src/app/work/[slug]/page.tsx            (server: static HTML, 0 client JS)
  used by  src/components/ui/WorkRouter.tsx        ('use client': fresh slugs via out/work/404.html)
```

- Move `MARKDOWN_ELEMENTS` / `urlTransform` out of `VolunteerClient.tsx` into a shared module so there is one allowlist policy. The activity list is longer: `h2`–`h4`, `p`, `ul`, `ol`, `li`, `strong`, `em`, `del`, `a`, `blockquote`, `img`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `input` (GFM task-list checkboxes). Remap `h1` to `h2` through `components`, because a Word "Heading 1" becomes `#` and the page already has its own `<h1>`.
- Keep `urlTransform` as a scheme allowlist (`https?:`, `mailto:`, `tel:`) plus the `/v1/` rewrite. The drive API already filters link schemes (`isAllowedHref`), so this is defence in depth at the site's own trust boundary.
- Feed cards render **plain-text** sheet fields (title, impact line, summary), not the body. `/work` therefore ships no Markdown code in its client bundle.
- `out/work/404.html` comes from a route such as `src/app/work/404/page.tsx`. With `trailingSlash` unset (the current config), Next emits `work/404.html`. Cloudflare Pages serves the nearest `404.html` up the directory tree with status 404 (official docs). The todo `work-404-router-spike` still has to confirm this end to end.

### Client bundle impact (measured: esbuild --minify, gzip -9, React external)

| Bundle | gzip | Where it ships |
|--------|------|----------------|
| `react-markdown` alone | 36.8 KB | Already in the `/volunteer` client chunk. For v1.3, **only** the `/work/404` router page |
| `react-markdown` + `remark-gfm` | 50.6 KB | Same, only the fresh-slug router (+13.8 KB) |
| Pre-baked `/work/<slug>`, `/work`, `/campaigns/<slug>` | **0 KB** added | Rendered in server components |
| For comparison: `marked` | 16.7 KB | Would also need `dompurify` (+12.7 KB) and `dangerouslySetInnerHTML` |

Only one rarely visited page (an activity shared before the nightly rebuild) pays the ~50 KB. That is fine. If it ever matters, the router can `next/dynamic` import `ActivityBody` after the fetch resolves.

### Rebuild workflow (the whole thing)

```yaml
# .github/workflows/rebuild.yml
name: Rebuild site
on:
  schedule:
    - cron: "17 3 * * *"   # off the hour: GitHub delays/drops top-of-hour runs under load
  workflow_dispatch:        # "publish now" button
jobs:
  deploy-hook:
    runs-on: ubuntu-latest
    steps:
      - run: curl -fsS -X POST "$HOOK"
        env:
          HOOK: ${{ secrets.CF_PAGES_DEPLOY_HOOK }}
```

- Create the hook in Cloudflare: Workers & Pages, project, Settings > Build > Add deploy hook, branch `main`. Store it as the `CF_PAGES_DEPLOY_HOOK` repo secret.
- Budget: the Pages Free plan allows 500 builds/month, 1 at a time, with a 20-minute timeout. Nightly is about 30 builds/month on top of pushes.
- The hook builds whatever is on `main`. That is already true for every push.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| react-markdown (existing) | `unified` + `remark-parse` + `remark-rehype` + `rehype-stringify` (+ `rehype-sanitize` on the client) | Only if you need an HTML **string** (RSS/email body). That is 4–5 new packages for something react-markdown already wraps. |
| react-markdown (existing) | `marked` 18.4.0 or `markdown-it` 15.0.3 | Faster string output for very large documents. Both output HTML strings, so the client path needs `dompurify` 3.5.1 plus `dangerouslySetInnerHTML`: two dependencies and a second safety model, against zero today. |
| GitHub Actions cron | Cloudflare Worker with a Cron Trigger POSTing the hook (Free plan: 5 cron triggers per account) | **Switch if GitHub disables the schedule.** The repo `europeanresolve/european-resolve` is **public**, and GitHub automatically disables scheduled workflows after **60 days without repository activity**. Once content moves to Drive, the repo can go quiet. A Worker has no such rule but adds a deploy artifact (wrangler or a dashboard-only script) that lives outside the repo. Start with Actions. GitHub emails before disabling, and the failure is soft: client fetch still shows new items, only link previews go stale. |
| `workflow_dispatch` as the publish button | Backend endpoint that POSTs the hook (editor-facing button) | When non-GitHub editors need to publish. That needs auth on a new endpoint, so defer until someone asks. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `dompurify` / `isomorphic-dompurify` | Nothing to sanitise: react-markdown never produces an HTML string. `isomorphic-dompurify` also pulls `jsdom` into the build. | react-markdown `allowedElements` + `urlTransform` |
| `rehype-sanitize` | Redundant with `allowedElements` for this input. It only matters once `rehype-raw` is enabled. | Same allowlist |
| `rehype-raw` | Turns raw HTML in Markdown back into real elements. That reopens the XSS surface the current setup removes. The drive API escapes `<` anyway. | Leave raw HTML dropped (the default) |
| `sanitize-html` | Server-oriented (htmlparser2 + postcss), heavy in a client bundle, and solves a problem we don't have | n/a |
| `marked`, `markdown-it`, `micromark` directly, `@next/mdx`, `next-mdx-remote` | A second Markdown engine next to one already shipped. MDX also *executes* content as JSX, which is wrong for editor-authored Drive documents. | react-markdown |
| `remove-markdown` / `strip-markdown` for OG descriptions and card excerpts | Excerpts should be authored sheet fields (summary / impact), not derived from the body | A `summary` column in the activities sheet |
| Markdown/HTML conversion in the backend | Two renderers would drift. The backend's job is mapping known columns. | Pass `markdown` through |
| `wrangler` as a devDependency | Only needed if you go the Worker-cron route | GitHub Actions + deploy hook |
| Any RSS/feed library | Not in v1.3 scope | Defer |

## Stack Patterns by Variant

**If the first content audit shows no tables or strikethrough in activity docs:**
- Skip `remark-gfm` (zero new dependencies). Adding it later is one import and one prop.
- But the drive API was built to emit GFM, so expect tables in results write-ups ("stations per unit").

**If a build-time fetch fails (backend or drive API down):**
- **Fail the build. Do not return `[]`.** This deliberately differs from the events "graceful degradation" convention. A nightly build that degrades to an empty list would deploy a `/work` with no pre-baked `/work/<slug>` pages, and every shared link would hit the 404 router, which also can't reach the backend. A failed Pages build keeps the previous deployment live.
- Next enforces part of this anyway: with `output: "export"`, a `generateStaticParams` that returns `[]` is a **build error** (Next docs `empty-generate-static-params`). That also means the first deploy needs at least one activity and one campaign row, or the campaigns route must not exist yet.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `react-markdown@10.1.0` | `react@19.2`, RSC | Synchronous `Markdown` works in server components. `MarkdownAsync` is only needed for async plugins (none here). |
| `remark-gfm@4.0.1` | `react-markdown@10` (unified 11 / micromark 4) | Same ecosystem generation. Don't mix remark-gfm 3.x (it was for react-markdown 8). |
| Next 16 `output: "export"` | `generateStaticParams` | Must return at least one param per dynamic route, or the build fails. |
| Cloudflare Pages Free | Deploy hooks | 500 builds/month, 1 concurrent, 20 min timeout |

## Sources

- Repo inspection (HIGH): `package.json` (react-markdown 10.1.0 installed), `src/components/ui/VolunteerClient.tsx` (allowlist + urlTransform), `src/lib/events-server.ts`, `next.config.ts` (no `trailingSlash`), `.github/workflows/ci.yml`, `gh repo view` (repo is PUBLIC)
- Sibling repo (HIGH): `mailbox-org-drive-rest-api/src/content/docx-read.ts`: turndown 7.2.5 + turndown-plugin-gfm (strikethrough, taskListItems), custom GFM table rule, `<` escaped, link-scheme allowlist, images emitted as `/v1/...` paths
- npm registry `npm view` on 2026-12-06 (HIGH): react-markdown 10.1.0, remark-gfm 4.0.1, rehype-sanitize 6.0.0, rehype-raw 7.0.0, dompurify 3.5.1, isomorphic-dompurify 4.10.0, sanitize-html 2.18.2, marked 18.4.0, markdown-it 15.0.3, unified 11.0.5
- Local esbuild bundle measurement (HIGH): sizes in the table above
- [Cloudflare Pages deploy hooks](https://developers.cloudflare.com/pages/configuration/deploy-hooks/): POST, no auth, Cron Trigger suggested for schedules (official doc, seam tier LOW)
- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/): 500 builds/month, 1 concurrent, 20 min (official doc, seam tier LOW)
- [Cloudflare Pages serving / 404 handling](https://developers.cloudflare.com/pages/configuration/serving-pages/): nearest `404.html` up the tree, status 404 (official doc, seam tier LOW)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/): 5 cron triggers on Free (official doc, seam tier LOW)
- [GitHub Actions schedule event](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows): default branch only, delays at the top of the hour, 60-day auto-disable on public repos (official doc, seam tier LOW)
- [Next.js empty-generate-static-params](https://nextjs.org/docs/messages/empty-generate-static-params) and [vercel/next.js#71862](https://github.com/vercel/next.js/issues/71862): an empty array fails a static export build (official doc + issue, seam tier LOW)

---
*Stack research for: european-resolve.org v1.3 "Our work" feed*
*Researched: 2026-12-06*
