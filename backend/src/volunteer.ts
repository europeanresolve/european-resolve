import type { FastifyInstance } from "fastify";

export type StoreVolunteer = (
  record: Record<string, unknown>,
) => Promise<string>;

export const registerVolunteer = (
  app: FastifyInstance,
  store: StoreVolunteer,
): void => {
  app.post("/volunteer-applications", async (request, reply) => {
    const record = request.body as Record<string, unknown>;
    const id = await store(record);
    return reply.code(201).send({ id });
  });
};