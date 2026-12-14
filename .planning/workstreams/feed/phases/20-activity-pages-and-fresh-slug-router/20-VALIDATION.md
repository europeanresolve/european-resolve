---
phase: "20"
slug: "activity-pages-and-fresh-slug-router"
status: draft
nyquist_compliant: true
wave_0_complete: false
created: "2026-12-14"
planned: "2026-12-14"
---

# Phase 20 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.5, jsdom 29.1.1, @testing-library/react 16.3.2 |
| **Config file** | `vitest.config.ts` (jsdom, `@` alias, `src/**/*.test.{ts,tsx}`) |
| **Quick run command** | `npx vitest run src/__tests__/<file>` |
| **Full suite command** | `npm test && npm run lint && npm run typecheck` |
| **Build proof** | `node scripts/work-build-smoke.mjs pass`, `... fail` and `... fail-slug` |
| **Estimated runtime** | ~60 seconds (suite), a few minutes for the three build modes |

---

## Sampling Rate

- **After every task commit:** Run the single vitest file(s) the task touches, plus `npm run typecheck` when types change
- **After every plan wave:** Run `npm test && npm run lint && npm run typecheck` (the build smoke runs only in plans 20-02 and 20-10: it removes `.next` and `out`, so it never runs beside a parallel plan)
- **Before `/gsd-verify-work`:** Full suite green; build smoke `pass`, `fail` and `fail-slug` all PASS
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

Task IDs are `20-<plan>-T<task>`. Plans are TDD: each task's RED step creates or extends the test file named, so "File Exists" means the file exists before GREEN.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 20-01-T1 | 01 | 1 | ACTP-01 | T-20-02 | Only the eight public fields are held; 404, 503 and network errors fail the build | unit | `npx vitest run src/__tests__/work-build.test.ts` | ✅ extend | ⬜ pending |
| 20-01-T2 | 01 | 1 | ACTP-03 | T-20-01 | Only one lowercase slug segment is routable; a rejected slug never reaches the network | unit | `npx vitest run src/__tests__/work-lib.test.ts` | ✅ extend | ⬜ pending |
| 20-01-T3 | 01 | 1 | ACTP-03 | T-20-03 | Every non-404 failure and wrong-slug answer is unavailable; one isVisible rule | unit | `npx vitest run src/__tests__/work-lib.test.ts src/__tests__/work-build.test.ts` | ✅ extend | ⬜ pending |
| 20-02-T1 | 02 | 1 | ACTP-03 | T-20-06 | Fallback exports as out/work/404.html with noindex; future-dated slug has no page | build smoke | `node scripts/work-build-smoke.mjs pass` | ✅ extend | ⬜ pending |
| 20-02-T2 | 02 | 1 | ACTP-03 | T-20-05 | Cloudflare serves work/404.html with HTTP 404 for an unbuilt slug; built pages unaffected (checkpoint, no automated command) | manual preview | curl matrix in 20-02 Task 2 | n/a | ⬜ pending |
| 20-03-T1 | 03 | 1 | ACTP-04 | T-20-08 | One Markdown policy; a javascript: link renders as text | unit | `npx vitest run src/__tests__/activity-body.test.tsx src/__tests__/VolunteerClient.test.tsx` | ❌ W0 | ⬜ pending |
| 20-03-T2 | 03 | 1 | ACTP-04 | T-20-08, T-20-09 | XSS fixtures inert, headings remapped, build equals browser | unit | `npx vitest run src/__tests__/activity-body.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-03-T3 | 03 | 1 | ACTP-04 | T-20-10 | Table scroll region, token-only styles | unit (CSS contract) | `npx vitest run src/__tests__/activity-body.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-04-T1 | 04 | 1 | ACTP-05 | T-20-12, T-20-15 | 28 pinned work.* strings; five encoded intent links, no third party | unit | `npx vitest run src/__tests__/work-copy.test.ts src/__tests__/share-links.test.tsx` | ✅ update, ❌ W0 | ⬜ pending |
| 20-04-T2 | 04 | 1 | ACTP-05 | T-20-14 | Copy link client-only, writes the canonical URL, never steals focus | unit | `npx vitest run src/__tests__/share-links.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-04-T3 | 04 | 1 | ACTP-05 | T-20-13 | Token styles; whatsapp-sig.png 56x56, opaque Paper | unit (CSS and icon) | `npx vitest run src/__tests__/share-links.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-05-T1 | 05 | 1 | FEED-07 | T-20-19 | RSS built from the visible loader; fails closed | unit | `npx vitest run src/__tests__/work-rss.test.ts` | ❌ W0 | ⬜ pending |
| 20-05-T2 | 05 | 1 | FEED-07 | T-20-16, T-20-17 | XML escaped, control characters stripped, no body leak | unit | `npx vitest run src/__tests__/work-rss.test.ts` | ✅ after T1 | ⬜ pending |
| 20-05-T3 | 05 | 1 | ACTP-07 | T-20-18 | Async sitemap lists visible slugs once, excludes future and /work/404 | unit | `npx vitest run src/__tests__/profile.test.tsx src/__tests__/volunteer-copy.test.ts` | ✅ update | ⬜ pending |
| 20-06-T1 | 06 | 2 | ACTP-01 | T-20-21 | Article order, one focusable H1, tile L, Share row last, no photo | component | `npx vitest run src/__tests__/activity-article.test.tsx src/__tests__/work-cards.test.tsx` | ❌ W0 | ⬜ pending |
| 20-06-T2 | 06 | 2 | ACTP-01 | T-20-20, T-20-21 | Lead, campaign line, summary fallback, empty body, encoding, no leak | component | `npx vitest run src/__tests__/activity-article.test.tsx src/__tests__/work-cards.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-06-T3 | 06 | 2 | ACTP-01 | T-20-22 | Article and tile L token styles, 3-line lead clamp | unit (CSS contract) | `npx vitest run src/__tests__/activity-article.test.tsx src/__tests__/work-cards.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-07-T1 | 07 | 3 | ACTP-03 | T-20-24 | Baked content first, then in-place refresh | component | `npx vitest run src/__tests__/activity-refresh.test.tsx` | ❌ W0 | ⬜ pending |
| 20-07-T2 | 07 | 3 | ACTP-03 | T-20-23, T-20-25 | Takedown on 404 or future date; failures silent; honest unavailable copy | component | `npx vitest run src/__tests__/activity-refresh.test.tsx src/__tests__/activity-states.test.tsx` | ✅ after T1, ❌ W0 | ⬜ pending |
| 20-07-T3 | 07 | 3 | ACTP-03 | T-20-25 | Skeleton pulse, reduced motion, reload button, nav clearance | unit (CSS contract) | `npx vitest run src/__tests__/activity-states.test.tsx src/__tests__/activity-refresh.test.tsx` | ✅ after T2 | ⬜ pending |
| 20-08-T1 | 08 | 4 | ACTP-03 | T-20-27 | Fresh slug resolves from the path to the same article; fallback noindex | component | `npx vitest run src/__tests__/work-router.test.tsx` | ❌ W0 | ⬜ pending |
| 20-08-T2 | 08 | 4 | ACTP-03 | T-20-26 | Router rejects bad paths without fetching; states, reload, focus, stale guard | component | `npx vitest run src/__tests__/work-router.test.tsx src/__tests__/activity-refresh.test.tsx` | ✅ after T1 | ⬜ pending |
| 20-09-T1 | 09 | 4 | ACTP-02 | T-20-29, T-20-30 | Absolute metadata, one default image, reserved slug fails the build | unit | `npx vitest run src/__tests__/activity-page.test.tsx src/__tests__/seo.test.ts` | ❌ W0 | ⬜ pending |
| 20-09-T2 | 09 | 4 | ACTP-02 | T-20-31 | Root layout metadataBase and default image | unit | `npx vitest run src/__tests__/seo.test.ts` | ✅ after T1 | ⬜ pending |
| 20-09-T3 | 09 | 4 | ACTP-02 | T-20-31 | /work and /volunteer set their own images; shallow-merge guard | unit | `npx vitest run src/__tests__/seo.test.ts src/__tests__/work-page.test.tsx src/__tests__/volunteer-page.test.tsx` | ✅ update | ⬜ pending |
| 20-10-T1 | 10 | 5 | ACTP-02, ACTP-03, ACTP-07, FEED-07 | T-20-32 | Built output: og tags, noindex 404.html, feed.xml, sitemap; per-slug failure refuses | build smoke | `node scripts/work-build-smoke.mjs pass` | ✅ extend | ⬜ pending |
| 20-10-T2 | 10 | 5 | all | T-20-33 | Full suite, types, lint green; UAT list recorded | suite | `npm test && npm run typecheck && npm run lint` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Under TDD the test files are created by the task that owns them (RED first), so Wave 0 is the first wave plus the hosted check:

