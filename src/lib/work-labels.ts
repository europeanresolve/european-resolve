import type { ArticleLabels } from "@/components/ui/ActivityArticle";
import { t } from "@/locales";

export type StateLabels = {
  loading: string;
  notFoundTitle: string;
  notFoundBody: string;
  seeAll: string;
  unavailableTitle: string;
  unavailableBody: string;
  reload: string;
};

export type ActivityLabels = {
  home: string;
  work: string;
  notFoundMetaTitle: string;
  article: ArticleLabels;
  states: StateLabels;
};

// The one place that resolves t() for the activity shells, so a page passes a
// single serialisable object. No hooks: callable from server and client code.
export function activityLabels(): ActivityLabels {
  return {
    home: t("work.breadcrumbHome"),
    work: t("work.heading"),
    notFoundMetaTitle: t("work.notFound.metaTitle"),
    article: {
      campaign: t("work.campaign"),
      tableLabel: t("work.tableLabel"),
      share: {
        label: t("work.share.label"),
        whatsapp: t("work.share.whatsapp"),
        linkedin: t("work.share.linkedin"),
        facebook: t("work.share.facebook"),
        bluesky: t("work.share.bluesky"),
        email: t("work.share.email"),
        copy: t("work.share.copy"),
        copied: t("work.share.copied"),
        copyFailed: t("work.share.copyFailed"),
      },
    },
    states: {
      loading: t("work.loading"),
      notFoundTitle: t("work.notFound.title"),
      notFoundBody: t("work.notFound.body"),
      seeAll: t("work.seeAll"),
      unavailableTitle: t("work.unavailable.title"),
      unavailableBody: t("work.unavailable.body"),
      reload: t("work.reload"),
    },
  };
}
