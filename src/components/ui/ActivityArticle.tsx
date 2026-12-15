import type { Ref } from "react";
import type { ActivityDetail } from "@/lib/work";
import type { ShareLabels } from "./ShareLinks";

export type ArticleLabels = {
  campaign: string;
  tableLabel: string;
  share: ShareLabels;
};

// RED stub: replaced in the GREEN commit.
export const ActivityArticle = (_props: {
  activity: ActivityDetail;
  campaignName?: string;
  shareUrl: string;
  labels: ArticleLabels;
  headingRef?: Ref<HTMLHeadingElement>;
}) => null;
