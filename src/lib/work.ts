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
export function visibleActivities(
  list: Activity[],
  today: string,
): Activity[] {
  return list
    .filter((a) => typeof a.date === "string" && a.date <= today)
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
  _init: RequestInit = {},
): Promise<Campaign[] | null> {
  return Promise.resolve(null);
}

export function campaignNames(_list: Campaign[]): Record<string, string> {
  return {};
}

export function campaignName(
  _names: Record<string, string>,
  _slug: string | null,
): string | undefined {
  return undefined;
}

export function fillTemplate(
  template: string,
  _values: Record<string, string | number>,
): string {
  return template;
}

export function activityHref(_slug: string): string {
  return "";
}
