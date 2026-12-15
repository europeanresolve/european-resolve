"use client";

import { useEffect, useState } from "react";
import {
  brusselsToday,
  campaignName,
  fetchActivity,
  isVisible,
  type ActivityDetail,
} from "@/lib/work";
import { useFreshCampaignNames } from "@/lib/useFreshActivities";
import type { ActivityLabels } from "@/lib/work-labels";
import { ActivityArticle } from "./ActivityArticle";
import { ActivityNotFound } from "./ActivityStates";
import { ActivityShell } from "./ActivityShell";

// Baked content first, then one no-store refresh that replaces it in place
// (D-14). The article stays the same DOM node, so scroll and focus are kept.
// Only a 404 or a future date takes the content down (D-15); every other
// failure keeps what was baked.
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
  const [gone, setGone] = useState(false);
  const names = useFreshCampaignNames(campaignNames);

  useEffect(() => {
    let live = true;
    fetchActivity(activity.slug, { cache: "no-store" }).then((result) => {
      if (!live) return;
      // The clock is read here, never in render, so server and first client HTML match.
      if (result.status === "not_found") setGone(true);
      else if (result.status === "ok") {
        if (isVisible(result.activity, brusselsToday())) {
          setCurrent(result.activity);
        } else setGone(true);
      }
    });
    return () => {
      live = false;
    };
  }, [activity.slug]);

  // The baked <title> comes from generateMetadata; only the gone state sets it.
  useEffect(() => {
    if (gone) document.title = labels.notFoundMetaTitle;
  }, [gone, labels.notFoundMetaTitle]);

  if (gone) {
    return (
      <ActivityShell home={labels.home} work={labels.work}>
        <ActivityNotFound labels={labels.states} />
      </ActivityShell>
    );
  }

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
