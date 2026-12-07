# Pitfalls Research

**Domain:** Impact-first "Our work" feed (Drive sheet + .docx content → static Next.js export on Cloudflare Pages, client refresh, nested 404 router, light campaigns) added to european-resolve.org
**Researched:** 2026-12-06
**Confidence:** HIGH for repo- and Cloudflare-specific items (verified against code and official docs); MEDIUM for link-preview limits and Next.js export edge cases (need a spike); MEDIUM for OPSEC/legal (verified in news and legal sources, not legal advice)

Phase names below are topics, since the v1.3 roadmap has no phases yet:
**[API]** backend activities/campaigns endpoints and sheet schema · **[FEED]** `/work` feed and build pipeline · **[PAGES]** `/work/<slug>` pages, Markdown, OG · **[ROUTER]** nested 404 router (spike first) · **[CAMP]** `/campaigns/<slug>` · **[CUTOVER]** nav, `_redirects`, sitemap, migration off Apps Script · **[REBUILD]** deploy hook · **[POLICY]** content/OPSEC/GDPR rules (must land before the first real post is published).

---

## Critical Pitfalls

### Pitfall 1: Two Markdown render paths, only one sanitised (XSS)

**What goes wrong:**
Pre-baked pages render Markdown at build; the 404 router renders the same Markdown in the browser. Teams sanitise one path (or neither, "it's our own doc"). A `.docx` hyperlink to `javascript:alert(1)`, a pasted `<img onerror>` that turndown keeps as raw HTML, or a `data:` URL reaches `dangerouslySetInnerHTML`. Most Markdown renderers (marked, markdown-it with `html: true`) pass raw HTML through by default.

**Why it happens:**
The doc is "trusted" because staff write it, but the Drive folder is shared with several people, documents get pasted from emails/web pages, and a compromised Drive account becomes stored XSS on the org's domain. The build path is server-only so it "feels" safe; the client path is added later in a hurry.

**How to avoid:**
- One function, one output: convert Markdown to HTML and sanitise it in exactly one place, used by both the build and the router. Simplest: the backend returns sanitised HTML (`body_html`) for an activity, so the frontend never bundles a Markdown parser or sanitiser. If rendering stays in the frontend, use a DOM-free pipeline that runs identically in Node and browser (remark → rehype → `rehype-sanitize`), not DOMPurify at build (needs jsdom) plus something else in the browser.
- Allow-list, not block-list: headings h2-h4, p, ul/ol/li, strong/em, a, blockquote, img. Links: `https:`/`mailto:` only, add `rel="noopener noreferrer"` on external. Images: only URLs the site itself serves (see Pitfall 6). Drop raw HTML entirely.
- Never render `notes`, `impact`, or titles from the sheet via `dangerouslySetInnerHTML`; React text nodes are safe. Validate URL columns (`link`, `image`) to `https:` at the backend. React 19 blocks `javascript:` hrefs, but do not rely on it for `src`, CSS, or future refactors.
- Test fixture: a .docx-derived Markdown string containing `<script>`, `<img src=x onerror=...>`, `[x](javascript:...)`, `[x](data:text/html,...)`, and assert the output contains none of them, run against the shared function.

**Warning signs:**
`dangerouslySetInnerHTML` anywhere in `src/` without a call to the shared sanitiser on the line above; a Markdown library imported in two places; snapshot tests only cover "nice" content.

**Phase to address:** [API] (sanitiser + fixtures), verified again in [ROUTER].

---

### Pitfall 2: Internal data leaking from the sheet or the document

**What goes wrong:**
- The drive API exposes **every sheet and column, hidden ones included** (README, "Names and exposure"). A backend that spreads the row (`{...row}`) or a frontend that filters drafts client-side ships internal notes, contact names, phone numbers, unit details, and draft rows in the public JSON. A client-side `status === "published"` filter still sends the drafts to every browser.
- In the `.docx`: mammoth leaves some `w:vanish` (hidden text) runs visible; editors' inline notes ("[check with commander N. before publishing]"), Word auto-generated alt text, and links to internal Drive shares all survive into Markdown. Comments and tracked deletions are not published (good), but that is the only protection.
- The by-slug endpoint used by the 404 router is the classic hole: `/activities/:slug` returns a draft because only the list endpoint filters on `published`.

**Why it happens:**
`positions.ts` already shows the right pattern (header map, explicit columns, `throw` on missing column), but a new parser gets written quickly with a spread, and the "hidden column = private" mental model from spreadsheets does not hold for this API.

