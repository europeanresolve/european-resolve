import type { Ref } from "react";
import type { StateLabels } from "@/lib/work-labels";
import styles from "./ActivityStates.module.css";

// Hook-free presentations shared by the pre-built page and the fresh-slug
// router. Plain anchors to /work: this app has no client navigation to reuse.

const SeeAll = ({ label }: { label: string }) => (
  <a href="/work" className={styles.allLink}>
    {label}
    <span aria-hidden="true" className={styles.arrow}>
      {" →"}
    </span>
  </a>
);

export const ActivitySkeleton = ({ label }: { label: string }) => (
  <div aria-busy="true">
    <div role="status" className={styles.srOnly}>
      {label}
    </div>
    <div aria-hidden="true" className={styles.tile} />
    <div aria-hidden="true" className={styles.titleBar} />
    <div aria-hidden="true" className={styles.titleBar} />
    <div aria-hidden="true" className={styles.leadBar} />
    <div aria-hidden="true" className={styles.leadBar} />
    <div aria-hidden="true" className={styles.leadBar} />
  </div>
);

export const ActivityNotFound = ({
  labels,
  headingRef,
}: {
  labels: StateLabels;
  headingRef?: Ref<HTMLHeadingElement>;
}) => (
  <div>
    <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
      {labels.notFoundTitle}
    </h1>
    <p className={styles.body}>{labels.notFoundBody}</p>
    <div className={styles.actions}>
      <SeeAll label={labels.seeAll} />
    </div>
  </div>
);

export const ActivityUnavailable = ({
  labels,
  onReload,
  headingRef,
}: {
  labels: StateLabels;
  onReload: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) => (
  <div>
    <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
      {labels.unavailableTitle}
    </h1>
    <p className={styles.body}>{labels.unavailableBody}</p>
    <div className={styles.actions}>
      <button type="button" onClick={onReload} className={styles.reload}>
        {labels.reload}
      </button>
      <SeeAll label={labels.seeAll} />
    </div>
  </div>
);
