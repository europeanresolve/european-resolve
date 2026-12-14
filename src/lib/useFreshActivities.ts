// Client-only: import from 'use client' components, never from a server component.
import type { Activity } from "./work";

export function useFreshActivities(
  initial: Activity[],
  limit?: number,
): Activity[] {
  void limit;
  return initial;
}

export function useFreshCampaignNames(
  initial: Record<string, string>,
): Record<string, string> {
  return initial;
}
