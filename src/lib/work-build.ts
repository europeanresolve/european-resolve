import "server-only";
import { cache } from "react";
import {
  brusselsToday,
  fetchActivities,
  fetchCampaigns,
  visibleActivities,
  type Activity,
  type ActivityDetail,
  type Campaign,
} from "@/lib/work";

// Build-only: unlike events-server.ts these never degrade to an empty list.
// A throw fails `next build`, so the previous deployment stays live.
export async function loadActivitiesOrThrow(): Promise<Activity[]> {
  const list = await fetchActivities();
  if (list === null) {
    throw new Error(
      "work: GET /activities failed (unreachable, non-2xx or malformed). Refusing to build.",
    );
  }
  const visible = visibleActivities(list, brusselsToday());
  if (visible.length === 0) {
    throw new Error(
      `work: GET /activities returned ${list.length} rows, none dated today or earlier. Refusing to deploy an empty feed.`,
    );
  }
  return visible;
}

export async function loadCampaignsOrThrow(): Promise<Campaign[]> {
  const list = await fetchCampaigns();
  if (list === null) {
    throw new Error(
      "work: GET /campaigns failed (unreachable, non-2xx or malformed). Refusing to build.",
    );
  }
  if (list.length === 0) {
    throw new Error(
      "work: GET /campaigns returned no campaigns. Refusing to build.",
    );
  }
  return list;
}

// RED stub: replaced in the GREEN commit.
export const loadActivityOrThrow = cache(
  async (_slug: string): Promise<ActivityDetail> => ({}) as ActivityDetail,
);
