import type {
  FastifyBaseLogger,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from "fastify";
import { applyAllowedOriginCors, type OriginCheck } from "./allowedOriginCors.js";

export type Position = {
  title: string;
  description: string;
  timeCommitment: string | null;
  location: string;
  deadline: string | null;
};

export type ReadPositions = () => Promise<unknown[]>;

const normalizeHeader = (key: string): string =>
  key.trim().replace(/\s+/g, " ").toLowerCase();

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBlankRow = (row: Record<string, unknown>): boolean =>
  Object.values(row).every(
    (v) => v === null || (typeof v === "string" && v.trim() === ""),
  );

const isValidDateOnly = (iso: string): boolean => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) {
    return false;
  }
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const parsed = new Date(Date.UTC(year, month, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month &&
    parsed.getUTCDate() === day
  );
};

const readRequiredString = (
  row: Record<string, unknown>,
  columnKey: string,
): { ok: true; value: string } | { ok: false; reason: string } => {
  const raw = row[columnKey];
  if (raw === null || raw === undefined) {
    return { ok: false, reason: "missing" };
  }
  if (typeof raw !== "string") {
    return { ok: false, reason: "non-string cell" };
  }
  const value = raw.trim();
  if (value === "") {
    return { ok: false, reason: "missing" };
  }
  return { ok: true, value };
};

const readOptionalString = (
  row: Record<string, unknown>,
  columnKey: string | undefined,
): { ok: true; value: string | null } | { ok: false; reason: "non-string cell" } => {
  if (columnKey === undefined) {
    return { ok: true, value: null };
  }
  const raw = row[columnKey];
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, reason: "non-string cell" };
  }
  const value = raw.trim();
  if (value === "") {
    return { ok: true, value: null };
  }
  return { ok: true, value };
};

const buildHeaderMap = (rows: unknown[]): Map<string, string> => {
  const headerMap = new Map<string, string>();
  for (const row of rows) {
    if (!isPlainObject(row)) {
      throw new Error("positions sheet invalid row");
    }
    for (const key of Object.keys(row)) {
      const norm = normalizeHeader(key);
      if (!headerMap.has(norm)) {
        headerMap.set(norm, key);
      }
    }
  }
  return headerMap;
};

export const parsePositions = (
  rows: unknown[],
  log: Pick<FastifyBaseLogger, "warn">,
): Position[] => {
  if (rows.length === 0) {
    return [];
  }

  const headerMap = buildHeaderMap(rows);

  const required = ["title", "description", "location"] as const;
  for (const name of required) {
    if (!headerMap.has(name)) {
      throw new Error(`positions sheet missing column ${name}`);
    }
  }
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
      const raw = row[deadlineKey];
      if (raw === null || (typeof raw === "string" && raw.trim() === "")) {
        deadline = null;
      } else if (
        typeof raw === "string" &&
        /^\d{4}-\d{2}-\d{2}(T|$)/.test(raw)
      ) {
        const dateOnly = raw.slice(0, 10);
        if (!isValidDateOnly(dateOnly)) {
          log.warn(`positions row ${rowNum} skipped: invalid deadline`);
          continue;
        }
        deadline = dateOnly;
      } else {
        log.warn(`positions row ${rowNum} skipped: invalid deadline`);
        continue;
      }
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