**How to avoid:**
- Backend maps an explicit allow-list of columns into a typed DTO, exactly like `parsePositions`; unknown columns are ignored, required ones missing → 503 (existing pattern from commit 4046c30).
- `published` (or `status`) filtering happens in the backend, in one function shared by the list, by-slug, and campaign endpoints. Draft slug → 404, indistinguishable from a non-existent slug.
- Content lint at the backend, run on every docx conversion: flag (log + reject publish, or at least warn in build output) Markdown containing `TODO`, `[`…`]` editor brackets, email addresses, phone patterns, `drive.`/`mailbox.org` URLs, and the Ukrainian/English words for brigade/battalion/unit numbers (feeds Pitfall 9).
- Keep hidden text out of source docs: the authoring guide says "don't use hidden text; put internal notes in a separate doc". Do not trust w:vanish handling to be fixed upstream.
- Unit test: a fixture sheet with an extra hidden `internal_notes` column and a draft row; assert neither appears in any endpoint response.

**Warning signs:**
`...row` or `Object.assign({}, row)` in a parser; the JSON response has more keys than the TypeScript type; drafts visible in the Network tab.

**Phase to address:** [API], with the authoring rules in [POLICY].

---

### Pitfall 3: A failed build-time fetch silently publishes an empty (or truncated) feed

**What goes wrong:**
The existing `fetchRawEvents()` returns `[]` on timeout, non-200, or bad JSON (src/lib/events-server.ts). Copying that pattern for `/work` means a backend blip during a Cloudflare build (or a deploy-hook rebuild at 03:00) deploys a site with an empty `/work`, zero `/work/<slug>` pages, no campaign pages, and a sitemap without them. Every printed/shared `/work/<slug>` link then hits the 404 router (HTTP 404, no OG preview) until someone notices. With nightly rebuilds this can recur unattended.
Variants: the backend's `stale-if-error` hides a Drive outage (fine), but a sheet renamed or a header changed returns 503 → empty; a future paginated sheet response (`nextCursor` is always `null` today, but the shape exists) gets read as page one only.

**Why it happens:**
"Graceful degradation, API failures return empty arrays" is a project convention, written for the client refresh where it is correct. At build time the right behaviour is the opposite: no data must mean no deploy, because the previous deploy is still live and correct.

**How to avoid:**
- Split the policies: build-time fetch **throws** (fails `next build`, Cloudflare keeps the last good deployment); client refresh keeps the "return `[]`, keep pre-baked items" behaviour (the current `EventTimeline` only replaces state when `fresh.length > 0`; keep that).
- Add a floor check at build: fail if activity count < N (e.g. last known count minus a small margin, or simply `>= 1`), and assert `nextCursor === null` (or follow it) so truncation fails loudly.
- Note: with `output: "export"`, a dynamic route whose `generateStaticParams()` returns `[]` may itself error ("missing generateStaticParams"). Verify on Next 16; if true it is a useful accidental guard, but do not rely on it, add the explicit check.
- The backend must be reachable from Cloudflare's build environment (public URL, no IP allow-list that excludes CF build runners); test from a preview build, not just locally.

**Warning signs:**
Build logs show 0 activities and the build still succeeds; `out/work/` contains only `404.html`; deploy succeeded but sitemap shrank.

**Phase to address:** [FEED] (fail-closed build fetch), re-checked in [REBUILD] since unattended builds make it worse.

---

### Pitfall 4: `_redirects` rules that shadow real pages or miss the trailing slash

**What goes wrong:**
- Cloudflare: "Redirects are always followed, regardless of whether or not an asset matches." A `/events/*` splat catches the Run for Ukraine hub `/events/2026-run-for-ukraine/...` and the target of `/r4u/:slug` (printed links). A `/work/* → /work#:splat` redirect or a `/work/* /work/shell 200` rewrite shadows every pre-baked `/work/<slug>` page. 200-proxy rewrites have the same "always applied" semantics, so they are not a loophole.
- Trailing slash: this repo already shipped `/team/<slug>` without `/team/<slug>/` and production returned 404 (Phase 11, commit 75af3e0, fixed in 8c5259c). A single `/events /work 301` line leaves `/events/` broken. The `www.` form of printed URLs was also recorded as broken; `_redirects` cannot do domain-level redirects, so `www` must be handled in Cloudflare (Bulk Redirects or a DNS/redirect rule).
- Old links like `/events#2026-08-23`: fragments never reach the server; the browser re-applies the fragment to `/work`, where no such anchor exists. Harmless, but decide whether `/work` items keep date anchors.
- 301s are cached by browsers indefinitely. Because every push to `main` deploys production, a wrong 301 is live immediately and sticks in visitors' caches after you fix it.
- Rule hygiene: Cloudflare says static redirects should come before dynamic ones, and the top-most rule wins for a duplicate source. Limit 2,000 static + 100 dynamic.

