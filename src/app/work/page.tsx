import type { Metadata } from "next";
import { t } from "@/locales";
import { loadActivitiesOrThrow, loadCampaignsOrThrow } from "@/lib/work-build";
import { campaignNames } from "@/lib/work";
import { ActivityList } from "@/components/ui/ActivityList";
import styles from "./page.module.css";

const BASE_URL = "https://european-resolve.org";

export const metadata: Metadata = {
  title: t("work.meta.title"),
  description: t("work.listIntro"),
  alternates: {
    canonical: `${BASE_URL}/work`,
  },
  openGraph: {
    title: t("work.meta.title"),
    description: t("work.listIntro"),
    url: `${BASE_URL}/work`,
    siteName: "European Resolve",
    type: "website",
    locale: "en_BE",
  },
  twitter: {
    card: "summary",
    title: t("work.meta.title"),
  },
};

export default async function WorkPage() {
  // Either rejection fails `next build`, so the previous deployment stays live.
  const [activities, campaigns] = await Promise.all([
    loadActivitiesOrThrow(),
    loadCampaignsOrThrow(),
  ]);

  return (
    <div className={styles.page}>
      <section className={styles.work}>
        <h1 className={styles.heading}>{t("work.heading")}</h1>
        <p className={styles.intro}>{t("work.listIntro")}</p>
        <ActivityList
          initial={activities}
          campaignNames={campaignNames(campaigns)}
          campaignLabel={t("work.campaign")}
        />
      </section>
    </div>
  );
}
