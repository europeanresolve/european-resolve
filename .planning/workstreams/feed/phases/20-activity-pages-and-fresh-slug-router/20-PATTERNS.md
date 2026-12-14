# Phase 20: Activity pages and fresh-slug router - Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 26 new/modified
**Analogs found:** 24 / 26

All analog paths below are git-tracked (verified for `src/lib/work.ts`, `scripts/work-build-smoke.mjs`, `public/_headers`, `public/icons/*`).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `src/lib/work.ts` (MOD: `ActivityDetail`, `fetchActivity`, `slugFromPathname`, `isRoutableSlug`) | service | request-response | same file `fetchList`/`fetchWithTimeout` (l.19-49) | exact |
| `src/lib/work-build.ts` (MOD: `loadActivityOrThrow`) | service | request-response (build) | same file `loadCampaignsOrThrow` (l.29-42) | exact |
| `src/lib/work-rss.ts` | utility | transform | `src/lib/qr.ts` (pure builder) | role-match |
| `src/lib/markdown.ts` | utility | transform | `VolunteerClient.tsx` l.13-25 | exact |
| `src/lib/seo.ts` | utility/config | transform | `BASE_URL` const in `work/page.tsx` l.8 | partial |
| `src/app/work/[slug]/page.tsx` | route/page | SSG | `src/app/about/team/[slug]/page.tsx` | exact |
| `src/app/work/404/page.tsx` | route/page | request-response | `src/app/work/page.tsx` (metadata) | role-match |
| `src/app/work/feed.xml/route.ts` | route handler | batch (static) | `src/app/sitemap.ts` (`force-static`) | role-match |
| `src/app/sitemap.ts` (MOD, async) | route | batch | itself + `work/page.tsx` loader use | exact |
| `src/app/layout.tsx` (MOD: metadataBase, openGraph) | config | n/a | itself l.20-25 | exact |
| `src/app/work/page.tsx` (MOD: images, RSS alternate) | route | SSG | itself l.10-28 | exact |
| `src/components/ui/ActivityBody.tsx` | component | transform | `PositionDescription` in `VolunteerClient.tsx` | exact |
| `src/components/ui/ActivityArticle.tsx` | component | request-response | `ActivityCard.tsx` / `ActivityMeta.tsx` | role-match |
| `src/components/ui/ActivityPage.tsx` (client, refresh) | component | event-driven | `src/lib/useFreshActivities.ts` | role-match |
| `src/components/ui/WorkRouter.tsx` (client) | component | request-response | `useFreshActivities.ts` + `VolunteerClient.tsx` | role-match |
| `src/components/ui/ActivityStates.tsx` | component | n/a | `Breadcrumbs.tsx` (small server comp) | partial |
| `src/components/ui/ShareLinks.tsx`, `CopyLinkButton.tsx` | component | n/a | `MemberCard.tsx` social icons | role-match |
| `src/components/ui/DateTile.tsx` (MOD size "l"), `ActivityMeta.tsx` (MOD) | component | n/a | themselves | exact |
| `src/components/ui/VolunteerClient.tsx` (MOD: import shared policy) | component | n/a | itself | exact |
| `src/locales/types.ts`, `en.ts` (`work.*` keys) | config | n/a | existing `work.*` keys | exact |
| `public/icons/whatsapp-sig.png` | asset | n/a | `public/icons/linkedin-sig.png` | exact |
| `scripts/work-build-smoke.mjs` (MOD) | script | batch | itself | exact |
| Tests (Wave 0), see below | test | n/a | existing suites | exact |
| `public/og/default.png` | asset | n/a | none (handover agent) | none |
| Cloudflare preview check (wave 0) | checkpoint | n/a | none | none |

## Pattern Assignments

### `src/lib/work.ts` additions (service, request-response)
**Analog:** same file. Reuse, do not duplicate: `fetchWithTimeout` (l.19-28), `BACKEND_URL` import (l.1), `Activity` type (l.5-13), `campaignName`/`campaignNames` (l.117-129), `fillTemplate` (l.132), `activityHref` (l.145), `brusselsToday`, `visibleActivities`, `formatActivityDate`, `dateParts`.

Never-throws shape to copy (l.31-49):
```typescript
async function fetchList<T>(path: string, key: string, init: RequestInit): Promise<T[] | null> {
  try {
    const res = await fetchWithTimeout(`${BACKEND_URL}${path}`, init, API_TIMEOUT_MS);
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (typeof body !== "object" || body === null) return null;
    ...
  } catch { return null; }
}
```
`fetchActivity` returns `ok | not_found | unavailable` instead of `null` (see RESEARCH Pattern 1); only HTTP 404 is `not_found`. Build the eight known fields explicitly.

