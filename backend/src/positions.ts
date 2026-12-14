import type {
  FastifyBaseLogger,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from "fastify";
import { applyAllowedOriginCors, type OriginCheck } from "./allowedOriginCors.js";
import {
  assertColumns,
  buildHeaderMap,
  isBlankRow,
  isPlainObject,
  readCalendarDate,
  readOptionalString,
  readRequiredString,
} from "./sheetRows.js";

export type Position = {
  title: string;
  description: string;
  timeCommitment: string | null;
  location: string;
  deadline: string | null;
};

export type ReadPositions = () => Promise<unknown[]>;

export const parsePositions = (
  rows: unknown[],
  log: Pick<FastifyBaseLogger, "warn">,
): Position[] => {
  if (rows.length === 0) {
    return [];
  }

  const headerMap = buildHeaderMap(rows, "positions");

  assertColumns(headerMap, ["title", "description", "location"], "positions");
  const timeCommitmentKey = headerMap.get("time commitment");
  const deadlineKey = headerMap.get("deadline");

  const seenTitles = new Set<string>();
  const positions: Position[] = [];

  for (let index = 0; index < rows.length; index++) {
    const rowNum = index + 2;
    const row = rows[index];

    if (!isPlainObject(row)) {
      throw new Error("positions sheet invalid row");
    }

    if (isBlankRow(row)) {
      continue;
    }

    const titleKey = headerMap.get("title")!;
    const titleRead = readRequiredString(row, titleKey);
    if (!titleRead.ok) {
      log.warn(
        `positions row ${rowNum} skipped: ${titleRead.reason === "missing" ? "missing title" : "invalid title type"}`,
      );
      continue;
    }
    const title = titleRead.value;

    const descriptionRead = readRequiredString(
      row,
      headerMap.get("description")!,
    );
    if (!descriptionRead.ok) {
      log.warn(
        `positions row ${rowNum} skipped: ${descriptionRead.reason === "missing" ? "missing description" : "invalid description type"}`,
      );
      continue;
    }
    const description = descriptionRead.value;

    const timeRead = readOptionalString(row, timeCommitmentKey);
    if (!timeRead.ok) {
      log.warn(
        `positions row ${rowNum} skipped: invalid time commitment type`,
      );
      continue;
    }
    const timeCommitment = timeRead.value;

    const locationRead = readRequiredString(row, headerMap.get("location")!);
    if (!locationRead.ok) {
      log.warn(
        `positions row ${rowNum} skipped: ${locationRead.reason === "missing" ? "missing location" : "invalid location type"}`,
      );
      continue;
    }
    const location = locationRead.value;

    let deadline: string | null = null;
    if (deadlineKey !== undefined) {
      const dateRead = readCalendarDate(row[deadlineKey]);
      if (!dateRead.ok) {
        log.warn(`positions row ${rowNum} skipped: invalid deadline`);
        continue;
      }
      deadline = dateRead.value;
    }

    if (seenTitles.has(title)) {
      log.warn(`positions row ${rowNum} skipped: duplicate title`);
      continue;
    }
    seenTitles.add(title);

    positions.push({
      title,
      description,
      timeCommitment,
      location,
      deadline,
    });
  }

  return positions;
};

export const registerPositions = (
  app: FastifyInstance,
  readPositions: ReadPositions,
  isAllowedOrigin: OriginCheck,
): void => {
  app.get(
    "/positions",
    {
      onRequest: async (request, reply) => {
        applyAllowedOriginCors(
          request,
          reply,
          isAllowedOrigin,
          "reflect-if-allowed",
        );
      },
    },
    async (request, reply) => {
      try {
        const rows = await readPositions();
        const positions = parsePositions(rows, request.log);
        // D-18: cacheable list. POST still re-reads the sheet (D-13); clients may see stale titles for up to 60s.
        return reply
          .header("cache-control", "public, max-age=60")
          .send({ positions });
      } catch (err) {
        request.log.error({ err }, "positions read failed");
        return reply
          .header("cache-control", "no-store")
          .code(503)
          .send({ error: "positions_unavailable" });
      }
    },
  );
};