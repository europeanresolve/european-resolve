# Feature Research

**Domain:** Impact-first activity feed and light campaign pages for a Brussels civil-society organisation supporting Ukraine (milestone v1.3 "Our work")
**Researched:** 2026-12-06
**Confidence:** MEDIUM. Feature patterns come from real Ukrainian foundation sites (KOLO, Tviy Krok, UNITED24) plus impact-reporting practice, cross-checked across several sources. Legal and OPSEC points come from secondary sources (Belgian law-firm commentary, a Brussels-region page citing the Belgian DPA, the Ukrainian Volunteer Service OPSEC guide, AFU Order No. 73 references). Get those checked by whoever owns privacy at European Resolve before treating them as rules.

## How real sites do it (summary of observed patterns)

| Pattern | Seen at | What it tells us |
|---------|---------|------------------|
| **Report card** = date, title that already contains the quantity ("5 mobile radios"), amount, one photo, 2–3 sentence description naming recipient and funder, front-line *direction* label (not an exact location). Paginated, no filters, no listing totals. | KOLO `koloua.com/en/reports` | The impact line *is* the title. One photo is enough. Location is coarse on purpose. Small orgs don't need filters. |
| **Project page** with status (Active/Completed), % collected and what's left, tabs: Report (narrative, photos, video), Description (the original appeal), Receipts (masked donor emails), Transfer acts (date, amount, scanned act, photo). | Tviy Krok `tviykrok.com.ua/en/projects/...` | Ukrainian donors expect **evidence** behind a delivery claim: who received it, a document, a photo. We don't hold money, so our evidence is a link to the beneficiary's report or act. |
| **Running "Total collected" counter** plus **periodic results posts** published as news items, itemised by category ("5,642 UAVs, 36 naval drones"), plus an audit statement. | UNITED24 | Campaign totals and dated update posts live side by side. That matches "option C" in the architecture note: every update is a feed item *and* counts toward the campaign. |
| **Tallies with units and scope** ("231 tons through 332 deliveries in 22 regions"), with "read their stories" links to beneficiary accounts. | Razom for Ukraine | Numbers need a unit and a scope. Narrative goes on the long-form page, not the card. |
| **Outputs vs outcomes, contribution not attribution.** Outputs (stations delivered, attendees) can be reported right away. Outcomes (policy change) come late and are rarely attributable to one actor. | Impact-measurement practice (Plinth, Penn CSP, Chronicle of Philanthropy) | Impact lines should state outputs as facts and outcomes with contribution wording ("brief sent to 3 MEPs", not "we changed EU policy"). Running totals need an "as of" date. |

## Feature Landscape

### Table Stakes (Users Expect These)

