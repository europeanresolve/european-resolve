"use client";

import { campaignName, fillTemplate } from "@/lib/work";
import type { Activity } from "@/lib/work";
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
}) => (
  <ol role="list" className={styles.list}>
    {initial.map((activity) => {
      const name = campaignName(campaignNames, activity.campaign);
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
