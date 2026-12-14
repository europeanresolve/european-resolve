import { formatActivityDate } from "@/lib/work";
import styles from "./ActivityMeta.module.css";

export const ActivityMeta = ({
  date,
  category,
}: {
  date: string;
  category: string;
}) => (
  <div className={styles.meta}>
    <time className={styles.date} dateTime={date}>
      {formatActivityDate(date)}
    </time>
    <span className={styles.badge}>{category}</span>
  </div>
);
