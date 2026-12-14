# Phase 18: Activities and campaigns API - Research

**Researched:** 2026-12-07
**Updated 2026-12-14:** the drive API and origin-matching findings below still hold. The activity column list, the type list, partners, source link, tags, media links and legacy thumbnail sections were superseded by the homepage design A feedback: see `18-CONTEXT.md` D-22 to D-27, which wins wherever this file disagrees (wire shape: slug, title, date, category, impact, summary, campaign, plus body on the detail route; SRC-09 removed).
**Domain:** Fastify backend routes over drive API sheet JSON and docx Markdown; CORS origin matching; editor content guide
**Confidence:** HIGH (drive API behaviour read from source this session; backend patterns read from source; baseline suite run)

## Summary

Everything this phase needs is already in the repo or the Node standard library. `backend/src/positions.ts` is the template: build a header map, check required columns, read each field one by one (never spread a row), skip bad rows with a row-numbered `warn`, return `503` on an unreadable sheet. Phase 18 adds three routes on the same pattern, a `readDocument` sibling to `readSheet`, and swaps the allowed-origin `Set` for a predicate that also matches one-label Cloudflare preview hosts. No new npm packages.

The drive API source settles the open behaviour questions. Date cells come back as `YYYY-MM-DD`, datetime cells as `toISOString()` with `Z`. Excel times carry no zone and exceljs converts serials as UTC, so **the first 10 characters are the date the editor typed**. Converting that instant to Europe/Brussels is what *causes* a day shift (probe: `2026-03-01T23:30:00.000Z` becomes `2026-03-02` in Brussels). Checkbox cells are JS booleans, numbers are numbers, empty cells are `null`, hyperlink cells are their display text. A missing `.docx` returns `404`. A docx that fails to parse returns `500`, and Drive outages return `503`/`502`. Images show up as `![alt](/v1/...)`, or as bare alt text when no images mount is configured.

One trap is not in the milestone research. The drive API parses the **whole workbook** for every tab request. If **any** tab's row 1 has a header the API rejects (an empty dotted segment, e.g. a `Guide` tab cell ending in a full stop, or `a` next to `a.b`), every tab read returns `500`, and all three routes return `503`. The content guide and the `Guide` tab must keep `.` out of row 1.

**Primary recommendation:** Move the private row helpers from `positions.ts` into `backend/src/sheetRows.ts`. Then build `campaigns.ts` and `activities.ts` on them, with one injected `readWorkSheet(tab)` and one `readActivityBody(slug)`. Turn the origin check into `makeOriginCheck(exact, previewSuffix)` returning `(origin) => boolean`, shared by every route. Take dates by slicing, never by time-zone conversion.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Carried forward (v1.2 phases 14 and 15, not re-asked)
- Build test-first: each behaviour starts as a failing Fastify `inject` test with the storage call stubbed (P14 D-01). The user also passed `--tdd`; `workflow.tdd_mode` is on, so plan tasks as `type: tdd`.
- Storage API at `STORAGE_API_URL` with `Authorization: Bearer STORAGE_API_KEY`; sheet paths env-configured and appended to it, in the frozen `backend/src/config.ts` style (P14 D-05, P15 D-01). The drive API mount needs a `:read` grant for that key (manual deploy step, noted in phase docs, like P15 D-02).
- Error bodies `{ error, fields? }`, no stack traces or storage details (P14 D-11).
- Headers are fixed English names matched ignoring case and surrounding/repeated spaces; a missing required column makes the sheet invalid (P15 D-04).
- A bad row is skipped and logged with its row number and reason; other rows still serve; fully blank rows ignored; on duplicate keys the first row wins (P15 D-07, D-08).
- No backend cache; the drive API already caches (ETag, 5 min TTL, stale while Drive is unreachable) (P15 D-13).
- An unreadable or invalid sheet returns `503` with a stable error code and is logged; never an empty list for a failure (P15 D-14).
- GET routes never 403 on a missing or unknown Origin (build-time fetches send none); `Access-Control-Allow-Origin` plus `Vary: Origin` only for allowed origins (P15 D-17). `Cache-Control: public, max-age=60` on `200`, `no-store` on failures (P15 D-18). No rate limit on GETs (P15 D-19).
- Sheet text is one language, returned as-is (P15 D-03).

#### Sheet layout
- **D-01:** One workbook, `work.xlsx`, with tabs `Activities`, `Campaigns` and `Campaign stats`. One env var points at the workbook; each tab is read through the drive API's `/file.xlsx/{sheet}` path. — **Reversibility:** costly — editors' file, the guide and the env config all name it; moving to separate files later means a Drive restructure and config change.
- **D-02:** Campaign stats live in the `Campaign stats` tab, one row per stat: campaign slug, value, unit or currency, label, order. Any number of stats per campaign. A stat row naming an unknown or unpublished campaign is skipped with a warning.
- **D-03:** Activity `type` is a fixed list. An unknown value skips the row with a warning. `delivery` is the value that triggers the OPSEC gate (SRC-06).
- **D-04:** `published` is a TRUE checkbox (a `yes` text value also counts). `opsec_checked` holds the checker's initials (any non-empty text). Neither column is ever returned in a response.
- **D-05:** Campaigns have their own `published` checkbox. An activity whose `campaign` names an unknown or unpublished campaign is skipped and logged (SRC-05).

#### Activity bodies
- **D-06:** Body documents live in a subfolder next to the workbook: `…/work/activities/<slug>.docx`. One env var holds the folder path; the backend never takes a file path from a sheet cell.
- **D-07:** If `<slug>.docx` does not exist (drive API 404), the activity is still served, with no body (`body: null`). Migrated past events can be rows only.
- **D-08:** If the docx exists but reading it fails or times out (any non-404 failure), `GET /activities/:slug` returns `503`, never a response that looks like an empty body.
- **D-09:** Image nodes are removed from the Markdown, alt text kept (SRC-03; v1.3 is text-only, images are v1.4).

#### Preview CORS
- **D-10:** The allowed-origin check accepts `https://<label>.european-resolve.pages.dev`, where `<label>` is exactly one DNS label (covers branch aliases like `ziohimself-feed` and per-deploy hashes). Any other `*.pages.dev` origin, nested labels, and `http:` are rejected. — **Reversibility:** reversible — env switch below.
- **D-11:** The pattern is env-configured (e.g. `PREVIEW_ORIGIN_SUFFIX=european-resolve.pages.dev`); empty means off. It sits next to the existing `https://european-resolve.org` plus `EXTRA_ALLOWED_ORIGINS` list (P15 D-20).
- **D-12:** One shared allowed-origin check serves both GET CORS and the volunteer POST origin guard, so a preview can also submit test volunteer applications.

