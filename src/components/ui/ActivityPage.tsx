"use client";

import { useEffect, useState } from "react";
import {
  campaignName,
  fetchActivity,
  type ActivityDetail,
} from "@/lib/work";
import { useFreshCampaignNames } from "@/lib/useFreshActivities";
import type { ActivityLabels } from "@/lib/work-labels";
import { ActivityArticle } from "./ActivityArticle";
import { ActivityShell } from "./ActivityShell";

// Baked content first, then one no-store refresh that replaces it in place
// (D-14). The article stays the same DOM node, so scroll and focus are kept.
export const ActivityPage = ({
  activity,
  campaignNames,
  shareUrl,
  labels,
}: {
  activity: ActivityDetail;
  campaignNames: Record<string, string>;
  shareUrl: string;
  labels: ActivityLabels;
}) => {
  const [current, setCurrent] = useState(activity);
  const names = useFreshCampaignNames(campaignNames);

  useEffect(() => {
    let live = true;
    fetchActivity(activity.slug, { cache: "no-store" }).then((result) => {
      if (live && result.status === "ok") setCurrent(result.activity);
    });
    return () => {
      live = false;
    };
  }, [activity.slug]);

  return (
    <ActivityShell home={labels.home} work={labels.work} title={current.title}>
      <ActivityArticle
        activity={current}
        campaignName={campaignName(names, current.campaign)}
        shareUrl={shareUrl}
        labels={labels.article}
      />
    </ActivityShell>
  );
};
