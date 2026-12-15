import { formatActivityDate } from "@/lib/work";
import styles from "./ActivityMeta.module.css";

export const ActivityMeta = ({
  date,
  category,
  align = "between",
}: {
  date: string;
  category: string;
  align?: "between" | "start";
}) => (
  <div
    className={
      align === "start" ? `${styles.meta} ${styles.start}` : styles.meta
    }
  >
    <time className={styles.date} dateTime={date}>
      {formatActivityDate(date)}
    </time>
    <span className={styles.badge}>{category}</span>
  </div>
);