#### Content guide
- **D-13:** The full guide's source is `work-content-guide.md` in the repo (column reference for all three tabs including the fixed type list, impact-line writing rules, OPSEC rules: generic unit names, oblast or direction at most, publish after handover).
- **D-14:** `work.xlsx` has a `Guide` tab with a short summary and a link to the full guide. The backend never reads the `Guide` tab.
- **D-15:** The user reviews and approves the guide as part of phase 18 verification. No separate privacy-owner sign-off.
- **D-16:** The author of a post may fill `opsec_checked` themselves. The backend only checks that it is non-empty for `delivery` rows.

### Claude's Discretion
- Exact column names for all three tabs and the exact type list (proposed in the guide for the user to review), partners format, campaign status values.
- Response shapes and field names (follow `GET /positions`: a wrapper object, camelCase, ISO `YYYY-MM-DD` dates or `null`), list sort order, error codes (`activities_unavailable`, `campaigns_unavailable`, etc.).
- Env var names, file layout (e.g. `backend/src/activities.ts`, `campaigns.ts` next to `positions.ts`), and how the docx read is added to `backend/src/services/storage.ts`.
- Whether a slug or a campaign slug is validated by a shared helper.
- Where in the repo `work-content-guide.md` lives (e.g. `docs/`), and the exact link target used in the Guide tab.

### Deferred Ideas (OUT OF SCOPE)
- Images in bodies and on cards, with metadata stripping and a `photo_cleared` gate: v1.4 (IMG-01 to IMG-04).
- A publish button for editors without GitHub access: future (FEED-F2).

#### Reviewed Todos (not folded)
- `drive-api-erasure-for-retention.md`: volunteer data retention, belongs to v1.2 Phase 17.
- `drive-api-sheets-tracer-first.md`: drive API sheet reads, already shipped for v1.2 Phase 15.
- `work-404-router-spike.md`: belongs to Phase 20 (tagged `resolves_phase: 20`).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SRC-01 | Staff publish an activity by adding a row (date, slug, title, type, place, impact line, campaign, partners, source link, published flag) | Activities column set and parsing rules, "Wire shapes" and "Pattern 2" |
| SRC-02 | `GET /activities` returns only published activities, known columns only | Field-by-field mapping (Pattern 2); hidden columns arrive as ordinary keys (drive API README line 305); hidden-column fixture test |
| SRC-03 | `GET /activities/:slug` returns body Markdown from `<slug>.docx`, images removed and alt text kept; unpublished/unknown slug returns 404 | `readDocument` 404 vs other failures (Pattern 4); `stripImages` regex probed (Pattern 5) |
| SRC-04 | `GET /campaigns` with name, slug, status, beneficiary, stats (value, unit, label) and as-of date | Campaigns + Campaign stats parsing (Pattern 3); numeric cells arrive as JS numbers |
| SRC-05 | Malformed, duplicate or reserved (`404`) slug, or unknown campaign: left out and logged with row number | Shared `isValidSlug`; `rowNum = index + 2` holds because the drive API emits every row from 2 to the last data row |
| SRC-06 | Delivery not published until `opsec_checked` is filled | OPSEC gate after the published filter (Pattern 2) |
| SRC-07 | Sheet dates are calendar dates with no day shift in Europe/Brussels | `readCalendarDate` by slicing; probe shows time-zone conversion shifts 23:30 to the next day (Pattern 1) |
| SRC-08 | Content guide next to the sheet | `backend/docs/work-content-guide.md` plus the `Guide` tab; row-1 dot trap (Pitfall 1) |
| SRC-09 | Source link must be a plain `http(s)` URL; otherwise dropped and logged | `isHttpUrl` regex + `URL.canParse`; hyperlink cells arrive as display text (xlsx-read.ts:56-59) |
| SRC-10 | Preview origins accepted like production | `makeOriginCheck` probed against 16 cases (Pattern 6) |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- TypeScript strict, Prettier defaults, double quotes, semicolons, arrow functions, named exports, no barrel files, `import type` for types.
- Graceful degradation is the *site* rule; the backend rule (P15 D-14) is an explicit `503`, never an empty list on failure.
- GDPR / data minimisation: only known columns leave the backend; the OPSEC gate is a backend filter.
- No payment processing: campaign stats are staff-typed numbers, never computed money flows.
- No em dash (—) in user-facing copy. Impact lines are user-facing, so the guide must say so. Keep the guide text itself free of em dashes too.
- Defenders are named in both genders in Ukrainian copy (`захисниць і захисників`); English "defenders" is neutral. Put this in the impact-line rules.
- Data in TypeScript, no JSON files: put test fixtures in `.ts` files.
- GSD workflow: edits go through `/gsd-execute-phase`.
- The workstream's planning files are under `.planning/workstreams/feed/`. Do not touch the flat v1.2 `.planning/ROADMAP.md`, `REQUIREMENTS.md` or `STATE.md`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Read workbook tabs and docx | API / Backend (`services/storage.ts`) | Drive API (parsing, cache) | The drive API owns xlsx/docx parsing and caching. The backend only fetches over HTTP with a Bearer key. |
| Column allow-list, published filter, OPSEC gate, slug/date/URL validation | API / Backend (`activities.ts`, `campaigns.ts`) | — | The trust boundary. Drafts and hidden columns must never reach a browser (Pitfall 2). |
| Image-node stripping | API / Backend | — | Image links point at the internal storage API. Strip before the response. |
| Origin allow-check (GET CORS + POST guard) | API / Backend (`allowedOriginCors.ts`) | — | One predicate, built once in `buildApp` (D-12). |
| Markdown sanitising when rendered | Browser / site (Phase 20) | — | Out of scope here. Bare alt text can contain Markdown, so the Phase 20 renderer must sanitise. |
| Editor guidance | Docs (`backend/docs/`) + Drive `Guide` tab | — | The backend never reads the `Guide` tab (D-14). |

## Standard Stack

### Core (all already installed; nothing added)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| fastify | ^5.12.8 | Routes, `inject` tests | Existing backend framework `[VERIFIED: backend/package.json]` |
| vitest | ^4.1.5 | Tests | Existing runner, `include: ["src/**/*.test.ts"]` `[VERIFIED: backend/vitest.config.ts]` |
| Node built-ins | Node 26 (`FROM node:26-slim`) | `fetch`, `AbortSignal.timeout`, `URL.canParse` | `[VERIFIED: backend/Dockerfile; node -e probe: typeof URL.canParse === "function"]`; `@types/node` 22.20.2 declares `canParse` `[VERIFIED: grep node_modules/@types/node/url.d.ts]` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Regex image strip | `remark`/`mdast` parse and filter | A correct AST round trip, but it adds a dependency tree to the backend for one node type. The drive API's output grammar is fixed and escapes literal `[`/`(` in text, so a regex is enough (Pattern 5). |
| `/file.xlsx/{sheet}` per tab | One `GET /file.xlsx` for all tabs | One request instead of two, but D-01 locks per-tab reads. Both hit the same cached workbook parse in the drive API anyway. |
| `new URL(origin)` parsing | String check | `URL` normalises uppercase, default ports and userinfo, which hides tricks the string check rejects (Pattern 6). |

