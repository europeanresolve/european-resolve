import type { Metadata } from "next";
import Link from "next/link";
import { ActivityCarousel } from "@/components/ui/ActivityCarousel";
import type { CarouselLabels } from "@/components/ui/ActivityCarousel";
import { LegacyHashRedirect } from "@/components/ui/LegacyHashRedirect";
import { loadActivitiesOrThrow } from "@/lib/work-build";
import { t } from "@/locales";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "European Resolve",
  description:
    "Research, dialogue, and civic action to reinforce European security and democracy.",
};

export default async function Home() {
  const activities = (await loadActivitiesOrThrow()).slice(0, 5);
  const labels: CarouselLabels = {
    heading: t("work.heading"),
    intro: t("work.intro"),
    allActivities: t("work.allActivities"),
    previous: t("work.previous"),
    next: t("work.next"),
    progress: t("work.progress"),
  };

  return (
    <>
      <LegacyHashRedirect />
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <h1 className={styles.statement}>
            European Resolve is being built.
          </h1>
          <p className={styles.because}>
            {"We exist to turn Europe's concern into resolve, and resolve into action."}
          </p>
          <p className={styles.more}>
            <Link href="/about" className={styles.moreLink}>
              More about us
            </Link>
          </p>
          <div className={styles.divider} />
        </div>
      </section>
      <ActivityCarousel initial={activities} labels={labels} />
    </>
  );
}
