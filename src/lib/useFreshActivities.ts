// Client-only: import from 'use client' components, never from a server component.
import { useEffect, useState } from "react";
import {
  brusselsToday,
  campaignNames,
  fetchActivities,
  fetchCampaigns,
  visibleActivities,
  type Activity,
} from "./work";

// Replace rule (D-17): a non-empty, filtered refresh replaces the pre-built
// list whole. Failure, empty and all-future results keep it. The date is read
// inside the effect only, so server HTML and the first client render match.
export function useFreshActivities(
  initial: Activity[],
  limit?: number,
): Activity[] {
  const [list, setList] = useState(initial);

  // initial and limit are build-time constants, so no dependencies.
  useEffect(() => {
    let live = true;
    fetchActivities({ cache: "no-store" }).then((fresh) => {
      if (!live || !fresh) return;
      const visible = visibleActivities(fresh, brusselsToday());
      const next = limit === undefined ? visible : visible.slice(0, limit);
      if (next.length > 0) setList(next);
    });
    return () => {
      live = false;
    };
  }, []);

  return list;
}

// Same shape as useFreshActivities: replace whole, keep the build map on
// null or empty. Read only through campaignName(), so a missing slug shows no
// campaign line.
export function useFreshCampaignNames(
  initial: Record<string, string>,
): Record<string, string> {
  const [names, setNames] = useState(initial);

  useEffect(() => {
    let live = true;
    fetchCampaigns({ cache: "no-store" }).then((fresh) => {
      if (!live || !fresh || fresh.length === 0) return;
      setNames(campaignNames(fresh));
    });
    return () => {
      live = false;
    };
  }, []);

  return names;
}