**Installation:** none.

## Package Legitimacy Audit

No external packages are installed in this phase. The legitimacy gate does not apply.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Drive API behaviour (verified from source)

All facts below were read this session from `/Users/serhiy/dev/github/ziohimself/mailbox-org-drive-rest-api` (HEAD `bbcd569`).

### Cell typing — `src/content/xlsx-read.ts`

`[VERIFIED: xlsx-read.ts:11-27]`
```ts
function formatDate(value: Date, numFmt: string | undefined): string {
	const fmt = numFmt ?? "";
	const hasTime =
		fmt.length === 0
			? value.getUTCHours() !== 0 ||
				value.getUTCMinutes() !== 0 ||
				value.getUTCSeconds() !== 0 ||
				value.getUTCMilliseconds() !== 0
			: /\bh{1,2}[:_\s]|h{1,2}:m|am\/pm/i.test(fmt);
	if (!hasTime) {
		const y = value.getUTCFullYear();
		const m = String(value.getUTCMonth() + 1).padStart(2, "0");
		const d = String(value.getUTCDate()).padStart(2, "0");
		return `${y}-${m}-${d}`;
	}
	return value.toISOString();
}
```
`[VERIFIED: xlsx-read.ts:34-59]` (excerpt)
```ts
		case ExcelJS.ValueType.Number:
			return value as number;
		case ExcelJS.ValueType.Boolean:
			return value as boolean;
		...
		case ExcelJS.ValueType.Hyperlink: {
			const link = value as ExcelJS.CellHyperlinkValue;
			return link.text ?? String(link.hyperlink ?? "");
		}
```
exceljs turns a serial into a Date as UTC epoch ms: `const millisecondSinceEpoch = Math.round((v - 25569 + (date1904 ? 1462 : 0)) * 24 * 3600 * 1000);` `[CITED: unpkg.com/exceljs@4.4.0/lib/utils/utils.js]`. So the UTC fields hold the wall-clock value the editor typed.

| Cell | Arrives as | Backend rule |
|------|-----------|--------------|
| Checkbox / TRUE | `true` (boolean) | `published` true if `=== true` or a string `yes`/`true` (case-insensitive, trimmed) |
| Date (no time format) | `"2026-03-01"` | accept |
| Datetime | `"2026-03-01T23:30:00.000Z"` | `slice(0, 10)`, **no** time-zone conversion |
| Date typed as text | the text (`"01/03/2026"`) | only `YYYY-MM-DD…` accepted; otherwise skip and log |
| Number (also currency- or %-formatted) | JS number, no symbol (`0.25` for 25%) | stat `value` must be a finite number |
| Hyperlink (Ctrl+K) | display text, not the URL | fails the URL check, so drop the link and log it (SRC-09) |
| Empty / merged (non-first) | `null` | treat `null` and whitespace-only strings as empty |
| Formula | its cached result | handled by type as above; error results arrive as strings like `#REF!` |
| Rich text | concatenated string | as string |

Rows: the drive API emits every row from 2 to the last row with data, including blank interior rows (`for (let r = 2; r <= lastDataRow; r++) { … rows.push(flat); }`, xlsx-read.ts:114-123), and every column key in every row (`row[key] ?? null`, xlsx-read.ts:141). So `rowNum = index + 2` is exact. `[VERIFIED: xlsx-read.ts:114-123,136-144]`

Headers: an empty header gets the column letter as its key, and a duplicate gets `_2` (`headers.ts:26-36`). A header containing `.` is unflattened into a nested object. An empty segment is an error: `if (seg === "") { return { ok: false, error: \`empty segment in header: ${key}\` }; }` `[VERIFIED: headers.ts:53-59]`. A tab whose first two headers are `id` and `index` is joined into another tab as an array: `return sheet.keys[0] === "id" && sheet.keys[1] === "index";` `[VERIFIED: array-join.ts:8-10]`. So no column names may contain `.`, and no tab may start with `id`, `index`.

Hidden columns and hidden tabs are served like any other: "**Every sheet and column** in an `.xlsx` is exposed, including hidden sheets and columns" `[VERIFIED: README.md:305]`.

### Paths and URL encoding — `src/content/routes.ts`, `address.ts`

- Sheet: `GET /v1/{mount}/path/file.xlsx/{sheet}`. The backend URL is `${STORAGE_API_URL}${WORK_WORKBOOK_PATH}/${encodeURIComponent(tab)}`, so `Campaign stats` becomes `Campaign%20stats`. Every segment is decoded: `segments.push(decodeURIComponent(part));` `[VERIFIED: routes.ts:41-46]`.
- The tab name matches **exactly and case-sensitively**: `const sheet = workbook.items.find((item) => item.name === address.sheet); if (sheet === undefined || sheet.error !== undefined) { return reject(reply, 404); }` `[VERIFIED: routes.ts:299-301]`. A renamed tab returns `404`, and the backend returns `503`.
- A `.xlsx` segment followed by more than one segment is `null`, i.e. `404` (`if (segments.length > index + 2) return null;`, address.ts:50).
- Folder names with spaces must be percent-encoded in the env value, as `.env.example` already says for positions: `# Sheet path for open volunteer positions (percent-encode spaces, # or ? in names)` `[VERIFIED: backend/.env.example:36]`.

**Whole-workbook failure (new finding).** A sheet request parses the whole workbook and checks `entry.failed` *before* looking up the tab:
`[VERIFIED: routes.ts:271-277]`
```ts
	if (entry.failed) {
		return reply
			.status(500)
			.header("cache-control", "no-store")
			.type("application/json")
			.send(entry.payload);
	}
```
`failed` is true if **any** tab has a header error (`const failed = items.some((item) => "error" in item);`, xlsx-read.ts:171). So a bad row-1 cell on the `Guide` tab takes down every tab.

### Documents — `src/content/docx-read.ts`, `service.ts`, `problem.ts`

- Shape: `{ name, markdown }` (`payload: { name, markdown }`, docx-read.ts:217-220). On a parse failure: `{ failed: true, payload: { name, error: "file is not a readable .docx" } }` (docx-read.ts:221-226), served as HTTP `500` (routes.ts:271-277).
- Error statuses `[VERIFIED: src/content/problem.ts]`:
  ```ts
  	if (error.kind === "not-found") {
  		return reply.status(404).type(PROBLEM_JSON).send(problem(404));
  	}
  	if (error.kind === "unavailable") {
  		return reply.status(503).type(PROBLEM_JSON).send(problem(503));
  	}
  	return reply.status(502).type(PROBLEM_JSON).send(problem(502));
  ```
  A missing file maps storage `not-found` to `ContentError("not-found")` (service.ts:371-374), so `404`. An unconfigured mount also throws `not-found` (`if (view === undefined) throw new ContentError("not-found");`, service.ts:143), and a mount with no `policy` has no route at all (Fastify 404). **A wrong folder path or mount name therefore looks exactly like "no body".**
