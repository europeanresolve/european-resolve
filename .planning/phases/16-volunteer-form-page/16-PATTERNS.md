# Phase 16: Volunteer form page - Pattern Map

**Mapped:** 2026-11-30
**Files analyzed:** 14
**Analogs found:** 12 / 14

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/lib/volunteer.ts` (new) | utility / API client | request-response | `src/lib/events.ts` | exact (but return `null` on failure, not `[]`) |
| `src/app/volunteer/page.tsx` (new) | route (server page) | build-time fetch | `src/app/events/page.tsx` | exact |
| `src/app/volunteer/page.module.css` (new) | style | n/a | `src/app/events/page.module.css` | exact |
| `src/components/ui/VolunteerClient.tsx` (new) | component (client) | build-then-refresh | `src/components/ui/EventTimeline.tsx` | exact |
| `src/components/ui/VolunteerClient.module.css` (new) | style | n/a | `src/components/ui/EventTimeline.module.css` | role-match |
| `src/components/ui/VolunteerForm.tsx` (new) | component (client form) | request-response | none (RegistrationForm no longer in tree) | no analog |
| `src/components/ui/VolunteerForm.module.css` (new) | style | n/a | none; use UI-SPEC + tokens | no analog |
| `src/locales/types.ts` (mod) | config / types | n/a | itself (`export interface Locale`, line 1) | exact |
| `src/locales/en.ts` (mod) | config / copy | n/a | itself (ends `} satisfies Locale;`) | exact |
| `src/app/sitemap.ts` (mod) | route (metadata) | n/a | itself | exact |
| `src/styles/tokens.css` (mod) | config / tokens | n/a | itself (dark blocks lines 185, 198; `--color-error` line 72) | exact |
| `src/__tests__/volunteer-api.test.ts` (new) | test (unit) | request-response | `src/__tests__/events.test.ts` (structure) | role-match |
| `src/__tests__/volunteer-page.test.tsx`, `VolunteerClient.test.tsx`, `VolunteerForm.test.tsx` (new) | test (component) | n/a | `src/__tests__/events-page.spec.tsx` (mock) + `src/__tests__/profile.test.tsx` (`render(await Page())`) | exact |
| `src/__tests__/volunteer-copy.test.ts` (new) | test (unit) | n/a | `src/__tests__/profile.test.tsx` lines 90-107 (sitemap) | exact |

Plus `package.json` (add `react-markdown`, per RESEARCH Standard Stack).

## Pattern Assignments

### `src/lib/volunteer.ts`
**Analog:** `src/lib/events.ts`

Env-var base URL + timeout (lines 1-13):
```ts
const API_URL =
  process.env.NEXT_PUBLIC_EVENTS_API_URL ||
  "https://script.google.com/...";

const API_TIMEOUT_MS = 10_000;

function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { signal: controller.signal }).finally(() =>
    clearTimeout(id),
  );
}
```
Never-throw fetch (lines 117-126):
```ts
export async function fetchEvents(): Promise<EventDisplay[]> {
  try {
    const res = await fetchWithTimeout(API_URL, API_TIMEOUT_MS);
    if (!res.ok) return [];
    const raw: RawEvent[] = await res.json();
    return parseEvents(raw, {});
  } catch {
    return [];
  }
}
```
Deviation: `fetchPositions()` returns `Position[] | null` (`null` on !ok, throw, abort, or missing `positions` array) so D-11/12/13 can tell "empty" from "down". Use `NEXT_PUBLIC_*` var with default `https://api.european-resolve.org` (D-21). No `server-only` import (called from client too). `submitApplication` returns a tagged result (RESEARCH Pattern 2), POSTs to `/volunteer-applications`. Export the `Position` type from this file (CLAUDE.md: types next to data).

### `src/app/volunteer/page.tsx`
**Analog:** `src/app/events/page.tsx` (lines 1-26)
```tsx
import type { Metadata } from "next";
import { EventTimeline } from "@/components/ui/EventTimeline";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Events | European Resolve",
  description: "Events organised and attended by European Resolve",
};

export default async function EventsPage() {
  const raw = await fetchRawEvents();
  ...
  return (
    <section className={styles.events}>
      <h1 className={styles.heading}>Events</h1>
      <p className={styles.intro}>...</p>
      <EventTimeline initialEvents={events} />
    </section>
  );
}
```
Add `openGraph`/`twitter` to `metadata` (D-05). Copy via `t("volunteer.*")`. Pass `initialPositions={await fetchPositions()}` (may be `null`).

### `src/app/volunteer/page.module.css`
**Analog:** `src/app/events/page.module.css` (`.events`, `.heading`, `.intro`). Change to UI-SPEC values: padding-top 7rem, bottom 6rem, max-width 42rem.

