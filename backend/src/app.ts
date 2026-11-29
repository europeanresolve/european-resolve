import Fastify from "fastify";

export const buildApp = (opts: { logger?: boolean } = {}) => {
  return Fastify({ logger: opts.logger ?? false });
};