- Images `[VERIFIED: docx-read.ts:79-87]`:
  ```ts
  function imageReplacement(content: string, node: TurndownNode): string {
  	const element = node;
  	const src = element.getAttribute("src") ?? "";
  	const alt = element.getAttribute("alt") ?? content;
  	if (src.startsWith("/v1/")) {
  		return `![${alt}](${encodeMarkdownHref(src)})`;
  	}
  	return alt;
  }
  ```
  `src` is always `/v1/...docx/images/{n}.{ext}` and encoded (whitespace, `(`, `)`, `<`, `>` percent-encoded, docx-read.ts:42-69). Alt text is **not** escaped. With no images mount the alt is returned bare and the backend cannot tell it apart from body text. Literal `[ ] ( )` in body text are backslash-escaped by `turndownEscape` (docx-read.ts:142-145), so an unescaped `![` only comes from the image rule.
- `w:vanish`: "Mammoth currently leaves some `w:vanish` runs visible in Markdown" `[VERIFIED: README.md:305]`. The Markdown carries no marker for it, so the backend cannot strip it. The guide rule handles it: no hidden text in Word; internal notes go in Word comments, which are not published (README.md:305).

### Auth, grants, cache

- `Authorization: Bearer <key>`. An `apiKey` mount needs the exact grant `<mount>:read` (README.md:247). A missing grant returns `403` (api-keys.ts:93) and an absent key `401`. Both are non-404, so the backend returns `503` (good: loud).
- Cache: 5-minute TTL by default (`const ttl = this.#ttlSeconds.get(mount) ?? 300;`, service.ts:144), and stale-if-error while Drive is unreachable. A not-found result is not cached (`removePath`, service.ts:372). A new row can take up to 5 min (+60 s of backend `max-age`) to appear. Operators can force it with `POST /cache/refresh` (grant `cache:refresh`).
- The work mount must be `policy: apiKey`, never `anonymous`. The raw sheet carries drafts, hidden columns and `opsec_checked`.

## Architecture Patterns

### System Architecture Diagram

```
Browser (site / preview origin)        Build (no Origin header)
        │  GET /activities[/:slug] | /campaigns
        ▼
 onRequest: applyAllowedOriginCors(isAllowedOrigin, "reflect-if-allowed")  ──> ACAO + Vary only if allowed
        ▼
 route handler
   ├─ readWorkSheet("Campaigns") ──┐
   ├─ readWorkSheet("Activities") ─┼──> fetch STORAGE_API_URL + WORK_WORKBOOK_PATH/<tab>  ──> drive API (cache) ──> Drive
   ├─ readWorkSheet("Campaign stats")┘        non-200 / bad envelope / nextCursor ≠ null → throw → 503
   ▼
 parseCampaigns(rows) → published campaign set ──┐
 parseActivities(rows, publishedSlugs) ──────────┤  header map → published filter → OPSEC gate →
                                                 │  slug/date/type/campaign checks → link check → dedupe
   ▼                                             ▼
 /activities: sort date desc → 200 {activities}  /campaigns: attach stats → 200 {campaigns}
 /activities/:slug: find by slug ─ none → 404 {error:"not_found"}
                   └─ readActivityBody(row.slug) ─ 404 → body null
                                                 ├─ ok → stripImages(markdown)
                                                 └─ other → 503
```

### Recommended file layout
```
backend/src/
├── sheetRows.ts            # moved from positions.ts: normalizeHeader, isPlainObject, isBlankRow,
│                           # buildHeaderMap, readRequiredString, readOptionalString, readCalendarDate,
│                           # isValidSlug, isHttpUrl
├── campaigns.ts            # parseCampaigns, parseCampaignStats, registerCampaigns
├── activities.ts           # parseActivities, stripImages, registerActivities
├── allowedOriginCors.ts    # + makeOriginCheck; applyAllowedOriginCors takes a predicate
├── services/storage.ts     # readSheet (+ nextCursor assert), readDocument
├── fixtures/work.ts        # drive-shaped rows for all three tabs (TS, not JSON)
├── activities.test.ts, campaigns.test.ts, allowedOriginCors.test.ts
backend/docs/work-content-guide.md   # keeps the phase inside backend/ (release rule)
```
Keeping the guide in `backend/docs/` (next to `dmarc-reports.md`) keeps Phase 18 a backend-only change. `backend.yml` triggers on `backend/**` and runs `npm ci`, `npm run typecheck`, `npm test` `[VERIFIED: .github/workflows/backend.yml:5-7,31-33]`. The repo is public (`gh repo view`: `"visibility":"PUBLIC"`), so the Guide tab can link to `https://github.com/europeanresolve/european-resolve/blob/main/backend/docs/work-content-guide.md`, which works after the merge to `main`.

### Wire shapes (discretion; follow `GET /positions`)

```ts
export type Activity = {
  slug: string;              // isValidSlug
  date: string;              // YYYY-MM-DD
  title: string;
  type: ActivityType;        // lower-cased
  place: string | null;
  impact: string | null;
  campaign: string | null;   // published campaign slug
  partners: string[];        // ";"-separated cell, trimmed, empties dropped
  sourceUrl: string | null;  // http(s) only, else null + warn
};
export type ActivityDetail = Activity & { body: string | null };
export type CampaignStat = { value: number; unit: string | null; label: string };
export type Campaign = {
  slug: string; name: string; status: CampaignStatus; beneficiary: string | null;
  asOf: string | null;       // YYYY-MM-DD
  stats: CampaignStat[];     // sorted by Order (missing last), then row
};
// GET /activities        200 { activities: Activity[] }  date desc, ties keep sheet order
// GET /activities/:slug  200 { activity: ActivityDetail } | 404 { error: "not_found" } | 503 { error: "activities_unavailable" }
// GET /campaigns         200 { campaigns: Campaign[] }   sheet order        | 503 { error: "campaigns_unavailable" }
```
`ActivityType` and `CampaignStatus` lists are proposals for the user (A1, A2): `"event" | "advocacy" | "delivery" | "fundraising"` and `"active" | "completed"`.

**Proposed columns** (header match ignores case and repeated spaces; no `.` anywhere):

| Tab | Required columns | Optional columns |
|-----|-----------------|------------------|
| `Activities` | `Slug`, `Date`, `Title`, `Type`, `Published`, `OPSEC checked` | `Place`, `Impact`, `Campaign`, `Partners`, `Source link` |
| `Campaigns` | `Slug`, `Name`, `Status`, `Published` | `Beneficiary`, `As of` |
| `Campaign stats` | `Campaign`, `Value`, `Label` | `Unit`, `Order` |

