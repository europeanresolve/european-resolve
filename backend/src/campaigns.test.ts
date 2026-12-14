import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.js";
import { parseCampaignStats, parseCampaigns } from "./campaigns.js";
import { CAMPAIGN_ROWS, STAT_ROWS, type SheetRow } from "./fixtures/work.js";

const WORKBOOK = "/v1/content/work/work.xlsx";

const RUN_ROW = CAMPAIGN_ROWS[0]!;
const STAT_ROW = STAT_ROWS[0]!;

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

const RUN = "run-for-ukraine-2026";
const run = (over: SheetRow = {}): SheetRow => ({ ...CAMPAIGN_ROWS[0], ...over });
const stat = (over: SheetRow = {}): SheetRow => ({ ...STAT_ROWS[0], ...over });
const without = (rows: SheetRow[], key: string): SheetRow[] =>
  rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== key)));

describe("parseCampaigns (SRC-04, SRC-05, SRC-06, SRC-07)", () => {
  it("SRC-04 serves Published true, yes and TRUE; skips false, null, no and 1 without a warning", () => {
    const warn = vi.fn();
    for (const p of [true, "yes", " TRUE "]) {
      expect(parseCampaigns([run({ Published: p })], { warn })).toHaveLength(1);
    }
    for (const p of [false, null, "no", 1]) {
      expect(
        parseCampaigns([run({ Published: p, Slug: "Bad Slug" })], { warn }),
      ).toEqual([]);
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("SRC-06 skips a published row without OPSEC initials", () => {
    for (const v of [null, "", "   ", true]) {
      const warn = vi.fn();
      expect(parseCampaigns([run({ "OPSEC checked": v })], { warn })).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]![0]).toContain("row 2");
      expect(warn.mock.calls[0]![0]).toContain("not OPSEC-checked");
    }
    const warn = vi.fn();
    expect(parseCampaigns([run()], { warn })).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it("SRC-05 throws when a required column is missing", () => {
    for (const col of ["Slug", "Name", "Status", "Published", "OPSEC checked"]) {
      expect(() =>
        parseCampaigns(without([run()], col), { warn: vi.fn() }),
      ).toThrow(`campaigns sheet missing column ${col.toLowerCase()}`);
    }
  });

  it("SRC-05 validates and de-duplicates slugs", () => {
    const cases: [string, string | null][] = [
      ["Bad Slug", "invalid slug"],
      ["-a", "invalid slug"],
      ["a-", "invalid slug"],
      ["a--b", "invalid slug"],
      ["A", "invalid slug"],
      ["404", "reserved slug"],
      ["a", null],
      ["404-recap", null],
    ];
    for (const [slug, warning] of cases) {
      const warn = vi.fn();
      const out = parseCampaigns([run({ Slug: slug })], { warn });
      if (warning) {
        expect(out).toEqual([]);
        expect(warn.mock.calls[0]![0]).toContain(warning);
      } else {
        expect(out).toHaveLength(1);
        expect(warn).not.toHaveBeenCalled();
      }
    }
    const warn = vi.fn();
    const out = parseCampaigns([run(), run({ Name: "Second" })], { warn });
    expect(out.map((c) => c.name)).toEqual(["Run for Ukraine 2026"]);
    expect(warn.mock.calls[0]![0]).toContain("row 3 skipped: duplicate slug");
  });

  it("SRC-05 validates name, status and beneficiary", () => {
    const warn = vi.fn();
    expect(parseCampaigns([run({ Name: null })], { warn })).toEqual([]);
    expect(warn.mock.calls[0]![0]).toContain("missing name");
    expect(parseCampaigns([run({ Status: " Completed " })], { warn })[0]!.status).toBe(
      "completed",
    );
    expect(parseCampaigns([run({ Status: "paused" })], { warn })).toEqual([]);
    expect(warn.mock.calls[1]![0]).toContain("unknown status");
    expect(parseCampaigns([run({ Beneficiary: 5 })], { warn })).toEqual([]);
    expect(warn.mock.calls[2]![0]).toContain("invalid beneficiary type");
    expect(parseCampaigns([run({ Beneficiary: "" })], { warn })[0]!.beneficiary).toBeNull();
  });

  it("SRC-07 takes the calendar date of As of and refuses text and impossible dates", () => {
    const warn = vi.fn();
    for (const v of ["2026-09-12", "2026-09-12T23:30:00.000Z", "2026-09-12T00:30:00.000Z"]) {
      expect(parseCampaigns([run({ "As of": v })], { warn })[0]!.asOf).toBe("2026-09-12");
    }
    expect(parseCampaigns([run({ "As of": null })], { warn })[0]!.asOf).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    for (const v of ["12/09/2026", "2026-02-30"]) {
      expect(parseCampaigns([run({ "As of": v })], { warn })).toEqual([]);
      expect(warn.mock.calls.at(-1)![0]).toContain("invalid as of date");
    }
  });

  it("SRC-05 reports the spreadsheet row number and never cell text", () => {
    const warn = vi.fn();
    const blank = Object.fromEntries(Object.keys(CAMPAIGN_ROWS[0]!).map((k) => [k, null]));
    parseCampaigns([run(), blank, run({ Slug: "Bad Slug" })], { warn });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("row 4");
    expect(warn.mock.calls[0]![0]).not.toContain("Bad Slug");
  });

  it("SRC-04 returns [] for no rows and keeps Unicode text unchanged", () => {
    expect(parseCampaigns([], { warn: vi.fn() })).toEqual([]);
    const out = parseCampaigns([run({ Name: "Забіг за Україну 2026" })], { warn: vi.fn() });
    expect(out[0]!.name).toBe("Забіг за Україну 2026");
  });
});

describe("parseCampaignStats (SRC-04, D-02)", () => {
  const published = new Set([RUN]);

  it("SRC-04 keeps numbers as numbers and skips non-numbers", () => {
    const warn = vi.fn();
    const out = parseCampaignStats(
      [12, 0.25, 1500.5].map((Value) => stat({ Value })),
      published,
      { warn },
    );
    expect(out.get(RUN)!.map((s) => s.value)).toEqual([12, 0.25, 1500.5]);
    for (const Value of ["15 000", null]) {
      const w = vi.fn();
      expect(parseCampaignStats([stat({ Value })], published, { warn: w }).get(RUN)).toBeUndefined();
      expect(w.mock.calls[0]![0]).toContain("campaign stats row 2 skipped: value is not a number");
    }
  });

  it("SRC-04 requires a label, keeps unit optional and text unchanged", () => {
    const warn = vi.fn();
    expect(parseCampaignStats([stat({ Label: null })], published, { warn }).size).toBe(0);
    expect(warn.mock.calls[0]![0]).toContain("missing label");
    const out = parseCampaignStats(
      [stat({ Unit: "", Label: "x" }), stat({ Unit: "₴", Label: "зарядних станцій" })],
      published,
      { warn },
    ).get(RUN)!;
    expect(out[0]!.unit).toBeNull();
    expect(out[1]).toEqual({ value: 12, unit: "₴", label: "зарядних станцій" });
  });

  it("SRC-04 orders by Order ascending, no Order last, ties in sheet order", () => {
    const warn = vi.fn();
    const out = parseCampaignStats(
      [
        stat({ Order: 2, Label: "two" }),
        stat({ Order: 1, Label: "one-a" }),
        stat({ Order: null, Label: "none" }),
        stat({ Order: 1, Label: "one-b" }),
      ],
      published,
      { warn },
    ).get(RUN)!;
    expect(out.map((s) => s.label)).toEqual(["one-a", "one-b", "two", "none"]);
    expect(out[0]).not.toHaveProperty("order");
    expect(parseCampaignStats([stat({ Order: "first" })], published, { warn }).size).toBe(0);
    expect(warn.mock.calls.at(-1)![0]).toContain("invalid order");
  });

  it("SRC-04 leaves out stats of unknown or unpublished campaigns", () => {
    const warn = vi.fn();
    const out = parseCampaignStats(
      [stat({ Campaign: "unknown-slug" }), stat({ Campaign: "winter-appeal-draft" })],
      published,
      { warn },
    );
    expect(out.size).toBe(0);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]![0]).toContain("unknown or unpublished campaign");
  });

  it("SRC-05 throws when a required column is missing", () => {
    for (const col of ["Campaign", "Value", "Label"]) {
      expect(() =>
        parseCampaignStats(without([stat()], col), published, { warn: vi.fn() }),
      ).toThrow(`campaign stats sheet missing column ${col.toLowerCase()}`);
    }
  });

  it("SRC-04 prohibition: returns exactly the typed rows, no total, no extra entry", () => {
    const out = parseCampaignStats(STAT_ROWS, published, { warn: vi.fn() });
    expect([...out.keys()]).toEqual([RUN]);
    expect(out.get(RUN)).toEqual([
      { value: 12, unit: "stations", label: "charging stations funded" },
      { value: 15000.5, unit: "₴", label: "зарядних станцій" },
      { value: 340, unit: null, label: "runners" },
    ]);
  });
});

describe("GET /campaigns HTTP surface (SRC-02, SRC-04)", () => {
  const ORIGIN = "https://european-resolve.org";
  const reader = (campaigns: unknown[] = CAMPAIGN_ROWS, stats: unknown[] = STAT_ROWS) =>
    vi.fn(async (tab: string) => (tab === "Campaigns" ? campaigns : stats));
  const get = (readWorkSheet: ReadWorkSheetMock, headers: Record<string, string> = {}) =>
    buildApp({ readWorkSheet, allowedOrigins: [ORIGIN] }).inject({
      method: "GET",
      url: "/campaigns",
      headers,
    });
  type ReadWorkSheetMock = (tab: string) => Promise<unknown[]>;

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("SRC-02 never exposes hidden columns, drafts or OPSEC-pending campaigns", async () => {
    const res = await get(reader());
    const body = JSON.stringify(res.json());
    for (const secret of [
      "SECRET-INTERNAL-NOTE",
      "winter-appeal-draft",
      "pending-campaign",
      "Internal notes",
      "OPSEC",
      "Published",
    ]) {
      expect(body).not.toContain(secret);
    }
    const { campaigns } = res.json();
    expect(campaigns).toHaveLength(1);
    for (const c of campaigns) {
      expect(Object.keys(c).sort()).toEqual(["asOf", "beneficiary", "name", "slug", "stats", "status"]);
      for (const st of c.stats) {
        expect(Object.keys(st).sort()).toEqual(["label", "unit", "value"]);
      }
    }
  });

  it("SRC-04 answers 503 with no-store when a tab is unreadable or a column is missing", async () => {
    const failing = [
      vi.fn(async (tab: string) => {
        if (tab === "Campaigns") throw new Error("sheet read returned 404");
        return STAT_ROWS;
      }),
      vi.fn(async (tab: string) => {
        if (tab === "Campaign stats") throw new Error("sheet read returned 500");
        return CAMPAIGN_ROWS;
      }),
      reader(without(CAMPAIGN_ROWS, "Status")),
    ];
    for (const readWorkSheet of failing) {
      const res = await get(readWorkSheet);
      expect(res.statusCode).toBe(503);
      expect(res.json()).toEqual({ error: "campaigns_unavailable" });
      expect(res.headers["cache-control"]).toBe("no-store");
      expect(String(res.headers.vary)).toMatch(/origin/i);
    }
  });

  it("SRC-04 caches a 200 for 60 s and reads only the two campaign tabs", async () => {
    const readWorkSheet = reader();
    const res = await get(readWorkSheet);
    expect(res.statusCode).toBe(200);
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    expect(readWorkSheet.mock.calls.map((c) => c[0]).sort()).toEqual(["Campaign stats", "Campaigns"]);
  });

  it("SRC-04 reflects an allowed origin, still answers any other origin, and varies on Origin", async () => {
    const allowed = await get(reader(), { origin: ORIGIN });
    expect(allowed.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(String(allowed.headers.vary)).toMatch(/origin/i);
    const evil = await get(reader(), { origin: "https://evil.example" });
    expect(evil.statusCode).toBe(200);
    expect(evil.headers["access-control-allow-origin"]).toBeUndefined();
    expect((await get(reader())).statusCode).toBe(200);
  });

  it("SRC-04 empty: no campaigns gives an empty list and a campaign without stats gives []", async () => {
    const empty = await get(reader([], []));
    expect(empty.statusCode).toBe(200);
    expect(empty.json()).toEqual({ campaigns: [] });
    const noStats = await get(reader(CAMPAIGN_ROWS, []));
    expect(noStats.json().campaigns[0].stats).toEqual([]);
  });

  it("SRC-04 unset WORK_WORKBOOK_PATH answers 503 without a network call", async () => {
    vi.stubEnv("WORK_WORKBOOK_PATH", "");
    vi.resetModules();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await app.inject({ method: "GET", url: "/campaigns" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "campaigns_unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await app.inject({ method: "GET", url: "/health" })).statusCode).toBe(200);
  });
});