### `src/lib/work-build.ts` (`loadActivityOrThrow`)
**Analog:** same file (l.1-9 imports, l.29-42):
```typescript
import "server-only";
export async function loadCampaignsOrThrow(): Promise<Campaign[]> {
  const list = await fetchCampaigns();
  if (list === null) {
    throw new Error("work: GET /campaigns failed (unreachable, non-2xx or malformed). Refusing to build.");
  }
  ...
}
```
Keep the "Refusing to build." suffix (smoke script greps it). Wrap in `react` `cache()` so `generateMetadata` and page share one call.

### `src/lib/markdown.ts` + `src/components/ui/ActivityBody.tsx`
**Analog:** `src/components/ui/VolunteerClient.tsx` l.13-41 (move into shared module):
```typescript
const MARKDOWN_ELEMENTS = ["p","ul","ol","li","strong","em","a"] as const;
function urlTransform(url: string): string {
  return /^(https?:|mailto:)/i.test(url) ? url : "";
}
<ReactMarkdown allowedElements={[...MARKDOWN_ELEMENTS]} unwrapDisallowed urlTransform={urlTransform}
  components={{ a: ({ href, children }) => href ? <a href={href}>{children}</a> : <>{children}</> }}>
```
Activity variant: add `remarkPlugins={[remarkGfm]}`, allow `h1`-`h6`, table elements, `blockquote`; remap `h1->h2, h2->h3, h3..h6->h4` in `components` (allowlist runs first, so `h1` must stay allowed). Volunteer keeps narrow list. Existing `VolunteerClient.test.tsx` must stay green.

### `src/app/work/[slug]/page.tsx` (SSG page)
**Analog:** `src/app/about/team/[slug]/page.tsx` l.1-48:
```typescript
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return members.map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  ...
  return { title: `${member.name} | European Resolve`, description: ..., alternates: { canonical: `${BASE_URL}/about/team/${member.slug}` } };
}
export default async function TeamMemberPage({ params }: Props) {
  const { slug } = await params;
  ...
  <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About us", href: "/about" }, { label: member.name }]} />
```
Differences: `generateStaticParams` is async over `loadActivitiesOrThrow()`; load by `loadActivityOrThrow(slug)` (throws, no `notFound()`); full metadata per RESEARCH Pattern 5 with explicit `openGraph.images` (Next replaces `openGraph` per segment).

### `src/app/work/404/page.tsx`
**Analog:** `src/app/work/page.tsx` l.10-28 metadata style (`t("work.meta.title")`, canonical via BASE_URL). Add `robots: { index: false }`; render client `<WorkRouter labels={...}>` with strings resolved by `t()` on the server.

### `src/app/work/feed.xml/route.ts` and `src/lib/work-rss.ts`
**Analog:** `src/app/sitemap.ts` l.3 `export const dynamic = "force-static";` and `BASE_URL` const. Loader reuse from `work/page.tsx` l.31-35 (`await loadActivitiesOrThrow()`). `work-rss.ts` is a pure function (`buildRss`, `escapeXml`) so it is unit-testable without the route.

### `src/app/sitemap.ts` (async)
**Analog:** itself (l.7-28). Change to `export default async function sitemap()`, `const activities = await loadActivitiesOrThrow()`, append `{ url: \`${BASE_URL}/work/${a.slug}\`, priority: ... }`. Never list `/work/404`.

### `src/app/layout.tsx`, `src/app/work/page.tsx`, `src/app/volunteer/page.tsx`
**Analog:** themselves. Layout `metadata` (l.20-25) gains `metadataBase`, `openGraph`, `twitter` images. `work/page.tsx` openGraph (l.16-23) and twitter (l.24-27) gain `images` and `card: "summary_large_image"`; add `alternates.types` RSS. Shared `BASE_URL`/`OG_IMAGE_URL`/`ogImages()` in `src/lib/seo.ts` replaces the per-file `const BASE_URL` copies (team page, work page, sitemap) where touched.

