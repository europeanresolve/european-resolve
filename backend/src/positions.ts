import type { FastifyBaseLogger, FastifyInstance } from "fastify";

export type Position = {
  title: string;
  description: string;
  timeCommitment: string;
  location: string;
  deadline: string | null;
};

export type ReadPositions = () => Promise<unknown[]>;

export const parsePositions = (
  rows: unknown[],
  log: Pick<FastifyBaseLogger, "warn">,
): Position[] => {
  void log;
  return rows.map((row) => {
    const r = row as Record<string, unknown>;
    const deadlineRaw = r.Deadline;
    const deadline =
      typeof deadlineRaw === "string" ? deadlineRaw.slice(0, 10) : null;
    return {
      title: String(r.Title ?? "").trim(),
      description: String(r.Description ?? "").trim(),
      timeCommitment: String(r["Time commitment"] ?? "").trim(),
      location: String(r.Location ?? "").trim(),
      deadline,
    };
  });
};

export const registerPositions = (
  app: FastifyInstance,
  readPositions: ReadPositions,
): void => {
  app.get("/positions", async (request) => {
    const rows = await readPositions();
    return { positions: parsePositions(rows, request.log) };
  });
};