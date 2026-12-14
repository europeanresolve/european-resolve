import type { FastifyReply, FastifyRequest } from "fastify";

/** Decides whether an Origin header value may read responses and submit the volunteer form. */
export type OriginCheck = (origin: string) => boolean;

/** GET routes (positions, campaigns, activities): missing Origin is allowed; echo ACAO only for allowed origins. */
export type AllowedOriginCorsMode = "reflect-if-allowed" | "require-allowed";

// Three or more labels keeps a value such as pages.dev from opening CORS to every Pages site.
const PREVIEW_SUFFIX = /^[a-z0-9-]+(\.[a-z0-9-]+){2,}$/;
const PREVIEW_LABEL = /^[a-z0-9-]{1,63}$/;

/** Exact origins, plus `https://<one DNS label>.<previewSuffix>` when the suffix is non-empty. */
export const makeOriginCheck = (
  exact: readonly string[],
  previewSuffix: string,
): OriginCheck => {
  if (previewSuffix && !PREVIEW_SUFFIX.test(previewSuffix)) {
    throw new Error(
      "PREVIEW_ORIGIN_SUFFIX must be a hostname with at least three labels, such as european-resolve.pages.dev",
    );
  }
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
