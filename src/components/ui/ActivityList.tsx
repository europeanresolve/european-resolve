"use client";

import { campaignName, fillTemplate } from "@/lib/work";
import type { Activity } from "@/lib/work";
import {
  useFreshActivities,
  useFreshCampaignNames,
} from "@/lib/useFreshActivities";
import { ActivityRow } from "./ActivityRow";
import styles from "./ActivityList.module.css";

// campaignLabel arrives as a prop so the client bundle never carries @/locales.
export const ActivityList = ({
  initial,
  campaignNames,
  campaignLabel,
}: {
  initial: Activity[];
  campaignNames: Record<string, string>;
  campaignLabel: string;
}) => {
  // No spinner, message or empty state: the build guarantees a non-empty list
  // and the hooks ignore failed, empty and all-future refreshes.
  const activities = useFreshActivities(initial);
  const names = useFreshCampaignNames(campaignNames);
  return (
    <ol role="list" className={styles.list}>
      {activities.map((activity) => {
        const name = campaignName(names, activity.campaign);
        return (
          <li key={activity.slug} className={styles.item}>
            <ActivityRow
              activity={activity}
              campaignLine={
                name === undefined
                  ? undefined
                  : fillTemplate(campaignLabel, { name })
              }
            />
          </li>
        );
      })}
    </ol>
  );
};
