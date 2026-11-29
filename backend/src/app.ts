import Fastify from "fastify";

export const buildApp = (opts: { logger?: boolean } = {}) => {
  const app = Fastify({ logger: opts.logger ?? false });
  app.get("/health", async () => ({ status: "ok" }));
  return app;
};