`OPSEC checked` is a *required column*, so a misspelt header returns `503` instead of silently holding back every delivery. Cells in it stay optional. Do not start `Campaign stats` with columns named `id`, `index`.

### Pattern 1: Calendar date by slicing (SRC-07)
Move the positions deadline logic as-is. Its regex and `isValidDateOnly` are already right:
`[VERIFIED: backend/src/positions.ts:176-189]`
```ts
      } else if (
        typeof raw === "string" &&
        /^\d{4}-\d{2}-\d{2}(T|$)/.test(raw)
      ) {
        const dateOnly = raw.slice(0, 10);
        if (!isValidDateOnly(dateOnly)) {
```
```ts
// sheetRows.ts. Excel times carry no zone; the drive API emits them as UTC, so the UTC date part is the date as typed. Never convert to a time zone.
export const readCalendarDate = (raw: unknown): { ok: true; value: string | null } | { ok: false } => {
  if (raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "")) return { ok: true, value: null };
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}(T|$)/.test(raw)) return { ok: false };
  const value = raw.slice(0, 10);
  return isValidDateOnly(value) ? { ok: true, value } : { ok: false };
};
```
Probe (this session): `2026-03-01T23:30:00.000Z` gives `2026-03-01` by slice and `2026-03-02` through `Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" })`. Fixtures must include both `T23:30:00.000Z` and `T00:30:00.000Z` datetimes, both expecting the same day.

### Pattern 2: Activities row pipeline (order matters)
For each row (`rowNum = index + 2`), skip blank rows silently, then:
1. **Published?** No: skip **silently**. Drafts are not errors and are never validated. This also stops a draft duplicate from hiding a published row.
2. **OPSEC gate:** if `type` (trimmed, lower-cased) is `delivery` and `OPSEC checked` is not a non-empty string, `warn("activities row N skipped: delivery not OPSEC-checked")`.
3. Required strings (`slug`, `title`), `isValidSlug`, `readCalendarDate` (required, non-null), `type` in the list.
4. `campaign`: empty gives `null`; otherwise it must be in the published campaign slug set, or skip with a warning (D-05).
5. `sourceUrl`: empty gives `null`. If it fails `isHttpUrl`, set it to `null` and `warn("activities row N: source link dropped (not an http(s) URL)")`. The row is kept.
6. Duplicate slug among published rows: the first wins, then warn.
7. Build the object **field by field**. Never spread a row.

Run the OPSEC gate before the other validations, so a delivery row is never served even if a later check changes. The order of skip reasons only affects log text.

```ts
// sheetRows.ts
export const isValidSlug = (s: string): boolean => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s !== "404";
export const isHttpUrl = (s: string): boolean => /^https?:\/\/[^\s/?#]+\S*$/i.test(s) && URL.canParse(s);
export const isPublished = (v: unknown): boolean =>
  v === true || (typeof v === "string" && ["yes", "true"].includes(v.trim().toLowerCase()));
```

### Pattern 3: Campaigns
`parseCampaigns(rows, log)` returns published campaigns in sheet order. Status must be in the list. `asOf` comes from `readCalendarDate` (an invalid value skips the row). `parseCampaignStats(rows, publishedSlugs, log)`: `value` must be `typeof === "number" && Number.isFinite`, `label` is a required string, `unit` an optional string, and `order` an optional number (otherwise skip with a warning). An unknown or unpublished campaign skips the row with a warning (D-02). `GET /activities` only reads `Campaigns` (for the slug set), not `Campaign stats`. If that read fails, `/activities` returns `503`, because without it unpublished campaign slugs could leak.

### Pattern 4: `readDocument` next to `readSheet`
Current reader `[VERIFIED: backend/src/services/storage.ts:27-46]`:
```ts
export const readSheet = async (
  storage: { url: string; apiKey: string },
  path: string,
): Promise<unknown[]> => {
  const res = await fetch(`${storage.url}${path}`, {
    headers: {
      authorization: `Bearer ${storage.apiKey}`,
    },
    signal: AbortSignal.timeout(5000),
  });

  if (res.status !== 200) {
    throw new Error(`sheet read returned ${res.status}`);
  }

  const body = (await res.json()) as { items?: unknown };
```
Add the following. Also add `if (body.nextCursor != null) throw new Error("sheet read is paginated");` to `readSheet`: Pitfall 3 asks for it, it is one line, and positions fixtures already send `nextCursor: null`.
```ts
/** null when the document does not exist (D-07); throws on any other failure (D-08). */
export const readDocument = async (
  storage: { url: string; apiKey: string },
  path: string,
): Promise<string | null> => {
  const res = await fetch(`${storage.url}${path}`, {
    headers: { authorization: `Bearer ${storage.apiKey}` },
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`document read returned ${res.status}`);
  const body = (await res.json()) as { markdown?: unknown };
  if (typeof body.markdown !== "string") throw new Error("document read returned no markdown");
  return body.markdown;
};
```
Wiring in `buildApp`: `readActivityBody = (slug) => readDocument(config.storage, \`${config.storage.activityDocsPath}/${slug}.docx\`)`. **Build the path only from the matched row's slug**, which `isValidSlug` has already validated. Never use the request param or a cell value. On `null`, log at info (`activity <slug> has no body document`) so a misconfigured folder path shows up in the logs (see Pitfall 3).

### Pattern 5: Strip image nodes (D-09)
```ts
// Drive API emits images only as ![alt](/v1/…) (src encoded, no spaces or ")"); text "[" "(" are escaped, so an unescaped "![" is an image.
const stripImages = (md: string): string =>
  md.replace(/!\[((?:(?!\]\()[\s\S])*)\]\(\/v1\/[^\s)]*\)/g, (_, alt: string) => alt.replace(/\s+/g, " ").trim());
```
Probed this session, all correct:

| Input | Output |
|-------|--------|
| `Before\n\n![Station handed over](/v1/content/…/x.docx/images/1.png)\n\nAfter` | `Before\n\nStation handed over\n\nAfter` |
| `![](/v1/c/a.docx/images/2.jpg)` | `` (empty) |
| multi-line Word auto alt `![A picture\n\nDescription automatically generated](/v1/…)` | `A picture Description automatically generated` |
| `![a]b](/v1/…) tail` | `a]b tail` |
| `Donate![here](https://x.org) then ![img](/v1/…)` | `Donate![here](https://x.org) then img` (link kept) |
| `[![logo](/v1/…)](https://partner.org)` | `[logo](https://partner.org)` |
| `Literal !\[x\]\(y\) stays` | unchanged |

The `(?!\]\()` guard stops a `!` right before an ordinary link from swallowing text up to a later image. Restricting to `/v1/` stops `text![link](https://…)` from being treated as an image.

