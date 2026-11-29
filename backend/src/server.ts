import { buildApp } from "./app.js";

const app = buildApp({ logger: true });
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
