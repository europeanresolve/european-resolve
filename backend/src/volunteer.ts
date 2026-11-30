import type { FastifyInstance } from "fastify";

export type StoreVolunteer = (
  record: Record<string, unknown>,
) => Promise<string>;

export const registerVolunteer = (
  app: FastifyInstance,
  store: StoreVolunteer,
): void => {
  app.post(
    "/volunteer-applications",
    { bodyLimit: 8192 },
    async (request, reply) => {
    const record = request.body as Record<string, unknown>;
    try {
      const id = await store(record);
      return reply.code(201).send({ id });
    } catch (err) {
      request.log.error({ err }, "volunteer store failed");
      return reply.code(503).send({ error: "storage_unavailable" });
    }
    },
  );
};