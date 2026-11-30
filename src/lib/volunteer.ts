export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.european-resolve.org";

const API_TIMEOUT_MS = 10_000;

export type Position = {
  title: string;
  description: string;
  timeCommitment: string;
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

export function formatDeadline(deadline: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${deadline}T00:00:00Z`));
}