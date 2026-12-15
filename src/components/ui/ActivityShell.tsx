import type { ReactNode } from "react";
import { Breadcrumbs } from "./Breadcrumbs";
import styles from "./ActivityShell.module.css";

// Paper wrapper, breadcrumbs and article column shared by the pre-built page
// and the fresh-slug router. The title crumb is the current page when given.
export const ActivityShell = ({
  home,
  work,
  title,
  children,
}: {
  home: string;
  work: string;
  title?: string;
  children: ReactNode;
}) => (
  <div className={styles.page}>
    <Breadcrumbs
      items={[
        { label: home, href: "/" },
        { label: work, href: "/work" },
        ...(title ? [{ label: title }] : []),
      ]}
    />
    <div className={styles.column}>{children}</div>
  </div>
);
