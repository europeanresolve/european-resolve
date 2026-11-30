import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";

const SHEET_PATH = "/v1/content/volunteering/positions.xlsx/Open";

const ROW_EVENT = {
  Title: "Event volunteer",
  Description: "Help on the day of an event",
  "Time commitment": "4 hours per event",
  Location: "Brussels",
  Deadline: "2026-12-15",
};

const ROW_TRANSLATOR = {
  Title: "Translator",
  Description: "Translate event pages into Ukrainian",
  "Time commitment": "2 hours per week",
  Location: "Remote",
  Deadline: null,
};

describe("GET /positions (POS-01)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("serves the sheet rows read through the drive API", async () => {
    vi.stubEnv("STORAGE_API_URL", "http://drive.internal:8080");
    vi.stubEnv("STORAGE_API_KEY", "test-key");
    vi.stubEnv("POSITIONS_SHEET_PATH", SHEET_PATH);
    vi.resetModules();

    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          name: "Open",
          rowCount: 3,
          items: [ROW_EVENT, ROW_TRANSLATOR],
          nextCursor: null,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await app.inject({ method: "GET", url: "/positions" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      positions: [
        {
          title: "Event volunteer",
          description: "Help on the day of an event",
          timeCommitment: "4 hours per event",
          location: "Brussels",
          deadline: "2026-12-15",
        },
        {
          title: "Translator",
          description: "Translate event pages into Ukrainian",
          timeCommitment: "2 hours per week",
          location: "Remote",
          deadline: null,
        },
      ],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://drive.internal:8080${SHEET_PATH}`);
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    expect(init.method).toBeUndefined();
    expect(init.signal).toBeInstanceOf(AbortSignal);

    await app.close();
  });

  it("reads the sheet again on every request", async () => {
    const readPositions = vi
      .fn()
      .mockResolvedValueOnce([ROW_EVENT])
      .mockResolvedValueOnce([ROW_EVENT, ROW_TRANSLATOR])
      .mockResolvedValueOnce([ROW_TRANSLATOR]);

    const app = buildApp({ readPositions });

    const res1 = await app.inject({ method: "GET", url: "/positions" });
    const res2 = await app.inject({ method: "GET", url: "/positions" });
    const res3 = await app.inject({ method: "GET", url: "/positions" });

    expect(res1.statusCode).toBe(200);
    expect(res2.statusCode).toBe(200);
    expect(res3.statusCode).toBe(200);
    expect(res1.json().positions.map((p: { title: string }) => p.title)).toEqual(
      ["Event volunteer"],
    );
    expect(res2.json().positions.map((p: { title: string }) => p.title)).toEqual(
      ["Event volunteer", "Translator"],
    );
    expect(res3.json().positions.map((p: { title: string }) => p.title)).toEqual(
      ["Translator"],
    );
    expect(readPositions).toHaveBeenCalledTimes(3);

    await app.close();
  });
});