**Why it happens:**
Splats look tidy; `_redirects` matching is literal about the trailing slash; and the hub's position under `/events/` is a historical accident that makes "move the whole section" wrong.

**How to avoid:**
- Exactly two new lines for v1.3: `/events /work 301` and `/events/ /work 301`. No `/events/*`, no `/work/*`.
- Extend the existing `_redirects` guard test (commit 218c814) to: forbid any `*` or `:splat` rule whose source starts with `/events/` or `/work/`; require every non-root static source to have its trailing-slash twin; require the `/r4u/:slug` and all `/team/...` lines to remain.
- Run the Phase 11 curl matrix against a **preview** deployment before merging: `/events`, `/events/`, `/events/2026-run-for-ukraine/`, `/r4u/<real-slug>`, `/work`, `/work/`, `/work/<built-slug>`, `/work/<built-slug>/`, `/work/not-built`, `/campaigns/<slug>`, `/campaigns/<slug>/`, plus all team URLs. Check status and `Location`.
- Keep `src/app/events/2026-run-for-ukraine/` untouched when deleting `src/app/events/page.tsx`.

**Warning signs:**
Any new `*` in `public/_redirects`; a curl matrix with only slash-less URLs; the hub returns `301 Location: /work`.

**Phase to address:** [CUTOVER]; the "no splat on /work" rule also constrains [ROUTER].

---

### Pitfall 5: The nested 404 router misbehaves (or is not even emitted)

**What goes wrong:**
- Next.js static export only emits a root `out/404.html` from `not-found.tsx`. A nested `app/work/not-found.tsx` does **not** produce `out/work/404.html`. A route at `app/work/404/page.tsx` may, but Next might reserve the segment (open spike: `.planning/todos/pending/work-404-router-spike.md`).
- Cloudflare serves the nearest `404.html` up the tree with HTTP 404 (verified in Pages docs). So the router also receives `/work/foo/bar`, `/work/foo.png`, `/work/foo/`, `/work/%2e%2e`, and typos. A naive router fetches the backend with the raw path (`/activities/foo/bar`, path traversal into other backend routes) or renders "loading" forever for asset requests.
- If built as a real route, `/work/404` is also a normal page answering **200**: it must be `noindex` and out of the sitemap, or Google indexes a "not found" page.
- SEO/link previews: fresh items answer HTTP 404 until the rebuild. Crawlers (Google, Facebook, LinkedIn, Telegram) see 404 and the generic 404 HTML. They do not run the client fetch. A post shared in the gap gets no preview, and Facebook/LinkedIn cache that failed scrape (see Pitfall 7).
- A root `404.html` disables Cloudflare's SPA fallback to `index.html`; good, keep the root one so non-`/work` typos stay real 404s.
- Hydration: the router page is pre-rendered as "not found"; if it renders the not-found message server-side and then swaps, users see a flash of "not found" before the item. Render a neutral loading state first.

**Why it happens:**
The pattern is unusual (most static sites use a SPA fallback), and the failure is invisible in `next dev`, where every route is served dynamically.

**How to avoid:**
- Do the spike on a Cloudflare preview before planning [ROUTER]. If Next reserves `404`, fall back to a postbuild `cp out/work-router.html out/work/404.html`.
- Router accepts exactly one path segment matching the backend's slug regex (e.g. `^[a-z0-9]+(?:-[a-z0-9]+)*$`), strips one trailing slash, `encodeURIComponent`s it, and shows "not found" for anything else without fetching. Backend validates the same regex.
- Set `document.title`, and render a `<meta name="robots" content="noindex">` on the router page; real pages carry canonical URLs.
- Document the tradeoff for editors: "do not share a link until the rebuild has run" (or trigger the rebuild on publish, see [REBUILD]).

**Warning signs:**
`curl -I https://<preview>/work/not-built` returns the root 404 page instead of the router; `/work/404` in the sitemap; Network tab shows requests like `/activities/foo%2Fbar`.