### Pattern 6: Shared origin check (D-10 to D-12, SRC-10)
Current code `[VERIFIED: backend/src/allowedOriginCors.ts:4-24]`:
```ts
export type AllowedOriginCorsMode = "reflect-if-allowed" | "require-allowed";

export const applyAllowedOriginCors = (
  request: FastifyRequest,
  reply: FastifyReply,
  allowed: ReadonlySet<string>,
  mode: AllowedOriginCorsMode,
): boolean => {
```
Change the `allowed: ReadonlySet<string>` parameter to `isAllowed: (origin: string) => boolean` (body: `allowed.has(origin)` becomes `isAllowed(origin)`). Apply the same type change to `registerPositions` (positions.ts:217), `registerVolunteer`/`originGuard` (volunteer.ts:10-16, 119-126) and the new routes. In `app.ts`, replace `const allowed = new Set(opts.allowedOrigins ?? config.http.allowedOrigins);` (app.ts:61) with:
```ts
export const makeOriginCheck = (exact: readonly string[], previewSuffix: string) => {
  const set = new Set(exact);
  const tail = previewSuffix ? `.${previewSuffix}` : "";
  // Browsers send scheme://host[:port] with a lower-case host; one label = no dot, colon, @ or slash.
  return (origin: string): boolean =>
    set.has(origin) ||
    (tail !== "" && origin.startsWith("https://") && origin.endsWith(tail) &&
      /^[a-z0-9-]{1,63}$/.test(origin.slice("https://".length, -tail.length)));
};
// app.ts
const isAllowedOrigin = makeOriginCheck(
  opts.allowedOrigins ?? config.http.allowedOrigins,
  opts.previewOriginSuffix ?? config.http.previewOriginSuffix,
);
```
Probe results (suffix `european-resolve.pages.dev`): ALLOW `https://european-resolve.org`, `https://ziohimself-feed.european-resolve.pages.dev`, `https://3f9a1c2b.european-resolve.pages.dev`. DENY `http://ziohimself-feed…`, `https://a.b.european-resolve.pages.dev`, `https://european-resolve.pages.dev`, `https://evil.pages.dev`, `https://evil-european-resolve.pages.dev`, `https://x.european-resolve.pages.dev:8443`, `https://X.european-resolve.pages.dev`, `https://user@x.european-resolve.pages.dev`, `https://evil.com/.european-resolve.pages.dev`, `https://x.european-resolve.pages.dev.evil.com`, `https://.european-resolve.pages.dev`, `null`, `""`. With the suffix empty, the preview is denied.

Cloudflare formats: hash URL `<hash>.<project>.pages.dev`, and branch alias where "Branch name aliases are lowercased and non-alphanumeric characters are replaced with a hyphen" (`fix/api` becomes `fix-api`) `[CITED: developers.cloudflare.com/pages/configuration/preview-deployments/]`. Both are one label.

Config: `previewOriginSuffix: (process.env.PREVIEW_ORIGIN_SUFFIX ?? "").trim().toLowerCase()` under `http`, next to:
`[VERIFIED: backend/src/config.ts:30-38]`
```ts
  http: {
    trustProxy: process.env.TRUST_PROXY || (false as const),
    allowedOrigins: [
      "https://european-resolve.org",
      ...(process.env.EXTRA_ALLOWED_ORIGINS ?? "")
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    ],
  },
```
Existing tests stay green. They pass `allowedOrigins` to `buildApp`, and the "default app refuses the preview origin" test (volunteer.test.ts:843-852, expects `403` `{ error: "origin_not_allowed" }`) relies on the default suffix being empty, which D-11 already requires.

### Anti-Patterns to Avoid
- **`{ ...row }` or `Object.assign` from a sheet row:** leaks hidden columns, `published` and `opsec_checked`.
- **`new Date(raw)` plus `toLocaleDateString`/`Intl` with a time zone on a sheet date:** shifts datetimes typed late in the evening.
- **Validating the URL param as a path:** a non-matching slug is simply `404`. Use no Fastify params schema (it would return `400 validation_failed`, which tells a draft apart from a typo).
- **Treating every docx error as "no body":** only `404` means absent (D-07/D-08).
- **Copying positions helpers a second and third time:** extract them once into `sheetRows.ts`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| URL validation | Hand URL parser | regex prefix + `URL.canParse` (built-in) | WHATWG parsing edge cases |
| Header matching / skip-and-warn | New parser style | Helpers moved from `positions.ts` | Already tested (P15 D-04 to D-08) |
| CORS | `@fastify/cors` | existing `applyAllowedOriginCors` | Existing semantics (never 403 on GET, ACAO only when allowed) are tested |
| Docx to Markdown, image handling | Anything in the backend | drive API `{ markdown }` + one regex | The drive API owns conversion |
| Response caching | backend cache | drive API cache + `max-age=60` | P15 D-13 |

## Common Pitfalls

### Pitfall 1: A `.` in any row-1 cell of any tab takes the whole workbook down
**What goes wrong:** every route returns `503` because the drive API returns `500` for every tab.
**Why:** whole-workbook `failed` check before tab lookup (routes.ts:271-277; headers.ts:53-59).
**How to avoid:** the guide and the `Guide` tab put a plain title such as `Guide` in A1, with no full stop, URL or "e.g." in row 1. Text and the link start at row 2. Column names never contain `.`. Make this the first rule in the guide.
**Warning signs:** all three routes return `503` at once after someone edited the Guide tab. The drive API log shows a header error.

### Pitfall 2: A renamed tab or column
**What goes wrong:** `Campaign Stats` instead of `Campaign stats` returns `404` from the drive API, and the backend `503`s. A missing required column also gives `503`.
**How to avoid:** exact tab names in the guide. Log the tab name in the error (`request.log.error({ err, tab }, …)`).

### Pitfall 3: A wrong docs folder or mount silently gives `body: null`
**What goes wrong:** a typo in `WORK_ACTIVITY_DOCS_PATH` makes every docx `404`, which reads as "no document".
**How to avoid:** info-log each `null` body with the slug. The manual verification step checks that a known docx renders. Derive both env values from the same mount.

### Pitfall 4: Checkbox not stored as a boolean
**What goes wrong:** if the Drive editor stores a checkbox as `1` or a formula, nothing publishes.
**How to avoid:** it fails safe (nothing leaks). `yes`/`true` text also counts. Verify with the real `work.xlsx` during verification (A10).

### Pitfall 5: Startup guard blocks the volunteer form
**What goes wrong:** if `server.ts` requires the new env vars (P15 pattern) and the image is deployed without them, the backend crash-loops and the v1.2 volunteer form goes down with it.
**How to avoid:** keep the P15 pattern (fail loud) but put "set `WORK_WORKBOOK_PATH`, `WORK_ACTIVITY_DOCS_PATH`, `PREVIEW_ORIGIN_SUFFIX` before deploying" at the top of the deploy notes in `.env.example`.

