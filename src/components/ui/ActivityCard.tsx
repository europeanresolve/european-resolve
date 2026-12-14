import { activityHref } from "@/lib/work";
import type { Activity } from "@/lib/work";
import { DateTile } from "./DateTile";
import { ActivityMeta } from "./ActivityMeta";
import styles from "./ActivityCard.module.css";

// Four fields only (D-20): tile, date, category, title. The title link is
// stretched over the whole card through ::after.
export const ActivityCard = ({ activity }: { activity: Activity }) => (
  <article className={styles.card}>
    <DateTile date={activity.date} size="s" />
    <div className={styles.body}>
      <ActivityMeta date={activity.date} category={activity.category} />
      <h3 className={styles.title}>
        <a href={activityHref(activity.slug)}>{activity.title}</a>
      </h3>
    </div>
  </article>
);