**Phase to address:** [ROUTER] (spike is a prerequisite for planning it).

---

### Pitfall 6: Document images: exposing the storage API, EXIF location data, and unstable URLs

**What goes wrong:**
- Docx images are served by the drive API at `/v1/{mount}/file.docx/images/{n}.{ext}`. Linking them directly from pages exposes the storage API to browsers (the v1.2 decision says it must never be) and makes every visitor's page view depend on the self-hosted API.
- Word usually keeps the original image bytes, so phone photos pasted into a .docx can carry **EXIF GPS coordinates**, device serials and timestamps. Served as-is, that is a location leak (critical for Pitfall 9).
- `{n}` is positional. An editor reorders images in the doc → cached pages show the wrong photo under the wrong caption.
- Re-encoding with sharp strips metadata by default, but also drops the EXIF orientation, so photos come out sideways unless `.rotate()` is called first.

**How to avoid:**
- At build: download each image through the backend, `sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg/webp()` (metadata stripped by default; never call `keepMetadata()`/`withMetadata()`), write to `public/work/<slug>/<content-hash>.jpg`, and rewrite the Markdown image URLs. Same pattern as the existing thumbnail pipeline, but keyed by slug + hash, not by date (the current `public/events/${date}.jpg` collides when two items share a date).
- For the router's fresh items: the backend proxies images and strips metadata too (sharp in the backend), or the router shows text only until the rebuild. Text-only is the lazier and safer option.
- A test that reads an output image and asserts no EXIF GPS block.

**Phase to address:** [PAGES] (build pipeline), [API] if the backend proxies images.

---

### Pitfall 7: Link previews that never show (or show stale/wrong content)

**What goes wrong:**
- Relative `og:image` URLs: Next resolves relative metadata URLs against `metadataBase`; without it, it falls back to a localhost/deployment URL and warns, and the static HTML ships unusable URLs. The repo currently hardcodes `BASE_URL` per layout instead of setting `metadataBase` once.
- Images that are too heavy or the wrong shape: Facebook/LinkedIn want ~1200×630 (1.91:1); WhatsApp's own docs say under 600 KB, community reports say previews are unreliable above ~300 KB. Images behind the backend or Drive, non-HTTPS, or lacking `og:image:width/height` often fail on the first share (Facebook renders the large card only once it has the dimensions).
- Caches: Facebook and LinkedIn cache a scrape for days to weeks; Telegram caches too. A link shared while it was still a router 404, or before the OG image was fixed, keeps the bad preview until someone forces a re-scrape (Meta Sharing Debugger, LinkedIn Post Inspector, Telegram @WebpageBot).
- Title/description pulled from the doc may contain Markdown syntax or be 2,000 characters long.

**How to avoid:**
- Set `metadataBase: new URL("https://european-resolve.org")` in the root layout; per-activity `generateMetadata` sets absolute `openGraph.url` (canonical, no trailing slash, matching how Cloudflare serves `/work/<slug>`), `og:image` with width/height, `twitter:card = summary_large_image`.
- Generate one OG image per activity at build with sharp: 1200×630 cover crop of the hero image, JPEG quality ~80, assert < 300 KB; fall back to a site-wide default image.
- Description: the impact line (plain text, ≤ 200 chars), never raw Markdown.
- Editor runbook: after publishing, wait for the rebuild, then paste the URL into the Sharing Debugger before posting.
- Test: for every built `out/work/*.html`, parse `og:image`, assert it starts with `https://european-resolve.org/` and the file exists in `out/`.

**Phase to address:** [PAGES]; runbook in [REBUILD].

---

### Pitfall 8: Slugs change and shared links break

**What goes wrong:**
Slugs derived from titles change when someone fixes a typo or translates the title; Ukrainian titles transliterate inconsistently; two items get the same slug and one silently disappears (or the build errors); a slug like `404`, `index`, or one with uppercase/Cyrillic/NFD characters breaks routing (the drive API already refuses non-NFC filenames). Each break is a dead link in social posts and printed materials, which the "stable public URLs" constraint forbids.

**How to avoid:**
- Explicit `slug` column, required, validated in the backend (regex above, reserved words rejected, uniqueness checked across the sheet → 503/fail build on duplicates). Never derive it from the title at runtime.
- Treat a published slug as immutable. Add an optional `previous_slugs` column; at build, generate `/work/<old> /work/<new> 301` and `/work/<old>/ ...` lines appended after the hand-written `public/_redirects` content (postbuild write to `out/_redirects`; never overwrite the hand rules, which say "never delete these lines").
- Removing an item: do not reuse its slug later.

