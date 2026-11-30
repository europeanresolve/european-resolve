import type { Metadata } from "next";
import { t } from "@/locales";
import { fetchPositions } from "@/lib/volunteer";
import { VolunteerClient } from "@/components/ui/VolunteerClient";
import styles from "./page.module.css";

const BASE_URL = "https://european-resolve.org";

export const metadata: Metadata = {
  title: t("volunteer.meta.title"),
  description: t("volunteer.meta.description"),
  alternates: {
    canonical: `${BASE_URL}/volunteer`,
  },
  openGraph: {
    title: t("volunteer.meta.ogTitle"),
    description: t("volunteer.meta.description"),
    url: `${BASE_URL}/volunteer`,
    siteName: "European Resolve",
    type: "website",
    locale: "en_BE",
  },
  twitter: {
    card: "summary",
    title: t("volunteer.meta.ogTitle"),
  },
};

export default async function VolunteerPage() {
  const initialPositions = await fetchPositions();

  return (
    <div className={styles.volunteer}>
      <div className={styles.inner}>
        <h1 className={styles.title}>{t("volunteer.title")}</h1>
        <p className={styles.intro}>{t("volunteer.intro")}</p>
        <VolunteerClient initialPositions={initialPositions} />
      </div>
    </div>
  );
}