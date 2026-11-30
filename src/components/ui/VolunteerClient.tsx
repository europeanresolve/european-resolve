"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { t } from "@/locales";
import { fetchPositions, formatDeadline, type Position } from "@/lib/volunteer";
import { ObfuscatedEmail } from "@/components/ui/ObfuscatedEmail";
import { VolunteerForm } from "@/components/ui/VolunteerForm";
import styles from "./VolunteerClient.module.css";

const CONTACT_EMAIL = "info@european-resolve.org";

const MARKDOWN_ELEMENTS = [
  "p",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "a",
] as const;

function urlTransform(url: string): string {
  return /^(https?:|mailto:)/i.test(url) ? url : "";
}

function PositionDescription({ text }: { text: string }) {
  return (
    <ReactMarkdown
      allowedElements={[...MARKDOWN_ELEMENTS]}
      unwrapDisallowed
      urlTransform={urlTransform}
      components={{
        a: ({ href, children }) =>
          href ? <a href={href}>{children}</a> : <>{children}</>,
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

function CopyWithEmail({ message }: { message: string }) {
  const parts = message.split("{email}");
  if (parts.length === 1) {
    return <>{message}</>;
  }
  return (
    <>
      {parts[0]}
      <ObfuscatedEmail email={CONTACT_EMAIL} />
      {parts[1]}
    </>
  );
}

function PositionCard({
  position,
  selected,
  onApply,
}: {
  position: Position;
  selected: boolean;
  onApply: (title: string, event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const formattedDeadline =
    position.deadline !== null ? formatDeadline(position.deadline) : null;

  return (
    <li className={styles.cardItem}>
      <article
        className={styles.card}
        data-selected={selected ? "true" : undefined}
      >
        <h3 className={styles.cardTitle}>{position.title}</h3>
        <dl className={styles.meta}>
          {position.timeCommitment ? (
            <div className={styles.metaRow}>
              <dt>{t("volunteer.positions.timeCommitment")}</dt>
              <dd>{position.timeCommitment}</dd>
            </div>
          ) : null}
          <div className={styles.metaRow}>
            <dt>{t("volunteer.positions.location")}</dt>
            <dd>{position.location}</dd>
          </div>
        </dl>
        {formattedDeadline !== null ? (
          <p className={styles.deadline}>
            {t("volunteer.positions.deadline", { date: formattedDeadline })}
          </p>
        ) : null}
        <div className={styles.description}>
          <PositionDescription text={position.description} />
        </div>
        <a
          href="#apply"
          className={styles.applyLink}
          aria-label={t("volunteer.positions.applyLabel", {
            title: position.title,
          })}
          onClick={(event) => onApply(position.title, event)}
        >
          {t("volunteer.positions.apply")}
        </a>
      </article>
    </li>
  );
}

function deriveSelectedTitle(
  list: Position[],
  positionChoice: string,
): string {
  if (list.length === 1) {
    return list[0]!.title;
  }
  if (positionChoice && list.some((p) => p.title === positionChoice)) {
    return positionChoice;
  }
  return "";
}

export function VolunteerClient({
  initialPositions,
}: {
  initialPositions: Position[] | null;
}) {
  const [positions, setPositions] = useState<Position[] | null>(
    initialPositions,
  );
  const [loadFailed, setLoadFailed] = useState(false);
  const [positionChoice, setPositionChoice] = useState("");
  const selectRef = useRef<HTMLSelectElement>(null);

  const refresh = useCallback(async () => {
    const fresh = await fetchPositions({ cache: "no-store" });
    if (fresh !== null) {
      setPositions(fresh);
      setLoadFailed(false);
      setPositionChoice((prev) => {
        if (fresh.length === 1) {
          return "";
        }
        if (prev && !fresh.some((p) => p.title === prev)) {
          return "";
        }
        return prev;
      });
      return;
    }
    setPositions((current) => {
      if (current !== null && current.length > 0) {
        return current;
      }
      return null;
    });
    setLoadFailed(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleRetry = () => {
    setLoadFailed(false);
    setPositions(null);
    void refresh();
  };

  const showChecking =
    positions === null && !loadFailed;
  const showError = positions === null && loadFailed;
  const showEmpty = Array.isArray(positions) && positions.length === 0;
  const showList = Array.isArray(positions) && positions.length > 0;

  const handleApply = (
    title: string,
    event: React.MouseEvent<HTMLAnchorElement>,
  ) => {
    if (selectRef.current) {
      event.preventDefault();
      setPositionChoice(title);
      selectRef.current.focus();
    }
  };

    const selectedTitle = useMemo(() => {
    if (!showList || !positions) {
      return "";
    }
    return deriveSelectedTitle(positions, positionChoice);
  }, [positionChoice, positions, showList]);

  return (
    <section className={styles.section} aria-labelledby="volunteer-positions-heading">
      <h2 id="volunteer-positions-heading" className={styles.sectionHeading}>
        {t("volunteer.positions.heading")}
      </h2>

      {showChecking ? (
        <p className={styles.checking} role="status">
          {t("volunteer.positions.checking")}
        </p>
      ) : null}

      {showError ? (
        <div className={styles.notice}>
          <h3 className={styles.noticeHeading}>
            {t("volunteer.positions.errorHeading")}
          </h3>
          <p className={styles.noticeBody}>
            <CopyWithEmail message={t("volunteer.positions.errorBody")} />
          </p>
          <button type="button" className={styles.secondaryButton} onClick={handleRetry}>
            {t("volunteer.positions.retry")}
          </button>
        </div>
      ) : null}

      {showEmpty ? (
        <div className={styles.notice}>
          <h3 className={styles.noticeHeading}>
            {t("volunteer.positions.emptyHeading")}
          </h3>
          <p className={styles.noticeBody}>
            <CopyWithEmail message={t("volunteer.positions.emptyBody")} />
          </p>
        </div>
      ) : null}

      {showList ? (
        <>
          <ul className={styles.cardList}>
            {positions!.map((position) => (
              <PositionCard
                key={position.title}
                position={position}
                selected={position.title === selectedTitle}
                onApply={handleApply}
              />
            ))}
          </ul>
          <section
            id="apply"
            className={styles.applySection}
            aria-labelledby="volunteer-application-heading"
          >
            <h2 id="volunteer-application-heading" className={styles.applyHeading}>
              {t("volunteer.form.heading")}
            </h2>
            <VolunteerForm
              positions={positions!}
              position={selectedTitle}
              onPositionChange={setPositionChoice}
              onPositionClosed={refresh}
              selectRef={selectRef}
            />
          </section>
        </>
      ) : null}
    </section>
  );
}