**Phase to address:** [API] (validation), [PAGES]/[CUTOVER] (generated redirects).

---

### Pitfall 9: Publishing information about servicemembers and deliveries (OPSEC)

**What goes wrong:**
Impact lines like "4 stations delivered to units in Y" plus a photo of soldiers with the station can reveal unit identity (chevrons, unit numbers on vehicles/boxes), faces, location (landmarks, signage, terrain, EXIF GPS), and timing (posting date ≈ delivery date). Ukraine's Criminal Code Art. 114-2 (since March 2022) criminalises unauthorised dissemination of information on the location/movement of the Defence Forces **and the transfer of foreign military aid** during martial law; the SBU reported 75 convictions in 2026 for photos/videos showing deployments. A Belgian NGO is not directly prosecuted there, but the beneficiary, the unit, and the people in the photo bear the risk, and the photos are also personal data under GDPR.

**Why it happens:**
The feed is designed to show concrete impact, and the most compelling material (thank-you photos from units) is the most sensitive. Beneficiaries (Hurkit) and units sometimes share photos in chats without clearance.

**How to avoid:**
- [POLICY] written before the first post, enforced by a checklist column in the sheet (`opsec_checked_by`), required by the backend for publish:
  - Name units generically ("units of the Defence Forces"), never brigade/battalion numbers plus region plus date together. Regions at oblast level at most, never towns near the front.
  - Only photos the beneficiary or unit's press service has cleared for publication; prefer their already-published photos and link to them.
  - Blur or crop faces of servicemembers unless they consented to be shown; remove chevrons, call signs, vehicle numbers, signage, recognisable landmarks.
  - Delay: publish deliveries days or weeks after the fact; do not let the activity date equal the handover date if that is sensitive (use "December 2026").
  - Strip EXIF (Pitfall 6) on every image path.
- Use both genders when referring to defenders collectively (`захисниць і захисників`) per CLAUDE.md.
- A fast takedown path (see Recovery): unpublish in the sheet, trigger rebuild, purge caches.

**Warning signs:**
Impact line contains a number followed by "brigade/бригада/батальйон/ОМБр"; photos arrive via messenger forwards; the activity date and a named village appear together.

**Phase to address:** [POLICY] (before any real content), lint in [API].

---

### Pitfall 10: Campaign totals double counted or mixed

**What goes wrong:**
Activities are "a story that keeps getting updates". If the campaign summary sums numbers parsed from activity impact lines: cumulative updates ("€12k raised so far", then "€15k raised") get added to 27k; the same stations appear in "delivered" and "pledged"; UAH from the Monobank jar and EUR from elsewhere get summed; one activity tagged to two campaigns counts twice. Inflated totals are a credibility failure for an org whose core value is transparency, and donors notice.

**How to avoid:**
- The architecture note already says results come from a campaigns sheet: make that the **only** source of totals. Campaign row: `metric`, `value`, `unit/currency`, `as_of` date, `source` (e.g. "Monobank jar balance, 2026-09-01"). Never sum activity impact lines; they are free text.
- Show the `as_of` date and currency on the page ("₴X raised as of 1 Sep 2026"); convert currencies only with a stated rate and date, or don't.
- One `campaign` value per activity (single column, not a list) for v1.3.
- Unit test: campaign page renders the campaigns-sheet values verbatim even when activities contain numbers.

**Phase to address:** [CAMP] (schema in [API]).

---

### Pitfall 11: Sheet dates and numbers parsed wrongly

**What goes wrong:**
Verified in the drive API (`src/content/xlsx-read.ts`): date cells come back as `YYYY-MM-DD` when the format has no time, otherwise as `toISOString()` with a `Z`. Excel dates have no timezone, so a Brussels "19:00" is emitted as `19:00Z` and displays as 20:00 (21:00 in summer) in Belgium. Dates typed as text ("05/12/2026") stay strings, ambiguous DD/MM vs MM/DD. Currency/percent-formatted numbers arrive as raw numbers (no symbol, `0.25` for 25%). Hyperlink cells return the **display text, not the URL**. Merged cells are `null` except the first. Formula errors arrive as strings like `#REF!`.
On the frontend: the build runs in UTC, browsers do not; `toLocaleDateString()` without `timeZone` can render a different day on the server and client (hydration mismatch) near midnight; the existing `new Date(iso + "T00:00:00")` breaks when given a full ISO string; mixed string/date values break sorting.

