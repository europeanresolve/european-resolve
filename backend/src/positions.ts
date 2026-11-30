import type {
  FastifyBaseLogger,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from "fastify";

export type Position = {
  title: string;
  description: string;
  timeCommitment: string;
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

export const parsePositions = (
  rows: unknown[],
  log: Pick<FastifyBaseLogger, "warn">,
): Position[] => {
  if (rows.length === 0) {
    return [];
  }

  const first = rows[0];
  if (!isPlainObject(first)) {
    throw new Error("positions sheet invalid row");
  }

  const headerMap = new Map<string, string>();
  for (const key of Object.keys(first)) {
    headerMap.set(normalizeHeader(key), key);
  }

  const required = [
    "title",
    "description",
    "time commitment",
    "location",
  ] as const;
  for (const name of required) {
    if (!headerMap.has(name)) {
      throw new Error(`positions sheet missing column ${name}`);
    }
  }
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

    const title = String(row[headerMap.get("title")!] ?? "").trim();
    const description = String(row[headerMap.get("description")!] ?? "").trim();
    const timeCommitment = String(
      row[headerMap.get("time commitment")!] ?? "",
    ).trim();
    const location = String(row[headerMap.get("location")!] ?? "").trim();

    if (!title) {
      log.warn(`positions row ${rowNum} skipped: missing title`);
      continue;
    }
    if (!description) {
      log.warn(`positions row ${rowNum} skipped: missing description`);
      continue;
    }
    if (!timeCommitment) {
      log.warn(`positions row ${rowNum} skipped: missing time commitment`);
      continue;
    }
    if (!location) {
      log.warn(`positions row ${rowNum} skipped: missing location`);
      continue;
    }

    let deadline: string | null = null;
    if (deadlineKey !== undefined) {
      const raw = row[deadlineKey];
      if (raw === null || (typeof raw === "string" && raw.trim() === "")) {
        deadline = null;
      } else if (
        typeof raw === "string" &&
        /^\d{4}-\d{2}-\d{2}(T|$)/.test(raw)
      ) {
        deadline = raw.slice(0, 10);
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

const applyPositionsCors = (
  request: FastifyRequest,
  reply: FastifyReply,
  allowed: ReadonlySet<string>,
): void => {
  reply.header("vary", "Origin");
  const origin = request.headers.origin;
  if (origin && allowed.has(origin)) {
    reply.header("access-control-allow-origin", origin);
  }
};

export const registerPositions = (
  app: FastifyInstance,
  readPositions: ReadPositions,
  allowed: ReadonlySet<string>,
): void => {
  app.get(
    "/positions",
    {
      onRequest: async (request, reply) => {
        applyPositionsCors(request, reply, allowed);
      },
    },
    async (request, reply) => {
      try {
        const rows = await readPositions();
        const positions = parsePositions(rows, request.log);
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