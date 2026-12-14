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

export async function fetchActivities(
  _init: RequestInit = {},
): Promise<Activity[] | null> {
  return null;
}

export function brusselsToday(_now: Date = new Date()): string {
  return "";
}

export function visibleActivities(
  _list: Activity[],
  _today: string,
): Activity[] {
  return [];
}
