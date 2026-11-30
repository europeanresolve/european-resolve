"use client";

import { useState } from "react";
import { t } from "@/locales";
import { formatDeadline, type Position } from "@/lib/volunteer";

export function VolunteerClient({
  initialPositions,
}: {
  initialPositions: Position[] | null;
}) {
  const [positions] = useState(initialPositions);

  return (
    <section aria-labelledby="volunteer-positions-heading">
      <h2 id="volunteer-positions-heading">{t("volunteer.positions.heading")}</h2>
      {Array.isArray(positions) && positions.length > 0 ? (
        <ul>
          {positions.map((position) => (
            <li key={position.title}>
              <article>
                <h3>{position.title}</h3>
                <dl>
                  <div>
                    <dt>{t("volunteer.positions.timeCommitment")}</dt>
                    <dd>{position.timeCommitment}</dd>
                  </div>
                  <div>
                    <dt>{t("volunteer.positions.location")}</dt>
                    <dd>{position.location}</dd>
                  </div>
                </dl>
                {position.deadline !== null ? (
                  <p>
                    {t("volunteer.positions.deadline", {
                      date: formatDeadline(position.deadline),
                    })}
                  </p>
                ) : null}
                <div>{position.description}</div>
              </article>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}