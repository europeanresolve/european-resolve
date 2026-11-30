import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";

export const ORIGIN = "https://european-resolve.org";

export const valid = {
  name: "Olena Kovalenko",
  email: "olena@example.org",
  cityCountry: "Brussels, Belgium",
  languages: ["uk", "en"],
  helpAreas: ["events"],
  availability: "Weekends",
  position: "Event volunteer",
  consent: true,
};

export const setup = (
  store = vi.fn().mockResolvedValue("rec-1"),
): { app: FastifyInstance; store: ReturnType<typeof vi.fn> } => {
  const app = buildApp({ storeVolunteer: store });
  return { app, store };
};

export const post = async (
  app: FastifyInstance,
  payload: typeof valid,
  headers: Record<string, string> = {},
  remoteAddress?: string,
) => {
  return app.inject({
    method: "POST",
    url: "/volunteer-applications",
    payload,
    headers: { origin: ORIGIN, ...headers },
    remoteAddress,
  });
};

describe("POST /volunteer-applications", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("stores a valid submission through the drive API and returns only the id", async () => {
    vi.stubEnv("STORAGE_API_URL", "http://drive.internal:8080");
    vi.stubEnv("STORAGE_API_KEY", "test-key");
    vi.resetModules();

    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ...valid,
          id: "rec-1",
          createdAt: "2026-11-30T10:00:00.000Z",
          updatedAt: "2026-11-30T10:00:00.000Z",
        }),
        { status: 201, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: "rec-1" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://drive.internal:8080/v1/volunteer-applications");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    expect(headers["content-type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual(valid);

    await app.close();
  });

  it("stores a valid submission once via the injected store", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: "rec-1" });
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(valid);

    await app.close();
  });

  it("returns 503 storage_unavailable when storage fails and does not retry", async () => {
    const store = vi
      .fn()
      .mockRejectedValue(new Error("storage create returned 500"));
    const { app } = setup(store);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "storage_unavailable" });
    expect(res.body).not.toContain("olena@example.org");
    expect(store).toHaveBeenCalledTimes(1);

    await app.close();
  });
});