**How to avoid:**
- Activity `date` column is date-only (format the column as a date without time). Backend accepts only `YYYY-MM-DD` (reuse `isValidDateOnly` from positions.ts) or a full ISO it truncates deliberately; anything else → row rejected and logged, not silently dropped.
- Format dates with `Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", ... })` everywhere (or treat date-only strings as UTC on both sides); never bare `toLocaleDateString()`.
- Money and counts: separate numeric `value` and text `unit` columns, never formatted cells.
- URL columns hold plain text URLs, not Ctrl+K hyperlinks; backend validates `https://`.

**Phase to address:** [API].

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Reuse `fetchRawEvents` "return [] on error" for the build | No new code | Empty feed deploys silently (Pitfall 3) | Never at build time; fine for client refresh |
| Render Markdown in the browser with a second library | Fresh items look like built ones | Two sanitisers to keep in sync, bigger bundle | Never; share one function or ship HTML from the backend |
| Fresh items text-only in the router (no images) | No image proxy in the backend | Fresh posts look plainer for a day | Acceptable for v1.3 (lazy and safer) |
| Hotlink drive API image URLs | No build image step | Exposes storage API, keeps EXIF, positional URLs | Never |
| Title-derived slugs | One less column | Broken shared links on every title edit | Never |
| Keep the Apps Script events API running after cutover | Instant rollback | Two sources of truth drift | Only until the migrated `/work` passes the curl matrix, then retire |
| Hardcode per-layout `BASE_URL` instead of `metadataBase` | Matches existing code | Every new page can forget it | Acceptable if a test checks all `og:image` URLs are absolute |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| drive API sheets | Spreading rows; trusting hidden columns are private | Explicit column allow-list (as `parsePositions`) |
| drive API sheets | Ignoring `nextCursor` | Assert `null` or follow it (always `null` today) |
| drive API sheets | Assuming a Drive outage returns an error | `stale-if-error` may serve the last good payload, including items you just unpublished; account for cache TTL in takedowns |
| drive API docx | Trusting mammoth to hide `w:vanish` text | No hidden text in source docs; content lint |
| drive API files | macOS NFD filenames | API refuses non-NFC names (404); tell editors to rename, have the backend log which file failed |
| Backend CORS | Allow-list has only production origin | Client refresh and the router silently fail on `*.pages.dev` previews; decide whether previews are allowed |
| Cloudflare Pages build | Backend reachable only from home network/VPN | Build fetch must hit a public HTTPS URL; test from a preview build |
| Cloudflare deploy hook | Hook URL in `NEXT_PUBLIC_*`, client JS, a public repo, or a GitHub issue | Secret in backend env or GitHub Actions secret only; rotate by deleting/recreating the hook |
| GitHub Actions cron (if used for nightly) | Assume it runs on time forever | Scheduled workflows are delayed under load and disabled after 60 days without repo activity on public repos; prefer the backend's own scheduler if it already runs 24/7 |
| Apps Script events sheet | Migrate rows by copy-paste | Script the export, diff counts, keep `date`, `organizers`, announcement URLs, and thumbnails; map `/events/2026-run-for-ukraine/` announcement links intact |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| One docx conversion per activity per build, sequentially | Builds slow, backend/Drive hammered | Backend caches per file version already; fetch with small concurrency (e.g. 4) and a timeout | ~50+ activities |
| Rebuild on every publish click | Free plan: 500 builds/month, **1 concurrent build**, queue backs up | Debounce in the backend (e.g. at most one hook call per 10 minutes, coalesce) | Several editors publishing in a burst |
| Markdown + sanitiser in the router bundle | `/work` 404 page JS grows by tens of KB | Backend returns sanitised HTML | Immediately on mobile |
| Full-size photos in pages | Slow LCP, large `out/` | sharp resize at build; Pages limit 25 MiB per file, 20,000 files | Large phone photos |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Deploy hook triggerable from the browser ("Publish" button calling the hook directly) | Anyone can burn the 500 builds/month and block real deploys | Publish button calls the backend, behind auth; backend calls the hook with debounce and rate limit |
| Public, unauthenticated "rebuild" backend endpoint | Same quota exhaustion via the backend | Auth (shared secret header for cron, staff login for the button), rate limit, log caller |
| By-slug endpoint without the published filter | Drafts readable by guessing slugs | Shared `isPublished` filter for all endpoints |
| Slug passed raw into backend fetch path | Path traversal into other backend routes | Regex validate in router and backend; `encodeURIComponent` |
| Unsanitised docx HTML | Stored XSS on the org domain | Pitfall 1 |
| EXIF in served images | Location of units/people leaked | Pitfall 6 |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Client refresh replaces the pre-baked list with a different order/shape | Layout jump, items flicker | Same sort and DTO on both paths; replace only when fetch succeeds with ≥1 item (current `EventTimeline` rule) |
| Router flashes "not found" before the fetched item | Looks broken | Neutral loading state first, "not found" only after a 404 from the backend |
| Body H1 from the docx duplicates the page H1 | Bad heading outline, screen readers confused | Demote headings by one level in the shared renderer |
| Ukrainian body text inside an English page without `lang="uk"` | Screen readers mispronounce | `lang` column per activity, set on the `<article>` |
| Em dashes and formal `ви` in doc-authored copy | Violates CLAUDE.md copy rules; reads as AI text | Content lint warns on `—` and on `ваш/ваша/ваше/ваші` in Ukrainian bodies; editors fix in the doc |
| "Our work" page that only shows dated events after migration | Defeats the impact-first goal | Migration decides per row whether there is a real impact line; no fake numbers |

