import { activityHref } from "@/lib/work";
import type { Activity } from "@/lib/work";
import { DateTile } from "./DateTile";
import { ActivityMeta } from "./ActivityMeta";
import styles from "./ActivityRow.module.css";

// Absent fields render no element at all (D-26). The caller builds
// campaignLine, so this component never sees a campaign slug.
const hasText = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim() !== "";

export const ActivityRow = ({
  activity,
  campaignLine,
}: {
  activity: Activity;
  campaignLine?: string;
}) => (
  <article className={styles.row}>
    <DateTile date={activity.date} size="m" />
    <div>
      <ActivityMeta date={activity.date} category={activity.category} />
      <h2 className={styles.title}>
        <a href={activityHref(activity.slug)}>{activity.title}</a>
      </h2>
      {hasText(activity.impact) && (
        <p className={styles.impact}>{activity.impact}</p>
      )}
      {hasText(activity.summary) && (
        <p className={styles.summary}>{activity.summary}</p>
      )}
      {hasText(campaignLine) && (
        <p className={styles.campaign}>{campaignLine}</p>
      )}
    </div>
  </article>
);
