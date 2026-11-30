import { buildApp } from "./app.js";
import { config } from "./config.js";

// Volunteer submissions and open positions need storage; DMARC/email scripts import config without these vars.
if (!config.storage.url || !config.storage.apiKey || !config.storage.positionsPath) {
  throw new Error(
    "STORAGE_API_URL, STORAGE_API_KEY and POSITIONS_SHEET_PATH are required",
  );
}

const app = buildApp({ logger: true, trustProxy: config.http.trustProxy });
const port = Number(process.env.PORT) || 3000;
// Fastify defaults to localhost, which a container port mapping cannot reach.
const host = process.env.HOST ?? "0.0.0.0";

// Fastify installs no signal handlers; without these docker stop ends in SIGKILL (exit 137).
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    app.close().then(
      () => process.exit(0),
      () => process.exit(1),
    );
  });
}

await app.listen({ port, host });
