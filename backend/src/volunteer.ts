import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export type StoreVolunteer = (
  record: Record<string, unknown>,
) => Promise<string>;

const ALLOWED_ORIGIN = "https://european-resolve.org";

const originGuard = async (
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> => {
  if (request.headers.origin !== ALLOWED_ORIGIN) {
    return reply.code(403).send({ error: "origin_not_allowed" });
  }
  reply.header("access-control-allow-origin", ALLOWED_ORIGIN);
  reply.header("vary", "Origin");
};

const textField = (maxLength: number) => ({
  type: "string" as const,
  minLength: 1,
  maxLength,
  pattern: "\\S",
});

export const volunteerBody = {
  type: "object" as const,
  additionalProperties: false,
  required: [
    "name",
    "email",
    "cityCountry",
    "languages",
    "helpAreas",
    "availability",
    "position",
    "consent",
  ],
  properties: {
    name: textField(100),
    email: { type: "string" as const, format: "email", maxLength: 254 },
    phone: { type: "string" as const, maxLength: 30 },
    cityCountry: textField(100),
    languages: {
      type: "array" as const,
      minItems: 1,
      maxItems: 5,
      uniqueItems: true,
      items: { enum: ["en", "fr", "nl", "de", "uk"] as const },
    },
    helpAreas: {
      type: "array" as const,
      maxItems: 5,
      uniqueItems: true,
      items: {
        enum: ["events", "translation", "design", "outreach", "other"] as const,
      },
    },
    helpNote: { type: "string" as const, maxLength: 1000 },
    availability: textField(500),
    position: textField(200),
    consent: { type: "boolean" as const, const: true },
    website: { const: "" as const },
  },
};

export const registerVolunteer = (
  app: FastifyInstance,
  store: StoreVolunteer,
): void => {
  app.options(
    "/volunteer-applications",
    { onRequest: originGuard },
    async (_request, reply) => {
      return reply
        .code(204)
        .header("access-control-allow-methods", "POST")
        .header("access-control-allow-headers", "content-type")
        .header("access-control-max-age", "600")
        .send();
    },
  );

  app.post(
    "/volunteer-applications",
    {
      bodyLimit: 8192,
      onRequest: originGuard,
      schema: { body: volunteerBody },
    },
    async (request, reply) => {
      const body = request.body as Record<string, unknown> & {
        website?: string;
      };
      const { website: _website, ...record } = body;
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
