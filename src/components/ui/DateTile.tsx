import { dateParts } from "@/lib/work";
import styles from "./DateTile.module.css";

// Decorative: the <time> next to it is the only accessible date text.
export const DateTile = ({ date, size }: { date: string; size: "s" | "m" }) => {
  const parts = dateParts(date);
  if (!parts) return null;
  return (
    <div
      aria-hidden="true"
      className={`${styles.tile} ${size === "m" ? styles.m : styles.s}`}
    >
      <span className={styles.rule} />
      <span className={styles.day}>{parts.day}</span>
      <span className={styles.monthYear}>
        {parts.month} {parts.year}
      </span>
    </div>
  );
};
