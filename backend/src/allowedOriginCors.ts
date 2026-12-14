import type { FastifyReply, FastifyRequest } from "fastify";

/** Decides whether an Origin header value may read responses and submit the volunteer form. */
export type OriginCheck = (origin: string) => boolean;

/** GET routes (positions, campaigns, activities): missing Origin is allowed; echo ACAO only for allowed origins. */
export type AllowedOriginCorsMode = "reflect-if-allowed" | "require-allowed";

const PREVIEW_LABEL = /^[a-z0-9-]{1,63}$/;

/** Exact origins, plus `https://<one DNS label>.<previewSuffix>` when the suffix is non-empty. */
export const makeOriginCheck = (
  exact: readonly string[],
  previewSuffix: string,
): OriginCheck => {
  const set = new Set(exact);
  const tail = previewSuffix ? `.${previewSuffix}` : "";
  const head = "https://";
  return (origin) => {
    if (set.has(origin)) {
      return true;
    }
    return (
      tail !== "" &&
      origin.startsWith(head) &&
      origin.endsWith(tail) &&
      origin.length > head.length + tail.length &&
      PREVIEW_LABEL.test(origin.slice(head.length, origin.length - tail.length))
    );
  };
};

export const applyAllowedOriginCors = (
  request: FastifyRequest,
  reply: FastifyReply,
  isAllowed: OriginCheck,
  mode: AllowedOriginCorsMode,
): boolean => {
  reply.header("vary", "Origin");
  const origin = request.headers.origin;
  if (mode === "require-allowed") {
    if (origin === undefined || !isAllowed(origin)) {
      return false;
    }
    reply.header("access-control-allow-origin", origin);
    return true;
  }
  if (origin && isAllowed(origin)) {
    reply.header("access-control-allow-origin", origin);
  }
  return true;
};
