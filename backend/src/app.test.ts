import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

describe("buildApp", () => {
  it("GET /health returns 200 ok", async () => {
    const app = buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
    await app.close();
  });

  it("unknown route is 404", async () => {
    const app = buildApp();
    const res = await app.inject({ url: "/nope" });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});
