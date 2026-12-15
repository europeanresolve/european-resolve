import type { Ref } from "react";
import { fillTemplate, type ActivityDetail } from "@/lib/work";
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
  campaignName,
  shareUrl,
  labels,
  headingRef,
}: {
  activity: ActivityDetail;
  campaignName?: string;
  shareUrl: string;
  labels: ArticleLabels;
  headingRef?: Ref<HTMLHeadingElement>;
}) => {
  const impact = activity.impact?.trim();
  const body = activity.body?.trim() ? activity.body : "";
  // Plain text only: a summary is never parsed as Markdown.
  const summaryParagraphs = activity.summary
    ? activity.summary
        .split(/\r?\n[ \t]*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  return (
    <article className={styles.article}>
      <header className={styles.header}>
        <DateTile date={activity.date} size="l" />
        <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
          {activity.title}
        </h1>
        {impact && <p className={styles.lead}>{impact}</p>}
        <div className={styles.meta}>
          <ActivityMeta
            date={activity.date}
            category={activity.category}
            align="start"
          />
        </div>
        {campaignName && (
          <p className={styles.campaign}>
            {fillTemplate(labels.campaign, { name: campaignName })}
          </p>
        )}
      </header>
      {body ? (
        <div className={styles.bodyWrap}>
          <ActivityBody markdown={body} tableLabel={labels.tableLabel} />
        </div>
      ) : (
        summaryParagraphs.length > 0 && (
          <div className={`${styles.bodyWrap} ${styles.summary}`}>
            {summaryParagraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )
      )}
      <ShareLinks title={activity.title} url={shareUrl} labels={labels.share} />
    </article>
  );
};