- [ ] 20-02 Task 2: Cloudflare preview check (human-gated, `blocking-human`); the router plan 20-08 does not start until it records a pass
- [ ] `src/__tests__/activity-body.test.tsx` (20-03), `share-links.test.tsx` (20-04), `work-rss.test.ts` (20-05), `activity-article.test.tsx` (20-06), `activity-refresh.test.tsx` and `activity-states.test.tsx` (20-07), `work-router.test.tsx` (20-08), `activity-page.test.tsx` and `seo.test.ts` (20-09)
- [ ] Existing suites updated in the task that breaks them: `work-copy.test.ts` (20-04), `profile.test.tsx` and `volunteer-copy.test.ts` (20-05), `work-cards.test.tsx` (20-06), `work-page.test.tsx` and `volunteer-page.test.tsx` line 106 (20-09). `components.test.tsx` needs no edit (the DateTile contract is in `work-cards.test.tsx`); 20-10 re-runs it
- [ ] `scripts/work-build-smoke.mjs`: `/activities/:slug` fixture (20-02), output assertions and `fail-slug` (20-10)
- [ ] `npm install remark-gfm@^4.0.1` (20-03 Task 1)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Cloudflare serves `work/404.html` with HTTP 404 for an unbuilt slug; built pages unaffected | ACTP-03 | Hosted behaviour, not reproducible locally | Curl matrix in 20-02 Task 2, re-run in 20-10 Task 2 |
| `feed.xml` served with an XML content type | FEED-07 | Hosted behaviour | `curl -I` on the preview (20-10 Task 2) |
| Share endpoints (WhatsApp, LinkedIn, Facebook, Bluesky) accept the URL formats | ACTP-05 | Third-party | Click each once on the preview (20-10 Task 2) |
| UI-SPEC visual backstops (320px, 1280px, 200-character URL, 300-character impact, long category, Share row block) | ACTP-01, ACTP-04 | Visual | Check on the preview before `/gsd-verify-work` (20-10 Task 2) |
| `public/og/default.png` exists and the owner approved it | ACTP-02 | Separate agent and owner approval | Phase 22 pre-merge gate; recorded in 20-10 Task 2 |
| A newly published activity renders through the fallback on the preview | ACTP-03 | Needs a staff sheet edit and a hosted 404 route | 20-10 Task 2 human check |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or a Wave 0 / checkpoint dependency (only 20-02 Task 2 is a human checkpoint)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s (the three build-smoke modes are the exception, run only in 20-02 and 20-10)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** planned 2026-12-14, pending execution