## "Looks Done But Isn't" Checklist

- [ ] **Build fetch:** stopping the backend makes `next build` fail, not deploy an empty `/work`.
- [ ] **Sanitiser:** XSS fixture strings stripped by the single shared function used by build and router.
- [ ] **Leak test:** hidden `internal_notes` column and a draft row absent from list, by-slug, and campaign responses.
- [ ] **Redirects:** curl matrix on a preview: `/events`, `/events/` → 301 `/work`; hub, `/r4u/<slug>`, all `/team/...` unchanged; `/work/<built>` 200; `/work/<built>/` normalised; `/work/not-built` 404 with router HTML.
- [ ] **Router:** `out/work/404.html` exists; `/work/a/b` shows "not found" without a backend request; `/work/404` (if a real route) is noindex and not in sitemap.
- [ ] **OG:** every `out/work/*.html` and `out/campaigns/*.html` has absolute `og:image` that exists in `out/`, ≤ 300 KB, 1200×630; Sharing Debugger shows the card for one real URL.
- [ ] **Images:** no EXIF GPS in any `out/**/*.jpg`; orientation correct.
- [ ] **Dates:** an item dated the 1st renders as the 1st in Brussels and in a UTC-10 browser; no hydration warnings.
- [ ] **Campaign:** totals equal campaigns-sheet values, with currency and as-of date.
- [ ] **Sitemap:** includes `/work`, built `/work/<slug>`, `/campaigns/<slug>`; no `/events` page entry; hub still listed.
- [ ] **Deploy hook:** secret not present in `out/`, the repo, or client bundles (`grep -r deploy_hooks out/ src/` empty).
- [ ] **Policy:** OPSEC checklist column enforced by the backend before an item is public.
- [ ] **Migration:** activity count after migration equals event-sheet row count (minus rows deliberately dropped, listed).

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Sensitive item published (OPSEC/GDPR) | MEDIUM | Unpublish row → trigger deploy hook → wait for build → verify `/work/<slug>` 404 and backend 404 → purge Cloudflare cache if `_headers` added caching → request removal of cached previews (re-scrape in Sharing Debugger after takedown) → Google Search Console removal → note drive API `stale-if-error`/cache TTL may delay backend takedown; document the max delay |
| Empty feed deployed | LOW | Cloudflare dashboard: roll back to previous deployment; then fix fail-closed build |
| Wrong 301 shipped | MEDIUM | Fix rule immediately; visitors' browsers keep the cached 301; if critical, add a reverse redirect from the wrong target |
| Slug changed after sharing | LOW | Add old slug to `previous_slugs` → generated 301 |
| Deploy hook leaked | LOW | Delete hook in Cloudflare, create new, update secret in backend/CI |
| Inflated campaign total | MEDIUM (credibility) | Correct campaigns sheet, rebuild, add a visible "corrected on" note |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1 XSS via Markdown | [API] + [ROUTER] | Fixture test on the shared sanitiser; grep for `dangerouslySetInnerHTML` |
| 2 Sheet/doc leaks | [API] + [POLICY] | Hidden column + draft fixture test on all endpoints |
| 3 Empty feed on failed fetch | [FEED] + [REBUILD] | Build with backend down fails |
| 4 `_redirects` splat/slash | [CUTOVER] | Extended guard test + preview curl matrix |
| 5 Nested 404 router | [ROUTER] (spike first) | Preview curl + browser check |
| 6 Images: API exposure, EXIF, positional URLs | [PAGES] | EXIF check on `out/`; no drive API host in HTML |
| 7 Link previews | [PAGES] + [REBUILD] runbook | OG test + Sharing Debugger |
| 8 Slug changes | [API] + [CUTOVER] | Duplicate/invalid slug fails build; generated 301 present |
| 9 OPSEC | [POLICY] before first publish; lint in [API] | Backend refuses publish without checklist column |
| 10 Campaign double counting | [CAMP] | Totals come only from campaigns sheet (test) |
| 11 Dates/numbers | [API] | Parser tests with datetime, text date, hyperlink, merged cells |
| Deploy hook abuse | [REBUILD] | Secret scan of `out/`; debounce test |
| Migration off Apps Script | [CUTOVER] | Row count diff, thumbnails present, hub announcement links intact |