### `src/components/ui/VolunteerClient.tsx`
**Analog:** `src/components/ui/EventTimeline.tsx` (lines 1-52)
```tsx
"use client";

import { useEffect, useState } from "react";
import type { EventDisplay } from "@/lib/events";
import { fetchEvents } from "@/lib/events";
import styles from "./EventTimeline.module.css";

export function EventTimeline({ initialEvents }: { initialEvents: EventDisplay[] }) {
  const [events, setEvents] = useState(...initialEvents...);

  useEffect(() => {
    fetchEvents()
      .then((fresh) => { if (fresh.length > 0) setEvents(...); })
      .catch(() => { /* Keep build-time data on failure */ });
  }, []);
```
Deviation: state is `Position[] | null`; `null` refresh keeps build list; `[]` replaces it (D-12); both null -> load-error + Retry calling the same fetch (D-13). Notices use `ObfuscatedEmail` (`src/components/ui/ObfuscatedEmail.tsx` line 11: `ObfuscatedEmail({ email, className })`).

### `src/components/ui/VolunteerForm.tsx`
No analog in the tree. Follow the client-component shape above (`"use client"`, named export, co-located CSS module) and RESEARCH Patterns 3-7 plus UI-SPEC for markup, focus and error mapping.

### `src/locales/types.ts` / `src/locales/en.ts`
Add `export interface VolunteerLocale { "volunteer.*": string }`; `Locale extends Partial<VolunteerLocale>`; en.ts last line becomes `} satisfies Locale & VolunteerLocale;` (RESEARCH Pattern 9). Fallback already handled in `src/locales/index.ts` (`tWithLocale` lines ~44-55: `?? ""` then `en[...]`). No em dashes in copy.

### `src/app/sitemap.ts`
Append to the array (pattern at line 24):
```ts
{ url: `${BASE_URL}/volunteer`, priority: 0.8 },
```
Note: `src/__tests__/profile.test.tsx` line 103-105 asserts `toHaveLength(6)`; bump to 7.

### `src/styles/tokens.css`
Add dark `--color-error` override inside both dark blocks (`[data-theme="dark"]` line 185 and `@media (prefers-color-scheme: dark)` line 198). Light value at line 72: `--color-error: var(--color-red);`.

## Tests

### Component/page tests
**Analog:** `src/__tests__/events-page.spec.tsx` lines 1-29 (mock lib, keep real exports):
```tsx
import { vi, expect } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { fetchEvents } from "@/lib/events";

vi.mock("@/lib/events", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/events")>();
  return { ...actual, fetchEvents: vi.fn().mockResolvedValue([]) };
});
```
Per-test override (line 679): `vi.mocked(fetchEvents).mockRejectedValue(new Error("Network error"));`. Apply to `@/lib/volunteer` (`fetchPositions`, `submitApplication`). Use plain `describe/it` (not cucumber) unless a `.feature` is wanted. Factory helper like `makeEvent(overrides)` (lines 31-47) -> `makePosition(overrides)`.

Async server page render: `src/__tests__/profile.test.tsx` line 37: `render(await TeamMemberPage(params(slug)))` -> `render(await VolunteerPage())`. `afterEach(cleanup)`.

### `src/__tests__/volunteer-api.test.ts`
Structure from `src/__tests__/events.test.ts` (`import { describe, it, expect } from "vitest"`). No existing test stubs `fetch`; use `vi.stubGlobal("fetch", vi.fn())` + `vi.unstubAllGlobals()` in afterEach.

### `src/__tests__/volunteer-copy.test.ts`
Sitemap test pattern from `src/__tests__/profile.test.tsx` lines 90-101:
```ts
const urls = sitemap().map((e) => e.url);
expect(urls.filter((u) => u === "https://european-resolve.org/about")).toHaveLength(1);
```
Plus loop over `Object.entries(en)` filtered by `volunteer.` prefix asserting no `—`, and `tWithLocale("uk", "volunteer.title")` equals the en value.

## Shared Patterns
- Graceful degradation: network helpers never throw (`src/lib/events.ts` 117-126).
- Imports: framework first, `import type`, `@/` alias, relative only for CSS module.
- Named exports for components; default export only for page/sitemap.

## No Analog Found
| File | Role | Data Flow | Reason |
|---|---|---|---|
| `src/components/ui/VolunteerForm.tsx` | client form | request-response | No form component exists in the tree; use RESEARCH Patterns 3-7 and UI-SPEC |
| `src/components/ui/VolunteerForm.module.css` | style | n/a | Same; use tokens + UI-SPEC |

## Metadata
**Analog search scope:** `src/app`, `src/components/ui`, `src/lib`, `src/locales`, `src/styles`, `src/__tests__`
**Files scanned:** ~12
