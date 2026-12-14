---
phase: "20"
slug: "activity-pages-and-fresh-slug-router"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-14"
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
| **Build proof** | `node scripts/work-build-smoke.mjs pass` and `node scripts/work-build-smoke.mjs fail` |
| **Estimated runtime** | ~60 seconds (suite), longer for the build smoke |

---

## Sampling Rate

- **After every task commit:** Run the single vitest file(s) the task touches, plus `npm run typecheck` when types change
- **After every plan wave:** Run `npm test && npm run lint && npm run typecheck`
- **Before `/gsd-verify-work`:** Full suite green; build smoke `pass` and `fail` both PASS
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

Seeded from RESEARCH.md at requirement level. The planner refines this to task IDs.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD | TBD | TBD | ACTP-01 | — | Body renders as paragraphs when only summary exists | component | `npx vitest run src/__tests__/activity-article.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACTP-02 | — | Absolute canonical/og URLs from constants | unit | `npx vitest run src/__tests__/activity-page.test.tsx src/__tests__/seo.test.ts` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACTP-03 | path traversal | Router rejects bad paths without fetching | component | `npx vitest run src/__tests__/work-router.test.tsx src/__tests__/activity-refresh.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACTP-04 | stored XSS | No script, `on*`, `javascript:`/`data:` href | unit | `npx vitest run src/__tests__/activity-body.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACTP-05 | tabnabbing | `rel="noopener noreferrer"`, encoded title | component | `npx vitest run src/__tests__/share-links.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACTP-07 | — | Sitemap lists visible slugs, excludes future and `/work/404` | unit | `npx vitest run src/__tests__/profile.test.tsx src/__tests__/volunteer-copy.test.ts` | ✅ update | ⬜ pending |
| TBD | TBD | TBD | FEED-07 | XML injection | Feed parses as XML, escapes and strips control chars | unit | `npx vitest run src/__tests__/work-rss.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/activity-body.test.tsx` — ACTP-04
- [ ] `src/__tests__/activity-article.test.tsx` — ACTP-01
- [ ] `src/__tests__/activity-page.test.tsx` — ACTP-02
- [ ] `src/__tests__/activity-refresh.test.tsx` — ACTP-03 refresh behaviour
- [ ] `src/__tests__/work-router.test.tsx` — ACTP-03 states
- [ ] `src/__tests__/share-links.test.tsx` — ACTP-05
- [ ] `src/__tests__/work-rss.test.ts` — FEED-07
- [ ] `src/__tests__/seo.test.ts` — default OG image shallow-merge guard
- [ ] Update `work-copy.test.ts`, `profile.test.tsx`, `volunteer-copy.test.ts`, `volunteer-page.test.tsx`, `components.test.tsx`
- [ ] Extend `scripts/work-build-smoke.mjs` with an `/activities/:slug` fixture
- [ ] `npm install remark-gfm@^4.0.1`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Cloudflare serves `work/404.html` with HTTP 404 for an unbuilt slug; built pages unaffected | ACTP-03 | Hosted behaviour, not reproducible locally | Run the curl matrix in RESEARCH.md against the branch preview |
| `feed.xml` served with an XML content type | FEED-07 | Hosted behaviour | `curl -I` on the preview |
| Share endpoints (WhatsApp, LinkedIn, Facebook, Bluesky) accept the URL formats | ACTP-05 | Third-party | Click each once on the preview |
| UI-SPEC visual backstops (320px, 1280px, 200-character URL, 300-character impact) | ACTP-01 | Visual | Check on the preview before `/gsd-verify-work` |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
