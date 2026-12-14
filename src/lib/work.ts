import { BACKEND_URL } from "@/lib/volunteer";

const API_TIMEOUT_MS = 10_000;

export type Activity = {
  slug: string;
  title: string;
  date: string;
  category: string;
  impact: string | null;
  summary: string | null;
  campaign: string | null;
};

export type Campaign = { slug: string; name: string };

export type ActivityDetail = Activity & { body: string | null };

export type ActivityResult =
  | { status: "ok"; activity: ActivityDetail }
  | { status: "not_found" }
  | { status: "unavailable" };

function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(id),
  );
}

// Never throws: any failure or a missing envelope array gives null.
async function fetchList<T>(
  path: string,
  key: string,
  init: RequestInit,
): Promise<T[] | null> {
  try {
    const res = await fetchWithTimeout(
      `${BACKEND_URL}${path}`,
      init,
      API_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (typeof body !== "object" || body === null) return null;
    const list = (body as Record<string, unknown>)[key];
    return Array.isArray(list) ? (list as T[]) : null;
  } catch {
    return null;
  }
}

export function fetchActivities(
  init: RequestInit = {},
): Promise<Activity[] | null> {
  return fetchList<Activity>("/activities", "activities", init);
}

const brusselsDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Brussels",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function brusselsToday(now: Date = new Date()): string {
  const p = Object.fromEntries(
    brusselsDay.formatToParts(now).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

// ISO dates compare correctly as strings; Array.sort is stable, so equal
// dates keep backend order.
export function visibleActivities(list: Activity[], today: string): Activity[] {
  return list
    .filter((a) => isVisible(a, today))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

// Long month only: the short month differs between engines (WebKit "Sep",
// Node "Sept") and would cause a hydration mismatch.
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Brussels",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// Noon UTC is the same calendar day in every zone within 12 hours, so the
// formatter never shifts the day. Null when the date is not a real date.
function anchor(date: string): Date | null {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatActivityDate(date: string): string {
  const d = anchor(date);
  return d ? dayFormat.format(d) : date;
}

export function dateParts(
  date: string,
): { day: string; month: string; year: string } | null {
  const d = anchor(date);
  if (!d) return null;
  const p = Object.fromEntries(
    dayFormat.formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { day: p.day, month: p.month, year: p.year };
}

export function fetchCampaigns(
  init: RequestInit = {},
): Promise<Campaign[] | null> {
  return fetchList<Campaign>("/campaigns", "campaigns", init);
}

export function campaignNames(list: Campaign[]): Record<string, string> {
  return Object.fromEntries(list.map((c) => [c.slug, c.name]));
}

// hasOwn: a plain lookup would return Object.prototype members for slugs
// like "constructor", and a campaign line must never show a function.
export function campaignName(
  names: Record<string, string>,
  slug: string | null,
): string | undefined {
  return slug !== null && Object.hasOwn(names, slug) ? names[slug] : undefined;
}

// Function replacer: a string replacement would interpret "$&" and "$1" in a
// campaign name.
export function fillTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  let out = template;
  for (const [key, value] of Object.entries(values)) {
    out = out.replaceAll(`{${key}}`, () => String(value));
  }
  return out;
}

// The single place a link to an activity is built; a slug can never change
// the scheme, host or path.
export function activityHref(slug: string): string {
  return `/work/${encodeURIComponent(slug)}`;
}

const isStr = (v: unknown): v is string => typeof v === "string";
const isStrOrNull = (v: unknown): v is string | null =>
  v === null || typeof v === "string";

// Named keys, never a spread: unlisted backend fields must not leak. A
// different slug or a wrong-typed field is rejected, not coerced.
function toActivityDetail(raw: unknown, slug: string): ActivityDetail | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const a = raw as Record<string, unknown>;
  if (
    a.slug !== slug ||
    !isStr(a.title) ||
    !isStr(a.date) ||
    !isStr(a.category) ||
    !isStrOrNull(a.impact) ||
    !isStrOrNull(a.summary) ||
    !isStrOrNull(a.campaign) ||
    !isStrOrNull(a.body)
  ) {
    return null;
  }
  return {
    slug: a.slug,
    title: a.title,
    date: a.date,
    category: a.category,
    impact: a.impact,
    summary: a.summary,
    campaign: a.campaign,
    body: a.body,
  };
}

// Never throws. Only an HTTP 404 means "no such activity"; every other
// failure is "unavailable" so a backend outage never reads as a missing page.
export async function fetchActivity(
  slug: string,
  init: RequestInit = {},
): Promise<ActivityResult> {
  if (!isRoutableSlug(slug)) return { status: "not_found" };
  try {
    const res = await fetchWithTimeout(
      `${BACKEND_URL}/activities/${encodeURIComponent(slug)}`,
      init,
      API_TIMEOUT_MS,
    );
    if (res.status === 404) return { status: "not_found" };
    if (!res.ok) return { status: "unavailable" };
    const body: unknown = await res.json();
    const activity = toActivityDetail(
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>).activity
        : null,
      slug,
    );
    return activity ? { status: "ok", activity } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

// Same rule as the backend slug check, plus "404": that segment is the
// fallback route's own page and must never be fetched as an activity.
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isRoutableSlug(s: string): boolean {
  return SLUG_RE.test(s) && s !== "404";
}

// Cloudflare serves the nested 404 page for every unmatched path under /work,
// so the router must accept exactly one slug segment and nothing else.
export function slugFromPathname(pathname: string): string | null {
  const m = /^\/work\/([^/]+)\/?$/.exec(pathname);
  if (!m) return null;
  let slug: string;
  try {
    slug = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  return isRoutableSlug(slug) ? slug : null;
}

// The one date rule: the feed, sitemap, RSS, fallback page and a refreshed
// pre-built page all show an activity only when it is dated today or earlier.
export function isVisible(a: { date: unknown }, today: string): boolean {
  return typeof a.date === "string" && a.date <= today;
}
