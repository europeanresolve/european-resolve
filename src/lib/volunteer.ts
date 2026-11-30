export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.european-resolve.org";

export type Position = {
  title: string;
  description: string;
  timeCommitment: string;
  location: string;
  deadline: string | null;
};

export async function fetchPositions(
  _init: RequestInit = {},
): Promise<Position[] | null> {
  return null;
}

export function formatDeadline(_deadline: string): string {
  return "";
}