### Pitfall 6: A too-broad preview suffix
**What goes wrong:** `PREVIEW_ORIGIN_SUFFIX=pages.dev` would allow every Pages site.
**How to avoid:** a one-line startup check refusing a suffix with fewer than three labels (`suffix.split(".").length < 3`).

### Pitfall 7: OPSEC text inside the docx
`w:vanish` runs and editor notes survive into Markdown, and the backend cannot detect them. The guide forbids hidden text and points editors at Word comments. A content lint (milestone Pitfall 2) is not in SRC-01..10, so it is not planned here.

### Pitfall 8: Alt text is raw Markdown
Alt text is unescaped (docx-read.ts:82-86), and when there is no images mount it arrives bare. Phase 20's renderer must sanitise (milestone Pitfall 1). The backend only collapses whitespace.

## Code Examples

### Route skeleton (mirrors `registerPositions`)
`[VERIFIED: backend/src/positions.ts:226-239]` existing response pattern:
```ts
        return reply
          .header("cache-control", "public, max-age=60")
          .send({ positions });
      } catch (err) {
        request.log.error({ err }, "positions read failed");
        return reply
          .header("cache-control", "no-store")
          .code(503)
          .send({ error: "positions_unavailable" });
```
Detail route: `404` uses `cache-control: no-store`, so a just-published slug (Phase 20 router) is not cached as missing. CORS is applied in `onRequest`, so `404`/`503` carry it too.

### Test fixture style (Fastify inject, injected readers)
```ts
// fixtures/work.ts: every key in every row, drive-shaped values
export const ACTIVITY_ROWS = [
  { Slug: "brussels-roundtable", Date: "2026-11-20", Title: "Roundtable", Type: "event", Place: "Brussels",
    Impact: "40 attendees", Campaign: null, Partners: "Ukrainian Voices; Plast", "Source link": "https://example.org/brief",
    Published: true, "OPSEC checked": null, "Internal notes": "SECRET-INTERNAL-NOTE" },
  // datetime cell, draft, delivery without OPSEC, bad slug "Bad Slug", "404", duplicate, unknown campaign,
  // hyperlink display text "Hurkit report", "yes" published, blank row ...
];
// activities.test.ts
const app = buildApp({
  readWorkSheet: vi.fn(async (tab: string) => ({ Activities: ACTIVITY_ROWS, Campaigns: CAMPAIGN_ROWS, "Campaign stats": STAT_ROWS })[tab]!),
  readActivityBody: vi.fn(async () => "Text\n\n![alt](/v1/content/work/activities/x.docx/images/1.png)"),
});
const res = await app.inject({ method: "GET", url: "/activities" });
expect(JSON.stringify(res.json())).not.toContain("SECRET-INTERNAL-NOTE");
// parse tests: const warn = vi.fn(); parseActivities(rows, slugs, { warn }); expect(warn).toHaveBeenCalledWith(expect.stringContaining("row 5"));
```
Storage tests use the positions approach: `vi.stubGlobal("fetch", vi.fn(async () => new Response(…, { status: 404 })))`. Config tests use `vi.stubEnv` + `vi.resetModules()` + dynamic `import("./config.js")` (positions.test.ts:496-512).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Exact origin `Set` (`EXTRA_ALLOWED_ORIGINS` per preview hash) | Set + one-label suffix predicate | this phase | Previews work without editing env per deploy |
| Milestone ARCHITECTURE: unknown campaign gives `null` + warn | D-05: row skipped + warn | CONTEXT 2026-12-07 | Follow D-05 |
| Milestone ARCHITECTURE: `results` text line | D-02: typed stat rows | CONTEXT 2026-12-07 | `stats: CampaignStat[]` |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Type list `event, advocacy, delivery, fundraising` | Wire shapes | Editors need another type; one-line change plus a guide edit |
| A2 | Campaign status `active, completed` | Wire shapes | Same |
| A3 | Column names in "Proposed columns" | Wire shapes | Guide and fixtures renamed; user reviews in the guide (D-15) |
| A4 | Stat `value` must be a numeric cell (text like "15 000" is skipped and logged) | Pattern 3 | Editors typing text values see stats vanish; the guide must say "plain number" |
| A5 | Partners are `;`-separated names, no URLs | Wire shapes | A partner-link feature would need a format change later |
| A6 | Text `true` counts as published alongside `yes` | Pattern 2 | Negligible; D-04 names only `yes` |
| A7 | The Phase 20 renderer sanitises Markdown, including alt text | Pitfall 8 | XSS if Phase 20 skips sanitising (already milestone Pitfall 1) |
| A8 | The work folder sits in a mount the key can read (`<mount>:read`, `policy: apiKey`) | Drive API / deploy | Missing grant gives 503 (loud); an anonymous mount would expose drafts |
| A9 | 5 s timeout is enough for a cold docx conversion | Pattern 4 | Large docs on a cold cache give 503 on the first view only |
| A10 | The mailbox.org Drive spreadsheet editor saves checkboxes / TRUE as boolean cells | Pitfall 4 | Nothing publishes (fails safe); found in verification |
| A11 | Reserved slugs: only `404` (per SRC-05) | Pattern 2 | `index` as a slug would give `/work/index`; harmless with the current routing |

## Open Questions (RESOLVED)

1. **Deploy order for the new required env vars.**
   - What we know: the P15 pattern refuses to start without the storage paths.
   - Unclear: whether the operator deploys the image before setting the vars.
   - Recommendation: keep the guard and document the order in `.env.example` (Pitfall 5).
   - RESOLVED 2026-12-14: plan 18-02 documents a numbered deploy order in `backend/.env.example` (Drive workbook and folder with a read grant first, then the variables, then the image). No new start-up guard is added to `server.ts`, so a missing `WORK_*` variable only makes the three work routes return 503 and cannot take down the volunteer form.
2. **Same mount or a new `work` mount?**
   - Recommendation: put `work/` under the existing positions mount so the existing `<mount>:read` grant covers it. Otherwise add the mount with `policy: apiKey` plus a new grant (manual step, like P15 D-02).
   - RESOLVED 2026-12-14: plan 18-02 gives the user a manual step with both routes (place `work/` under the positions mount, or grant `<mount>:read` on a new apiKey mount); the choice is made at deploy time, not in code.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | backend tests | yes | v26.0.0 | — |
| npm | install | yes | 11.12.1 | — |
| backend deps | tests | yes after `npm ci` in `backend/` (the worktree had no `node_modules`) | 145 packages | — |
| drive API (live) | manual verification only | not probed | — | tests stub storage; live check at verification |
| `gh` | repo visibility check | yes | — | — |