**Ordering implications:** [POLICY] and [API] (schema, allow-list, sanitiser, slug and date validation) come first because every other phase consumes their DTOs. The [ROUTER] spike should run before [PAGES] is planned, since its outcome (route vs postbuild copy) affects the page layout. [CUTOVER] goes last, after `/work` is proven on a preview, because every push to `main` deploys and 301s are sticky.

## Sources

- Repo: `src/lib/events-server.ts` (returns `[]` on failure; thumbnails keyed by date), `src/components/.../EventTimeline.tsx` (replaces only when `fresh.length > 0`), `backend/src/positions.ts` (header allow-list, `isValidDateOnly`), `public/_redirects`, commits 75af3e0 / 8c5259c (trailing-slash 404 on `/team/<slug>/`), 218c814 (redirects guard test), 4046c30 (503 on unreadable sheet). HIGH.
- mailbox-org-drive-rest-api `README.md` ("Names and exposure", content endpoints, `stale-if-error`, NFC names) and `src/content/xlsx-read.ts` (date, hyperlink, merged, formula handling; `nextCursor: null`). HIGH.
- `.planning/notes/work-feed-architecture.md`, `.planning/todos/pending/work-404-router-spike.md`. HIGH.
- [Cloudflare Pages: Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/) (nearest 404.html with 404 status, root 404 disables SPA fallback, `.html` → extensionless redirects). HIGH.
- [Cloudflare Pages: Redirects](https://developers.cloudflare.com/pages/configuration/redirects/) (always applied even if asset exists, top-most wins, static before dynamic, limits, no domain-level redirects, fragments not evaluated). HIGH.
- [Cloudflare Pages: Deploy hooks](https://developers.cloudflare.com/pages/configuration/deploy-hooks/) (no auth, treat URL as secret, revoke by delete/recreate). HIGH.
- [Cloudflare Pages: Limits](https://developers.cloudflare.com/pages/platform/limits/) (500 builds/month, 1 concurrent build on Free, 20 min timeout, 25 MiB file, 20,000 files). HIGH.
- [Meta WhatsApp link previews](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/) (og:image < 600 KB, ≥ 300 px wide); community reports of a ~300 KB practical limit ([Wix](https://support.wix.com/en/article/request-show-preview-image-of-a-blog-post-on-whatsapp), [Shopify community](https://community.shopify.com/t/shared-rich-link-on-whatsapp-doesnt-show-og-image/221251)). MEDIUM.
- Ukraine Criminal Code Art. 114-2 and enforcement: [Interfax-Ukraine](https://en.interfax.com.ua/news/general/1222703.html), [Prikhodko & Partners](https://prikhodko.com.ua/en/services/criminal-law/military-information-disclosure-lawyer/), [Censor.net on 75 convictions in 2026](https://censor.net/en/news/4029235/since-the-start-of-the-year-75-people-have-been-sentenced-for-filming-air-defence-systems). MEDIUM (verify current statutory text; not legal advice).
- Training knowledge, not re-verified this session: sharp strips metadata by default and needs `.rotate()` for orientation; Next.js `metadataBase` fallback behaviour; `generateStaticParams` returning `[]` under `output: "export"`; Facebook/LinkedIn preview cache durations; GitHub Actions cron disablement after 60 days. LOW-MEDIUM, verify in the relevant phase.

---
*Pitfalls research for: v1.3 Our work (workstream feed)*
*Researched: 2026-12-06*
