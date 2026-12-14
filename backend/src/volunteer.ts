import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { applyAllowedOriginCors, type OriginCheck } from "./allowedOriginCors.js";
import { parsePositions, type ReadPositions } from "./positions.js";

export type StoreVolunteer = (
  record: Record<string, unknown>,
) => Promise<string>;

const originGuard =
  (isAllowedOrigin: OriginCheck) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (
      !applyAllowedOriginCors(request, reply, isAllowedOrigin, "require-allowed")
    ) {
      return reply.code(403).send({ error: "origin_not_allowed" });
    }
  };

export const rateLimiter = (max: number, windowMs: number) => {
  const buckets = new Map<string, { n: number; reset: number }>();

  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const now = Date.now();
    const ip = request.ip;
    let entry = buckets.get(ip);
    if (!entry || entry.reset <= now) {
      if (entry) {
        buckets.delete(ip);
      }
      // shortcut: oldest key evicted at 10 000 IPs and IPv6 hosts can rotate addresses; upgrade to /64 keys or Cloudflare rate rules if abused.
      if (buckets.size >= 10_000) {
        const oldest = buckets.keys().next().value;
        if (oldest !== undefined) {
          buckets.delete(oldest);
        }
      }
      entry = { n: 0, reset: now + windowMs };
      buckets.set(ip, entry);
    }
    entry.n += 1;
    if (entry.n > max) {
      return reply
        .code(429)
        .header(
          "retry-after",
          String(Math.ceil((entry.reset - now) / 1000)),
        )
        .send({ error: "rate_limited" });
    }
  };
};

const honeypot = async (
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> => {
  const body = request.body as { website?: string } | undefined;
  const website = body?.website;
  if (website !== undefined && website !== "") {
    return reply.code(201).send({ id: randomUUID() });
  }
};

const textField = (maxLength: number) => ({
  type: "string" as const,
  minLength: 1,
  maxLength,
  pattern: "\\S",
});

/** Drive collection schema still requires availability with minLength 1 when absent. */
const availabilityForStorage = (raw: unknown): string => {
  if (typeof raw !== "string") {
    return " ";
  }
  const trimmed = raw.trim();
  return trimmed === "" ? " " : trimmed;
};

export const volunteerBody = {
  type: "object" as const,
  additionalProperties: false,
  required: [
    "name",
    "email",
    "cityCountry",
    "languages",
    "helpAreas",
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
    availability: { type: "string" as const, maxLength: 500 },
    position: textField(200),
    consent: { type: "boolean" as const, const: true },
    website: { const: "" as const },
  },
};

export const registerVolunteer = (
  app: FastifyInstance,
  store: StoreVolunteer,
  readPositions: ReadPositions,
  isAllowedOrigin: OriginCheck,
): void => {
  const limit = rateLimiter(10, 60 * 60 * 1000);
  const guard = originGuard(isAllowedOrigin);

  app.options(
    "/volunteer-applications",
    { onRequest: guard },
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
      onRequest: [guard, limit],
      preValidation: honeypot,
      schema: { body: volunteerBody },
    },
    async (request, reply) => {
      const body = request.body as Record<string, unknown> & {
        website?: string;
      };
      const { website: _website, ...record } = body;
      const position = (record.position as string).trim();
      let titles: Set<string>;
      try {
        const positions = parsePositions(await readPositions(), request.log);
        titles = new Set(positions.map((p) => p.title));
      } catch (err) {
        request.log.error({ err }, "positions read failed");
        return reply.code(503).send({ error: "positions_unavailable" });
      }
      if (!titles.has(position)) {
        return reply.code(400).send({
          error: "validation_failed",
          fields: { position: "enum" },
        });
      }
      try {
        const id = await store({
          ...record,
          position,
          availability: availabilityForStorage(record.availability),
        });
        return reply.code(201).send({ id });
      } catch (err) {
        request.log.error({ err }, "volunteer store failed");
        return reply.code(503).send({ error: "storage_unavailable" });
      }
    },
  );
};
