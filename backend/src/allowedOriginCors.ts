import type { FastifyReply, FastifyRequest } from "fastify";

/** GET /positions: missing Origin is allowed; echo ACAO only for allowed origins. */
export type AllowedOriginCorsMode = "reflect-if-allowed" | "require-allowed";

export const applyAllowedOriginCors = (
  request: FastifyRequest,
  reply: FastifyReply,
  allowed: ReadonlySet<string>,
  mode: AllowedOriginCorsMode,
): boolean => {
  reply.header("vary", "Origin");
  const origin = request.headers.origin;
  if (mode === "require-allowed") {
    if (origin === undefined || !allowed.has(origin)) {
      return false;
    }
    reply.header("access-control-allow-origin", origin);
    return true;
  }
  if (origin && allowed.has(origin)) {
    reply.header("access-control-allow-origin", origin);
  }
  return true;
};