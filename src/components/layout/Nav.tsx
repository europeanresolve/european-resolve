import Link from "next/link";
import { t } from "@/locales";
import styles from "./Nav.module.css";

export function Nav() {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link href="/" className={styles.wordmark}>
          European Resolve
        </Link>
        <div className={styles.links}>
          <Link href="/about">About us</Link>
          <Link href="/work">{t("work.heading")}</Link>
        </div>
      </nav>
    </header>
  );
}
