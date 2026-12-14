import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.js";

const WORKBOOK = "/v1/content/work/work.xlsx";

const RUN_ROW = {
  Slug: "run-for-ukraine-2026",
  Name: "Run for Ukraine 2026",
  Status: "completed",
  Beneficiary: "Hurkit",
  "As of": "2026-09-12",
  Published: true,
  "OPSEC checked": "SO",
};

const STAT_ROW = {
  Campaign: "run-for-ukraine-2026",
  Value: 12,
  Unit: "stations",
  Label: "charging stations funded",
  Order: 1,
};

describe("GET /campaigns (SRC-04)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("SRC-04 tracer: serves a published campaign with its stats read through the drive API", async () => {
    vi.stubEnv("STORAGE_API_URL", "http://drive.internal:8080");
    vi.stubEnv("STORAGE_API_KEY", "test-key");
    vi.stubEnv("WORK_WORKBOOK_PATH", WORKBOOK);
    vi.resetModules();

    const sheet = (name: string, items: unknown[]) =>
      new Response(
        JSON.stringify({ name, rowCount: items.length + 1, items, nextCursor: null }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    const fetchMock = vi.fn(async (url: string) => {
      if (url === `http://drive.internal:8080${WORKBOOK}/Campaigns`) {
        return sheet("Campaigns", [RUN_ROW]);
      }
      if (url === `http://drive.internal:8080${WORKBOOK}/Campaign%20stats`) {
        return sheet("Campaign stats", [STAT_ROW]);
      }
      return new Response("{}", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await app.inject({ method: "GET", url: "/campaigns" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      campaigns: [
        {
          slug: "run-for-ukraine-2026",
          name: "Run for Ukraine 2026",
          status: "completed",
          beneficiary: "Hurkit",
          asOf: "2026-09-12",
          stats: [{ value: 12, unit: "stations", label: "charging stations funded" }],
        },
      ],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const call of fetchMock.mock.calls as unknown as [string, RequestInit][]) {
      expect(call[1].headers).toEqual({ authorization: "Bearer test-key" });
      expect(call[1].signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("SRC-04 tracer: reads the tabs again on every request", async () => {
    const readWorkSheet = vi
      .fn()
      .mockImplementationOnce(async () => [RUN_ROW])
      .mockImplementationOnce(async () => [STAT_ROW])
      .mockImplementation(async () => []);
    const app = buildApp({ readWorkSheet });

    const first = await app.inject({ method: "GET", url: "/campaigns" });
    const second = await app.inject({ method: "GET", url: "/campaigns" });

    expect(first.json().campaigns).toHaveLength(1);
    expect(second.json()).toEqual({ campaigns: [] });
    expect(readWorkSheet).toHaveBeenCalledTimes(4);
  });
});
