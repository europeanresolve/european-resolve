"use client";

import { useId, useRef, useState } from "react";
import { nearestIndex, stepTarget } from "@/lib/carousel";
import { useFreshActivities } from "@/lib/useFreshActivities";
import { fillTemplate } from "@/lib/work";
import type { Activity } from "@/lib/work";
import { ActivityCard } from "./ActivityCard";
import styles from "./ActivityCarousel.module.css";

export type CarouselLabels = {
  heading: string;
  intro: string;
  allActivities: string;
  previous: string;
  next: string;
  progress: string;
};

const Chevron = ({ flip }: { flip?: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={flip ? { transform: "scaleX(-1)" } : undefined}
  >
    <path d="M7.5 4.5 13 10l-5.5 5.5" />
  </svg>
);

// Scroll position is owned by the browser (native scroll-snap); this only
// reads it, moves one card per click and keeps the counter in step.
export const ActivityCarousel = ({
  initial,
  labels,
}: {
  initial: Activity[];
  labels: CarouselLabels;
}) => {
  const activities = useFreshActivities(initial, 5);
  const trackId = useId();
  const headingId = useId();
  const trackRef = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);

  if (activities.length === 0) return null;

  // A shorter refreshed list must not leave a stale counter.
  const current = Math.min(index, activities.length - 1);
  const many = activities.length > 1;

  const snaps = (): number[] => {
    const items = Array.from(trackRef.current?.children ?? []) as HTMLElement[];
    if (items.length === 0) return [];
    return items.map((li) => li.offsetLeft - items[0].offsetLeft);
  };

  const step = (dir: 1 | -1) => {
    if (current + dir < 0 || current + dir > activities.length - 1) return;
    // No behavior key: CSS scroll-behavior decides, so reduced motion is honoured.
    trackRef.current?.scrollTo({ left: stepTarget(current, dir, snaps()) });
  };

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2 id={headingId} className={styles.heading}>
            {labels.heading}
          </h2>
          <p className={styles.intro}>{labels.intro}</p>
        </div>
        <div className={styles.actions}>
          <a href="/work" className={styles.allLink}>
            {labels.allActivities}
            <span aria-hidden="true" className={styles.arrow}>
              →
            </span>
          </a>
          {many && (
            <div className={styles.buttons}>
              <button
                type="button"
                className={styles.button}
                aria-label={labels.previous}
                aria-controls={trackId}
                aria-disabled={current === 0}
                onClick={() => step(-1)}
              >
                <Chevron flip />
              </button>
              <button
                type="button"
                className={styles.button}
                aria-label={labels.next}
                aria-controls={trackId}
                aria-disabled={current === activities.length - 1}
                onClick={() => step(1)}
              >
                <Chevron />
              </button>
            </div>
          )}
        </div>
      </div>
      <ol
        id={trackId}
        role="list"
        ref={trackRef}
        className={styles.track}
        // React maps onFocus to focusin, which bubbles from the card link.
        onFocus={(e) =>
          (e.target as HTMLElement)
            .closest("li")
            ?.scrollIntoView({ inline: "start", block: "nearest" })
        }
        onScroll={(e) =>
          setIndex(nearestIndex(e.currentTarget.scrollLeft, snaps()))
        }
      >
        {activities.map((activity) => (
          <li key={activity.slug} className={styles.item}>
            <ActivityCard activity={activity} />
          </li>
        ))}
      </ol>
      {many && (
        <div className={styles.progress} aria-hidden="true">
          {activities.map((activity, i) => (
            <span
              key={activity.slug}
              className={
                i === current
                  ? `${styles.bar} ${styles.barCurrent}`
                  : styles.bar
              }
            />
          ))}
          <span className={styles.counter}>
            {fillTemplate(labels.progress, {
              current: current + 1,
              total: activities.length,
            })}
          </span>
        </div>
      )}
    </section>
  );
};