Baseline: `cd backend && npx vitest run` gives **8 files, 166 tests passed**. `npx tsc --noEmit` is clean (run this session).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.5 (node environment) |
| Config file | `backend/vitest.config.ts` |
| Quick run command | `cd backend && npx vitest run src/activities.test.ts src/campaigns.test.ts src/allowedOriginCors.test.ts src/services/storage.test.ts` |
| Full suite command | `cd backend && npm test && npm run typecheck` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SRC-01 | Published row with all columns maps to the `Activity` shape | unit + inject | `cd backend && npx vitest run src/activities.test.ts -t "SRC-01"` | ❌ Wave 0 |
| SRC-02 | Hidden `Internal notes`, `Published`, `OPSEC checked` absent from all 3 responses; drafts absent | inject | `… src/activities.test.ts src/campaigns.test.ts -t "SRC-02"` | ❌ |
| SRC-03 | Detail with stripped images + kept alt; 404 docx gives `body: null`; 500/timeout gives 503; draft/unknown slug gives 404 `not_found` | unit + inject + storage | `… src/activities.test.ts src/services/storage.test.ts -t "SRC-03"` | ❌ / storage.test.ts ✅ (extend) |
| SRC-04 | Campaign shape, stats verbatim and ordered, `asOf`; stat for unknown/unpublished campaign skipped | inject | `… src/campaigns.test.ts -t "SRC-04"` | ❌ |
| SRC-05 | Malformed / duplicate / `404` slug, unknown campaign: skipped, `warn` contains `row N` | unit | `… src/activities.test.ts src/campaigns.test.ts -t "SRC-05"` | ❌ |
| SRC-06 | `delivery` with empty `OPSEC checked` skipped + warned; with initials served | unit | `… src/activities.test.ts -t "SRC-06"` | ❌ |
| SRC-07 | `T23:30:00.000Z` and `T00:30:00.000Z` give the same `YYYY-MM-DD`; text dates rejected; positions deadlines unchanged | unit | `… src/activities.test.ts src/positions.test.ts -t "SRC-07\|deadline"` | ❌ / positions ✅ |
| SRC-08 | Guide exists with column reference, impact rules, OPSEC rules | manual (user approves, D-15) + smoke `test -f backend/docs/work-content-guide.md` | — | ❌ |
| SRC-09 | Display-text / `javascript:` / `ftp:` link gives `sourceUrl: null` + warn, row kept | unit | `… src/activities.test.ts -t "SRC-09"` | ❌ |
| SRC-10 | `makeOriginCheck` table (16 cases above); preview origin gets ACAO on GET and on volunteer POST/OPTIONS; empty suffix is off | unit + inject | `… src/allowedOriginCors.test.ts src/volunteer.test.ts -t "SRC-10\|allowed origins"` | ❌ / volunteer ✅ |

Also: `readSheet` throws on `nextCursor` ≠ null (storage.test.ts), and config parsing for the new env vars (stubEnv pattern).

### Sampling Rate
- **Per task commit:** quick run command
- **Per wave merge:** full suite command
- **Phase gate:** full suite green, plus the manual checks: real `work.xlsx` with a published row and a docx appears without a deploy (within 5 min); a preview origin gets ACAO; the user approves the guide.

### Wave 0 Gaps
- [ ] `cd backend && npm ci` (worktree had no `node_modules`)
- [ ] `backend/src/fixtures/work.ts`: drive-shaped rows for 3 tabs
- [ ] `backend/src/activities.test.ts`, `campaigns.test.ts`, `allowedOriginCors.test.ts`
- [ ] extend `backend/src/services/storage.test.ts` (readDocument, nextCursor)

### Suggested plan split
App and config wiring is shared, so plans touching `app.ts`/`config.ts`/`.env.example` should run in sequence: (1) `sheetRows.ts` extraction + `readSheet` assert + campaigns route; (2) activities list/detail + `readDocument` + `stripImages`; (3) shared origin check; (4) guide + `.env.example` + deploy notes. Plan 4 can run in parallel with plan 3 if `.env.example` edits are confined to plan 4.

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (public GETs) | — |
| V3 Session Management | no | — |
| V4 Access Control | yes | Backend-only `published` filter + OPSEC gate; draft slug is `404`, the same as unknown |
| V5 Input Validation | yes | Sheet cells typed and validated field by field; slug regex; `isHttpUrl`; URL param only used as a lookup key |
| V6 Cryptography | no | — |
| V8 Data Protection | yes | Column allow-list (hidden columns never leave); `apiKey` mount, not anonymous |
| V12 Files and Resources | yes | Docx path from env folder + validated slug only (no path from a cell or the URL) |
| V14 Configuration / CORS | yes | Exact set + one-label suffix, https only; startup check against a broad suffix |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Hidden column or draft leak | Information disclosure | field-by-field mapping; fixture test with a secret marker over all 3 responses |
| OPSEC: delivery published before handover check | Information disclosure | `opsec_checked` gate in the backend; guide rules |
| Path traversal via slug | Tampering | `^[a-z0-9]+(-[a-z0-9]+)*$` on the row slug before building the docx path |
| `javascript:` source link | Tampering / XSS | `http(s)` only, otherwise dropped |
| CORS suffix confusion (`evil-european-resolve.pages.dev`, nested labels, ports, userinfo) | Spoofing | `"." + suffix` tail + one-label regex; probed |
| Internal storage URL in body | Information disclosure | `stripImages` removes `/v1/` image links |

## Sources

### Primary (HIGH confidence)
- `mailbox-org-drive-rest-api` source at `bbcd569`: `src/content/xlsx-read.ts`, `headers.ts`, `array-join.ts`, `address.ts`, `routes.ts`, `service.ts`, `problem.ts`, `docx-read.ts`, `README.md` (lines 245-307)
- Backend source: `positions.ts`, `allowedOriginCors.ts`, `app.ts`, `config.ts`, `services/storage.ts`, `volunteer.ts`, `server.ts`, `.env.example`, tests; baseline run 166/166
- Node probes this session: date slice vs Brussels conversion, origin check (16 cases), image regex (7 cases)

### Secondary (MEDIUM confidence)
- exceljs 4.4.0 `lib/utils/utils.js` `excelToDate` (unpkg)
- Cloudflare Pages preview deployments docs (alias and hash format)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. No new dependencies; versions read from package.json.
- Drive API behaviour: HIGH. Read from source; the live server was not probed (A10 checkbox storage in the mailbox.org editor stays assumed).
- Architecture/patterns: HIGH. Mirrors shipped positions code; regex and origin logic probed.
- Pitfalls: HIGH for the workbook-wide failure (code path read); MEDIUM for editor-behaviour items.

**Research date:** 2026-12-07
**Valid until:** 2027-01-06 (stable; re-check if the drive API changes `docx-read.ts` or `routes.ts`)