Visitors (donors, partners, journalists, MEP staff) assume these exist. Without them the page reads as a blog, not an accountability record.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Activity card: date + title + impact line** as the primary content | The impact line is the reason the feed replaces `/events`. Every comparable site leads with "what was delivered or achieved" | LOW | Impact line is one plain-text sentence with numbers and units. Make it **optional** in data but always shown when present: upcoming or soft-outcome items (roundtables) may have none yet. No em dash in UI strings (CLAUDE.md); staff copy is theirs, but the sheet guidance should say so too. |
| **Place, at a safe granularity** | Expected on every card (KOLO shows "Sumy direction") | LOW | Brussels and EU venues: city and venue. Ukraine deliveries: oblast or direction only, never village, coordinates or position. See GDPR/OPSEC below. |
| **One photo per card, with alt text and credit** | Every observed report card has one photo; it's also the `og:image` | MEDIUM | Columns `photo`, `photo_alt`, `photo_credit` (the existing `RawEvent` already has `thumbnail_url` + `image_credit`). Build-time resize through `sharp` like `events-server.ts`; re-encoding with sharp **strips EXIF/GPS by default**, which matters (see pitfalls). Missing alt text means no photo, rather than an inaccessible one. |
| **Activity type label** (event, advocacy, delivery, fundraising, …) | Lets readers tell a roundtable from a delivery at a glance | LOW | A short controlled vocabulary in a sheet column, shown as a text label. Not a filter in v1.3. |
| **Campaign chip linking to `/campaigns/<slug>`** on cards that belong to a campaign | Option C: updates are visible alone *and* point to their campaign | LOW | Unknown campaign slug: drop the chip, don't fail the build (graceful degradation convention). |
| **Reverse-chronological feed, pre-rendered, client refresh** | Same behaviour as today's `EventTimeline`; SEO and link previews | MEDIUM | Sort by activity date desc. Fetch failure keeps the pre-baked list (existing convention: API failures return empty, never throw). |
| **Upcoming items handled explicitly** | Today's `/events` shows future events; partners use it to find what's next | LOW | Decide: a small "Coming up" block above the feed (no impact line), or exclude future items. Recommend the small block: it keeps the `/events` → `/work` 301 honest for people who came looking for upcoming events. **Needs a decision in requirements.** |
| **Activity page `/work/<slug>`**: title, date, place, impact line, hero photo, Markdown body, partners, evidence links, campaign link, breadcrumbs | Shareable long-form "report" (Tviy Krok's Report tab, UNITED24 results posts) | MEDIUM | Body from `.docx` via drive API (`{ name, markdown }`). Breadcrumbs reuse `src/components/ui/Breadcrumbs.tsx`. A row with no body doc still gets a page built from the card fields (so every card can be linked). |
| **Link previews (OG/Twitter meta) per activity** | Shares to Facebook, LinkedIn and Telegram are the main distribution channel | LOW | `og:title` = title, `og:description` = impact line (fallback: first body paragraph), `og:image` = resized photo (absolute URL), `og:type=article`, `article:published_time`. Only pre-baked pages get previews; the 404-router pages don't (accepted tradeoff in the architecture note). |
| **Share links** (copy link, Telegram, Facebook, LinkedIn, X, email) | Expected on shareable updates; Tviy Krok has FB/Twitter/Telegram | LOW | The v1.0 share buttons no longer exist in `src/`, so this is new code. Use plain intent URLs (`https://t.me/share/url?url=…`) and `navigator.clipboard`, **no third-party SDKs** (SDKs set cookies, which would need a consent banner). |
| **Evidence/source link per activity** | Ukrainian donors expect proof (transfer acts, beneficiary reports, receipts); credibility is the Core Value | LOW | Columns `source_url` + `source_label` (e.g. "Hurkit delivery report", "Press release", "Brief (PDF)"). Since European Resolve never holds money, the evidence is usually the beneficiary's own publication. Show it as an outbound link with ↗ like `AccountabilityReport` does. |
| **Partners / co-organisers** | Every event and delivery here is co-organised (Embassy, Ukrainian Voices, Plast, Hurkit); partners check they are credited | LOW | Existing `RawEvent.organizers` shape `{ name, website?, role }` is the model. In a sheet, a simple `partners` cell like `Name|url; Name|url` parsed by the backend is enough. Reuse `groupOrganizersByRole()` if roles are kept. |
| **Campaign page `/campaigns/<slug>`: headline results + list of its activities** | UNITED24/Tviy Krok pattern: totals on top, dated updates below | MEDIUM | Results come from a **campaigns sheet typed by staff** (as decided), not summed from activity rows. Each stat has value, unit, label; plus an **"as of" date** and status (active/completed). Reuse the `AccountabilityReport` `<dl>` stat-card markup and CSS. |
| **Beneficiary block and money statement on campaign pages** | Donors need to know where money went and that the site never held it | LOW | "Donations went directly to <beneficiary>'s collection" + link. While a campaign is active, an outbound "Donate" link to the external collection is fine (v1.0 did this); no on-site payment. |
| **Run for Ukraine 2026 as the first campaign** | It's the only campaign with real results today | LOW | Seed from `eventDetails.postEvent.finalStats` (`raised: 6473`, `chargingStations: 8`, `participants: 248`) and the deployment-update bullets now in `closed.deploymentUpdateBullet1..5`. Link to the hub at `/events/2026-run-for-ukraine/` as the event archive (hub stays put this milestone). |
| **Draft/publish control in the sheet** | Staff edit live sheets; a half-written row must not appear on the site | LOW | A `published` column (or `status`), plus the backend mapping **only known columns** (the drive API exposes hidden sheets and columns too). Without it, the first edit-in-progress leaks. |
| **Semantic, accessible markup** | WCAG and the project's own accessibility conventions | LOW | Feed = `<ol>` of `<article>`, each with a heading containing the single link (whole-card click via CSS, not nested links). Dates in `<time datetime>`. Stats as `<dl>` (existing pattern). Type and campaign labels are text, not colour alone. No auto-playing anything. |
| **`/events` 301 → `/work`, nav "Our work", sitemap entries** | Stable URLs constraint | LOW | `public/_redirects` + `src/__tests__/legacy-links.test.ts`. No `/events/*` splat (it would catch the hub). Sitemap includes `/work/<slug>` and `/campaigns/<slug>`. |
| **Privacy page section on photos and published content** | GDPR: people shown on the site must be informed, with a way to object | LOW | Add to `/privacy`: what photos are published and why, legal basis, how to ask for removal (contact email), turnaround. This is the low-cost backstop for every consent edge case. |

### Differentiators (Competitive Advantage)

Not expected from a small NGO site, but cheap here and they strengthen "credible, transparent public face".

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Campaign delivery timeline** (batches over time: "Sep: 4 stations to units in Kharkiv oblast", "Nov: 4 more") | Shows money turning into things over weeks; addresses "impact arrives after the activity" | LOW | Falls out for free: the campaign page lists its activities in date order. Use chronological (oldest first) on the campaign page so it reads as a story, reverse on the feed. |
| **Raised vs delivered shown separately** | Most sites blur pledged, collected and spent. Separating "€6,473 raised" from "8 stations delivered" and "N still to be delivered" is unusually honest | LOW | Just stat cards in the campaigns sheet with clear labels. Note the currency: the jar was in UAH, totals shown in EUR. State the conversion basis once in the campaign copy. |
| **Impact-line writing guide in the sheet** (header note or a "Guide" tab) | Keeps lines consistent: number + unit + who/where + contribution wording | LOW | Zero code. E.g. "40 attendees, brief sent to 3 MEPs"; avoid "we changed policy". Biggest lever on perceived credibility. |
| **Homepage "Latest work" teaser** (2–3 newest cards) | Puts impact on the front door, matching the v1.1 mission-teaser pattern | LOW | Reuses the card component and pre-baked data. |
| **RSS/Atom feed at `/work/feed.xml`** | Journalists, partners and MEP staff follow orgs via feeds; also feeds newsletters | LOW | Generated at build from the same data (route handler with `dynamic = "force-static"` or a build script). Only pre-baked items; that's fine. |
| **Structured data (JSON-LD `Article` / `Event`)** | Better search snippets; Google shows dates and images | LOW | One `<script type="application/ld+json">` per activity page. |
| **"Last updated" on activity and campaign pages** | Signals a living record, not a stale press release | LOW | `updated` column; shown only when it differs from `date`. |
| **Publish gate for photos** (`photo_cleared` column; backend drops the photo unless set) | Turns the consent/OPSEC check into something enforced at the trust boundary instead of remembered | LOW | One filter in the backend mapper. Recommended, since a mistake here can't be undone once a page is shared. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Auto-summing campaign totals from activity rows** | "Single source of truth", no double entry | Mixed currencies (UAH jar vs EUR), partial deliveries, corrections and pledges vs received make sums wrong in public. A wrong total is worse than a stale one | Staff-typed totals in the campaigns sheet with an "as of" date (already decided). |
| **Animated count-up counters / big animated progress bars** | Looks "impact-y" on charity sites | Hurts `prefers-reduced-motion` users, screen readers can announce intermediate values, reads as marketing, and the static-HTML number is what previews and crawlers see anyway | Static stat cards (`<dl>`). Progress vs goal only for an *active* campaign with a real goal, using native `<progress>` with a visible text label ("€X of €Y"). |
| **Full translation of posts into en/fr/nl/de/uk** | The event hub is localised in 5 languages | 5× staff effort per post and 5 columns per field in the sheet; org pages are English-only; locale switching is client-side (`localStorage`), so pre-rendered HTML and link previews are English regardless | English content and UI chrome, consistent with org pages. Optional `lang` column so a post written in Ukrainian gets `lang="uk"` on its body (correct screen-reader pronunciation). Revisit per-locale routes only if org pages get localised. |
| **Embedded social posts (Facebook/Instagram/X/Telegram widgets) and plain YouTube embeds** | Staff already post updates on social media | Third-party embeds set tracking cookies, which requires a cookie-consent banner the site doesn't have today; they also break the static/no-JS rendering | Copy the photo + text into the sheet/doc; link out to the original post as a source. Video: thumbnail linking out, or `youtube-nocookie.com` behind click-to-load. |
| **Tag filters, search, faceted browsing** | Feels like a "proper" archive | Volume is tens of items per year; KOLO runs hundreds of reports without filters. Adds client state, URL params and empty-state handling for no reader benefit | Campaign pages are the grouping. Year headings in the feed if it grows long. Revisit past ~100 items. |
| **Infinite scroll** | Social-feed feel | Breaks footer access, keyboard and back-button position, and SEO | Plain list; simple pagination only when needed. |
| **Map of deliveries** | Visually striking | OPSEC: plotting where equipment went to units is exactly what the Ukrainian Volunteer Service guide says not to publish | Oblast/direction text label. |
| **Exact delivery locations, unit numbers, quantities per unit, handover dates near the front** | Specificity feels credible | Ukrainian OPSEC guidance: don't reveal locations, unit strength, equipment quantities and types; don't name a unit by both legal and informal names. Real practice varies (KOLO names brigades), but European Resolve is a foreign NGO with no press-officer relationship | Publish what the beneficiary or unit already published publicly, link to it as the source, and add a delay (publish after handover, not on the day). |
| **Donor walls / donor names on campaign pages** | v1.0 had a donor wall | Personal data with no ongoing need (data minimisation); donor identities live with the beneficiary's collection | Totals only. |
| **Live jar balance on campaign pages** | "Real-time transparency" | The backend was removed post-event; the R4U jar is closed; adds a dependency and a failure mode for a finished campaign | Staff-typed totals. Revisit for a future *active* campaign. |
| **Comments, reactions, "likes"** | Engagement | Moderation burden, personal data, spam | Share links; contact email. |
| **"€50 = 1 station" impact calculators** | Common on charity donate pages | Implies on-site giving and a unit price the org doesn't control; prices change | Plain copy in the campaign description if the beneficiary publishes a unit cost. |
| **Editing an old post to bolt on later results** | Keeps one item per story | Hides the update from the feed (nobody sees it), and silently rewrites a shared page | New activity row for each update, same campaign; campaign total updated. That is option C. |

## GDPR, consent and OPSEC details (feeds the photo/data requirements)

**Photos of people in Belgium/EU (events, roundtables, the run):**
- Publishing an identifiable photo online is processing under GDPR Art. 6, even when the photo was already public; the household exemption doesn't apply to a website (Loyens & Loeff commentary on Belgian DPA decisions).
- The Belgian DPA distinguishes **targeted** photos (person recognisable, portrait/close-up), which need consent stating uses, duration and channels, from **non-targeted** group/ambient shots, where prior information can suffice (reported by the Brussels region in a children context; the same distinction is widely applied to adults). Belgian image rights apply alongside GDPR.
- Consent can be withdrawn at any time, so there must be a removal route (privacy page + contact) and removal must actually work: a pre-baked page and its resized image disappear only after a rebuild, so a removal triggers a rebuild.
- Practical rule for staff: group/ambient event photos are OK with notice at the event (registration text / signage); close-ups of private individuals need their OK; no children unless a parent agreed in writing; MEPs, officials and speakers acting publicly are fine.

**Servicemembers and deliveries in Ukraine:**
- AFU Order No. 73 (2022, amended 2024 and 2025) governs media work at military sites; the Ukrainian Volunteer Service OPSEC guide (with the Riy foundation) says: no photos revealing locations, blur backgrounds, blur faces when the soldier asks, don't disclose equipment quantities, battalion locations, weapon types or unit strength.
- Recommended stricter default for a foreign NGO: **no recognisable faces of servicemembers or servicewomen** unless the beneficiary already published that exact photo; no chevrons or unit insignia readable unless already public; no landmarks or street signs; location at oblast/direction level; publish after the handover, not on the day.
- **Strip EXIF/GPS from every image.** Phone photos carry GPS coordinates; `.docx` files usually keep the original JPEG bytes. The build-time `sharp` re-encode strips metadata by default, but images served straight from the drive API `images` endpoint on the client-render path (fresh items before rebuild) would not be stripped. Either strip in the backend/drive API or don't show body images until the rebuild.
- Copy that refers to defenders uses both forms (`захисниць і захисників`), and English copy says "servicemen and servicewomen" or "defenders" (CLAUDE.md localisation rules).

**Data minimisation in the sheet:** the drive API exposes every column, hidden ones included. The backend maps only known columns (as `parsePositions` does), so internal notes and contact names never reach the site.

## Card and page field set (recommended sheet columns)

Activities sheet: `published`, `slug`, `date`, `updated`, `title`, `impact`, `type`, `place`, `campaign`, `photo`, `photo_alt`, `photo_credit`, `photo_cleared`, `body_doc`, `partners`, `source_url`, `source_label`, `lang`.

Campaigns sheet: `published`, `slug`, `title`, `status` (active/completed), `summary`, `stats` (e.g. `6473|EUR|raised; 8||charging stations delivered`, or a few fixed stat columns), `as_of`, `goal` (optional, active only), `beneficiary_name`, `beneficiary_url`, `donate_url` (active only), `hub_url`, `photo`, `photo_alt`.

Deliberately **not** columns: attendee names, donor names, exact coordinates, unit numbers as structured data, per-locale text.

The existing events-sheet fields `attendance_confirmed`, `organizers`, `announcement_url`, `image_credit` map onto `impact`, `partners`, `source_url`, `photo_credit` during migration. `notes`, `contacts`, `drive_url` stay internal.

## Feature Dependencies

```
Backend GET /activities, GET /campaigns  (copies GET /positions pattern)
    └──requires──> drive API sheet-as-JSON + known-column mapping
    └──requires──> published flag (no draft leaks)

/work feed (pre-baked + client refresh, like EventTimeline)
    └──requires──> GET /activities
    └──requires──> card component (impact line, photo, type, campaign chip)

/work/<slug> activity page
    └──requires──> drive API .docx → Markdown (+ sanitiser on client path)
    └──requires──> build-time image resize via sharp (EXIF strip, og:image)
    └──enhanced by──> share links, JSON-LD, RSS

/campaigns/<slug>
    └──requires──> GET /campaigns (staff-typed totals)
    └──requires──> activities' campaign column (timeline of updates)
    └──reuses──> AccountabilityReport stat-card markup, eventDetails.postEvent.finalStats (R4U seed)
    └──links to──> /events/2026-run-for-ukraine/ hub (unchanged this milestone)

Campaign chip on cards ──requires──> campaigns data (else dropped silently)
/events 301 → /work ──requires──> /work live with migrated rows
Privacy page photo section ──required before──> first photo of people goes live
Photo publish gate ──enhances──> privacy + OPSEC compliance
Fresh-item 404 router ──conflicts with──> EXIF stripping unless images are stripped server-side
Third-party embeds ──conflicts with──> no-cookie-banner site
```

### Dependency Notes

- **Campaign page requires the activities `campaign` column:** the update timeline is just activities filtered by campaign; build activities first.
- **Campaign totals do not depend on activity rows:** typed in the campaigns sheet, so the campaign phase doesn't block on migrating every activity.
- **Activity pages need images re-encoded:** the same `sharp` step gives `og:image`, thumbnails and metadata stripping. `sharp` is already a dependency and `events-server.ts` already does this.
- **`/events` redirect must come last:** only after `/work` shows the migrated rows, or the 301 sends people to an empty page.
- **Share buttons are new code:** the v1.0 fundraiser share component is gone from `src/`.

## MVP Definition

### Launch With (v1.3)

- [ ] Activities sheet + `GET /activities` with known-column mapping and `published` flag. Without it, drafts and internal notes leak.
- [ ] `/work` feed: impact-first cards (date, title, impact, type, place, photo with alt/credit, campaign chip), pre-baked + refresh. This is the core of the milestone.
- [ ] Upcoming-items decision implemented (recommend a small "Coming up" block). Keeps `/events` users served.
- [ ] `/work/<slug>` with body, partners, evidence link, OG meta, breadcrumbs, plain share links. Shareability is the reason for pages.
- [ ] `/campaigns/<slug>` with staff-typed stats, "as of" date, status, beneficiary + money statement, chronological update list; R4U 2026 as the first campaign. Option C.
- [ ] Image pipeline strips EXIF; OPSEC/consent rules written into the sheet guide; `/privacy` photo section with removal route. These can't be undone once shared.
- [ ] Nav "Our work", `/events` → `/work` 301, sitemap, migrated event rows.

### Add After Validation (v1.3.x)

- [ ] Homepage "Latest work" teaser, once the feed has 5+ items with impact lines.
- [ ] RSS feed, once a partner or newsletter asks, or alongside the teaser (cheap).
- [ ] `photo_cleared` publish gate, if the first months show photos slipping through without a check (recommend doing it up front; it's one filter).
- [ ] JSON-LD.

### Future Consideration (v2+)

- [ ] Moving the R4U hub under `/campaigns/run-for-ukraine-2026` with 301s (already deferred in the architecture note).
- [ ] Progress-vs-goal bar and live external balance for an *active* campaign. No active campaign needs it yet.
- [ ] Tag filters / search, past ~100 items.
- [ ] Localised org content and per-locale routes, only if org pages get localised.
- [ ] Generated share images with the impact line baked in (sharp composite), only if previews underperform.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Activities source + published flag | HIGH | MEDIUM | P1 |
| `/work` feed with impact cards | HIGH | MEDIUM | P1 |
| `/work/<slug>` + OG meta + share links | HIGH | MEDIUM | P1 |
| Evidence/source link + partners | HIGH | LOW | P1 |
| `/campaigns/<slug>` with typed totals + timeline | HIGH | MEDIUM | P1 |
| EXIF strip + OPSEC/consent guide + privacy section | HIGH | LOW | P1 |
| `/events` 301, nav, sitemap, migration | HIGH | LOW | P1 |
| Upcoming block | MEDIUM | LOW | P1 (decision) |
| Photo publish gate | MEDIUM | LOW | P2 |
| Homepage teaser | MEDIUM | LOW | P2 |
| RSS | LOW | LOW | P2 |
| JSON-LD | LOW | LOW | P3 |
| Filters/search | LOW | MEDIUM | P3 |
| Post translations | LOW | HIGH | Out |

## Competitor Feature Analysis

| Feature | KOLO (reports) | Tviy Krok (projects) | UNITED24 | Our Approach |
|---------|----------------|----------------------|----------|--------------|
| Impact line | Title with quantity ("5 mobile radios") + amount | Project title + "Collected 100%" | Itemised category totals in results posts | Dedicated `impact` field shown under the title; works for advocacy too |
| Location | Front-line direction label | Unit named in title/body | Category level | City for EU events; oblast/direction for Ukraine |
| Evidence | Photo + funder named | Receipts (masked), transfer acts with scans, photos, video | Audit by Deloitte, periodic reports | Link to beneficiary's report/act; we hold no money so no receipts |
| Campaign totals | Header "Raised ₴" for the subscription only | % collected, remaining | Running total counter | Staff-typed stats with "as of" date; raised and delivered shown separately |
| Filtering | None, pagination | Categories (Power, …) | Categories (5 areas) | None in v1.3; campaign pages as grouping |
| Languages | EN/UA | EN/UA | Many | English content; `lang` attribute for posts written in another language |

## Sources

- KOLO reports listing: https://koloua.com/en/reports?page=2 (fetched; MEDIUM)
- Tviy Krok project page: https://tviykrok.com.ua/en/projects/power/ups-154ombr (fetched; MEDIUM)
- UNITED24 impact/results posts: https://u24.gov.ua/impact-report, https://u24.gov.ua/news/fundraising-results-january-to-march-2026 (search summary; LOW–MEDIUM)
- Razom for Ukraine updates: https://razomforukraine.org/tag/razomhealth/page/4 (search summary; LOW)
- Ukrainian Volunteer Service OPSEC guide: https://volunteer.country/library/how-to-help-ukrainian-defenders (search summary; LOW–MEDIUM)
- AFU Order No. 73 (English, 2024): https://mil.gov.ua/content/files/Order%2073_2024_%20eng.pdf and 2025 amendments https://mod.gov.ua/assets/ORDER_73_with_changes_2025_1007cf3f62.pdf (located, not read in full; LOW)
- Loyens & Loeff on Belgian DPA photo decisions: https://lexgo.be/en/news-and-articles/7155-data-protection-summer-dive-processing-of-photographs-and-surveillance-video-s (fetched; MEDIUM)
- Brussels region on targeted vs non-targeted photos (Belgian DPA distinction): https://be.brussels/en/about-region/posting-photos-kids-online-its-not-harmless (search summary, page now 404; LOW)
- MDN progressbar role / native `<progress>`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/progressbar_role (HIGH for the a11y point)
- Plinth, common pitfalls in measuring impact (contribution vs attribution): https://www.plinth.org.uk/complete-guide/common-pitfalls-in-measuring-impact (LOW–MEDIUM)
- Codebase: `src/components/ui/AccountabilityReport.tsx`, `src/data/event.ts` (`postEvent.finalStats`), `src/lib/events.ts` (`RawEvent`), `src/lib/events-server.ts` (sharp thumbnails), `src/locales/index.ts` (client-side locale), `.planning/notes/work-feed-architecture.md`

---
*Feature research for: impact-first activity feed and light campaigns (European Resolve v1.3)*
*Researched: 2026-12-06*
