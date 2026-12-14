import { afterEach, describe, expect, it, vi } from "vitest";
import { CAMPAIGN_ROWS, type SheetRow } from "./fixtures/work.js";

const WORKBOOK = "/v1/content/work/work.xlsx";

const ROUNDTABLE_ROW: SheetRow = {
  Slug: "brussels-roundtable",
  Date: "2026-11-20",
  Title: "Roundtable on energy resilience",
  Category: "event",
  Impact: "40 policy makers briefed",
  Summary: "A closed briefing for 40 policy makers on keeping Ukrainian cities powered.",
  Campaign: "run-for-ukraine-2026",
  Place: "Brussels",
  "Our role": "Co-organiser",
  Published: true,
  "OPSEC checked": "SO",
};

describe("GET /activities (SRC-01)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("SRC-01 tracer: serves a published activity read through the drive API", async () => {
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
      if (url === `http://drive.internal:8080${WORKBOOK}/Activities`) {
        return sheet("Activities", [ROUNDTABLE_ROW]);
      }
      if (url === `http://drive.internal:8080${WORKBOOK}/Campaigns`) {
        return sheet("Campaigns", [CAMPAIGN_ROWS[0]]);
      }
      return new Response("{}", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await app.inject({ method: "GET", url: "/activities" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      activities: [
        {
          slug: "brussels-roundtable",
          title: "Roundtable on energy resilience",
          date: "2026-11-20",
          category: "Event",
          impact: "40 policy makers briefed",
          summary:
            "A closed briefing for 40 policy makers on keeping Ukrainian cities powered.",
          campaign: "run-for-ukraine-2026",
        },
      ],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const call of fetchMock.mock.calls as unknown as [string, RequestInit][]) {
      expect(call[0]).not.toContain("Campaign%20stats");
      expect(call[1].headers).toEqual({ authorization: "Bearer test-key" });
    }
  });
});
