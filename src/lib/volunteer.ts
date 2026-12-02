export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.european-resolve.org";

const API_TIMEOUT_MS = 10_000;
const SUBMIT_TIMEOUT_MS = 15_000;

export type Position = {
  title: string;
  description: string;
  timeCommitment: string | null;
  location: string;
  deadline: string | null;
};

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

export async function fetchPositions(
  init: RequestInit = {},
): Promise<Position[] | null> {
  try {
    const res = await fetchWithTimeout(
      `${BACKEND_URL}/positions`,
      init,
      API_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (
      typeof body !== "object" ||
      body === null ||
      !("positions" in body) ||
      !Array.isArray((body as { positions: unknown }).positions)
    ) {
      return null;
    }
    return (body as { positions: Position[] }).positions;
  } catch {
    return null;
  }
}

export function formatDeadline(deadline: string): string | null {
  const date = new Date(`${deadline}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export const LANGUAGES = ["en", "fr", "nl", "de", "uk"] as const;
export type Language = (typeof LANGUAGES)[number];

export const HELP_AREAS = [
  "events",
  "translation",
  "design",
  "outreach",
  "other",
] as const;
export type HelpArea = (typeof HELP_AREAS)[number];

export type ApplicationPayload = {
  position: string;
  name: string;
  email: string;
  phone?: string;
  cityCountry: string;
  languages: Language[];
  helpAreas: HelpArea[];
  helpNote?: string;
  availability?: string;
  consent: true;
  website: string;
};

export type SubmitResult =
  | { kind: "ok" }
  | { kind: "validation"; fields: Record<string, string> }
  | { kind: "rateLimited" }
  | { kind: "unavailable" }
  | { kind: "network" };

export async function submitApplication(
  payload: ApplicationPayload,
): Promise<SubmitResult> {
  try {
    const res = await fetchWithTimeout(
      `${BACKEND_URL}/volunteer-applications`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      SUBMIT_TIMEOUT_MS,
    );
    if (res.status === 201) {
      return { kind: "ok" };
    }
    if (res.status === 429) {
      return { kind: "rateLimited" };
    }
    if (res.status === 400) {
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        return { kind: "unavailable" };
      }
      if (
        typeof body === "object" &&
        body !== null &&
        "error" in body &&
        (body as { error: unknown }).error === "validation_failed" &&
        "fields" in body &&
        typeof (body as { fields: unknown }).fields === "object" &&
        (body as { fields: Record<string, unknown> }).fields !== null
      ) {
        const fields = (body as { fields: Record<string, string> }).fields;
        if (Object.keys(fields).length > 0) {
          return { kind: "validation", fields };
        }
      }
    }
    return { kind: "unavailable" };
  } catch {
    return { kind: "network" };
  }
}