### Client shells `ActivityPage.tsx`, `WorkRouter.tsx`
**Analog:** `src/lib/useFreshActivities.ts` (stale-guard `let live = true`, `{ cache: "no-store" }`, render only from props then replace in an effect, `brusselsToday()` only in the effect). Test style: `src/__tests__/work-refresh.test.tsx` (`stubFetch`, fake only `Date`, `cleanup` + `unstubAllGlobals`). Router reads `window.location.pathname` in `useEffect` only, sets `document.title` in the effect.

### `ActivityArticle.tsx`, `ActivityStates.tsx`, `ShareLinks.tsx`
**Analogs:** `ActivityMeta.tsx` (l.1-17: `<time dateTime>` plus badge, named `const` arrow export, CSS module), `DateTile.tsx` (aria-hidden decorative tile, `dateParts`), `Breadcrumbs.tsx` (named export, `aria-label`, plain `<a>`). Use plain `<a>` not `next/link` (fresh slugs). Social icon rows: copy markup from `MemberCard.tsx` and `public/icons/*-sig.png`; `public/_headers` makes `/icons/*-sig.png` immutable, so get `whatsapp-sig.png` right first time.

### `DateTile.tsx` size "l"
**Analog:** itself, line 5 `size: "s" | "m"` and l.11 class switch; extend to `"s" | "m" | "l"` with a `styles.l` class (a ternary becomes a lookup map).

### Locales
**Analog:** existing `work.*` keys in `src/locales/en.ts`/`types.ts`. `src/__tests__/work-copy.test.ts` pins "exactly the nine work.* keys" and an em-dash check: add each new key to `EXPECTED` in the same task.

## Test analogs (Wave 0, TDD)

| New test | Analog | Notes |
|---|---|---|
| `work-activity-fetch.test.ts` (`fetchActivity`, `slugFromPathname`) | `work-lib.test.ts` | stub `fetch` as in `work-refresh.test.tsx` l.22-28 |
| `work-build.test.ts` (add `loadActivityOrThrow`) | itself l.1-25: `vi.mock("server-only", () => ({}))`, `respond()` helper | assert "Refusing to build" |
| `activity-body.test.tsx` (XSS fixtures, headings remap, tables) | `VolunteerClient.test.tsx` | raw HTML, `javascript:`, `data:` inert |
| `work-router.test.tsx`, `activity-page.test.tsx` | `work-refresh.test.tsx` + `work-page.test.tsx` | `history.pushState({}, "", "/work/x")`; states loading/found/404/503+retry; refresh-404 hides page |
| `activity-page-metadata.test.tsx` | `volunteer-page.test.tsx` (imports `metadata`, asserts `openGraph.url/siteName/type`, `twitter.card`) | line ~106 `expect(metadata.openGraph).not.toHaveProperty("images")` must change if /volunteer gets the default image |
| `work-rss.test.ts` | `work-lib.test.ts` | escape + control chars |
| sitemap | `profile.test.tsx` l.90-113 | currently `sitemap().map(...)` at describe time and `toHaveLength(8)`; must `await`, mock `server-only`, stub fetch; same fix in `volunteer-copy.test.ts` l.19 |
| `work-copy.test.ts` | itself | add new keys |

## Shared Patterns

### Build fails closed, browser degrades
**Source:** `src/lib/work-build.ts` (throw) vs `src/lib/work.ts` `fetchList` (never throws). Apply to every loader.

### One Markdown policy
**Source:** `VolunteerClient.tsx` l.23-25 `urlTransform`. Apply to `ActivityBody` and `VolunteerClient` via `src/lib/markdown.ts`.

### Metadata with canonical and absolute URLs
**Source:** `team/[slug]/page.tsx` l.17-27 and `work/page.tsx` l.10-28. Every `openGraph` must set its own `images`.

### Hydration safety
**Source:** `useFreshActivities.ts`. Render from props and the fixed `en-GB` Brussels formatter only; time and clipboard checks in effects.

### Conventions
Named exports, CSS Modules, `import type`, `@/` alias, semicolons, double quotes, `t()` for copy, no em dashes.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `public/og/default.png` | asset | Produced by a separate agent (`20-OG-IMAGE-HANDOVER.md`); tests check the path string only |
| Cloudflare nested-404 preview check | checkpoint | Human-gated on the branch preview; no code analog |
| `ActivityStates` skeleton | component | No skeleton component exists; follow UI-SPEC |

## Metadata

**Analog search scope:** `src/app`, `src/components/ui`, `src/lib`, `src/__tests__`, `scripts`, `public`
**Files scanned:** ~25
**Pattern extraction date:** 2026-12-14
