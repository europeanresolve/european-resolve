import type { Ref } from "react";
import type { ActivityDetail } from "@/lib/work";
import { ActivityBody } from "./ActivityBody";
import { ActivityMeta } from "./ActivityMeta";
import { DateTile } from "./DateTile";
import { ShareLinks, type ShareLabels } from "./ShareLinks";
import styles from "./ActivityArticle.module.css";

export type ArticleLabels = {
  campaign: string;
  tableLabel: string;
  share: ShareLabels;
};

// Pure and hook-free so the pre-built and the fresh render paths match.
// Reads only the public fields of `activity`, by name.
export const ActivityArticle = ({
  activity,
  shareUrl,
  labels,
  headingRef,
}: {
  activity: ActivityDetail;
  campaignName?: string;
  shareUrl: string;
  labels: ArticleLabels;
  headingRef?: Ref<HTMLHeadingElement>;
}) => (
  <article className={styles.article}>
    <header className={styles.header}>
      <DateTile date={activity.date} size="l" />
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        {activity.title}
      </h1>
      <div className={styles.meta}>
        <ActivityMeta date={activity.date} category={activity.category} />
      </div>
    </header>
    <div className={styles.bodyWrap}>
      <ActivityBody
        markdown={activity.body ?? ""}
        tableLabel={labels.tableLabel}
      />
    </div>
    <ShareLinks title={activity.title} url={shareUrl} labels={labels.share} />
  </article>
);
