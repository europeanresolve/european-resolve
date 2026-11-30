import Fastify from "fastify";
import { config } from "./config.js";
import { createRecord } from "./services/storage.js";
import { registerVolunteer, type StoreVolunteer } from "./volunteer.js";

export const buildApp = (opts: {
  logger?: boolean;
  storeVolunteer?: StoreVolunteer;
} = {}) => {
  const app = Fastify({ logger: opts.logger ?? false });
  app.get("/health", async () => ({ status: "ok" }));
  registerVolunteer(
    app,
    opts.storeVolunteer ??
      ((record) =>
        createRecord(config.storage, "volunteer-applications", record)),
  );
  return app;
};