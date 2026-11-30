import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { parsePositions } from "./positions.js";
import { readSheet } from "./services/storage.js";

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

const row = (overrides: Record<string, unknown>) => ({ ...ROW_EVENT, ...overrides });

const expectedEvent = {
  title: "Event volunteer",
  description: "Help on the day of an event",
  timeCommitment: "4 hours per event",
  location: "Brussels",
  deadline: "2026-12-15",
};

describe("parsePositions (D-04 to D-08)", () => {
  it("matches headers ignoring case and spaces", () => {
    const warn = vi.fn();
    const rows = [
      {
        " TITLE ": "Event volunteer",
        description: "Help on the day of an event",
        "Time  Commitment": "4 hours per event",
        LOCATION: "Brussels",
        " deadline ": "2026-12-15",
      },
    ];
    expect(parsePositions(rows, { warn })).toEqual([expectedEvent]);
  });

  it.each(["Title", "Description", "Location"])(
    "throws when sheet is missing column %s",
    (column) => {
      const warn = vi.fn();
      const base = { ...ROW_EVENT };
      delete (base as Record<string, unknown>)[column];
      expect(() => parsePositions([base], { warn })).toThrow(
        `positions sheet missing column ${column.toLowerCase()}`,
      );
    },
  );

  it("missing Time commitment column serves rows with null timeCommitment", () => {
    const warn = vi.fn();
    const { "Time commitment": _t, ...withoutTime } = ROW_EVENT;
    void _t;
    expect(parsePositions([withoutTime], { warn })).toEqual([
      { ...expectedEvent, timeCommitment: null },
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("empty or missing time commitment cell is null, not skipped", () => {
    const warn = vi.fn();
    expect(
      parsePositions(
        [row({ "Time commitment": null }), { ...ROW_TRANSLATOR, "Time commitment": "  " }],
        { warn },
      ),
    ).toEqual([
      { ...expectedEvent, timeCommitment: null },
      {
        title: "Translator",
        description: "Translate event pages into Ukrainian",
        timeCommitment: null,
        location: "Remote",
        deadline: null,
      },
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("skips row when time commitment is not a string", () => {
    const warn = vi.fn();
    const bad = row({ "Time commitment": true });
    expect(parsePositions([ROW_EVENT, bad], { warn })).toEqual([expectedEvent]);
    expect(String(warn.mock.calls[0]![0])).toContain(
      "invalid time commitment type",
    );
  });

  it("missing Deadline column gives null deadlines", () => {
    const warn = vi.fn();
    const { Deadline: _d, ...withoutDeadline } = ROW_EVENT;
    void _d;
    expect(parsePositions([withoutDeadline], { warn })).toEqual([
      { ...expectedEvent, deadline: null },
    ]);
  });

  it.each([
    ["description", row({ Description: null })],
    ["location", row({ Location: "  " })],
    ["title", row({ Title: "" })],
  ])(
    "skips row missing %s with row-number-only warning",
    (column, incomplete) => {
      const warn = vi.fn();
      const result = parsePositions([ROW_EVENT, incomplete], { warn });
      expect(result).toEqual([expectedEvent]);
      expect(warn).toHaveBeenCalledTimes(1);
      const message = String(warn.mock.calls[0]![0]);
      expect(message).toContain("row 3");
      expect(message).toContain(column);
      expect(message).not.toContain("Brussels");
    },
  );

  it("blank rows are skipped silently", () => {
    const warn = vi.fn();
    const allNull = {
      Title: null,
      Description: null,
      "Time commitment": null,
      Location: null,
      Deadline: null,
    };
    const allWhitespace = {
      Title: "  ",
      Description: "  ",
      "Time commitment": "  ",
      Location: "  ",
      Deadline: "  ",
    };
    expect(parsePositions([allNull, allWhitespace, ROW_EVENT], { warn })).toEqual(
      [expectedEvent],
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it.each(["rolling", "15/12/2026", 45678, true])(
    "skips row with invalid deadline %s",
    (deadline) => {
      const warn = vi.fn();
      const invalid = row({ Deadline: deadline });
      expect(parsePositions([invalid], { warn })).toEqual([]);
      const message = String(warn.mock.calls[0]![0]);
      expect(message).toContain("row 2");
      expect(message).toContain("deadline");
    },
  );

  it("reduces deadline forms", () => {
    const warn = vi.fn();
    expect(
      parsePositions([row({ Deadline: "2026-12-15T10:30:00.000Z" })], { warn }),
    ).toEqual([{ ...expectedEvent, deadline: "2026-12-15" }]);
    expect(
      parsePositions([row({ Deadline: "2026-12-15" })], { warn }),
    ).toEqual([{ ...expectedEvent, deadline: "2026-12-15" }]);
    expect(parsePositions([row({ Deadline: "  " })], { warn })).toEqual([
      { ...expectedEvent, deadline: null },
    ]);
    expect(parsePositions([row({ Deadline: null })], { warn })).toEqual([
      { ...expectedEvent, deadline: null },
    ]);
    expect(parsePositions([row({ Deadline: "2020-01-01" })], { warn })).toEqual(
      [{ ...expectedEvent, deadline: "2020-01-01" }],
    );
  });

  it("first duplicate title wins", () => {
    const warn = vi.fn();
    const duplicate = row({
      Title: " Event volunteer ",
      Location: "Ghent",
    });
    const result = parsePositions([ROW_EVENT, duplicate], { warn });
    expect(result).toEqual([expectedEvent]);
    const message = String(warn.mock.calls[0]![0]);
    expect(message).toContain("row 3");
    expect(message).toContain("duplicate");
  });

  it.each([null, "x", ["a"]])("throws on non-object row %s", (bad) => {
    const warn = vi.fn();
    expect(() => parsePositions([ROW_EVENT, bad], { warn })).toThrow();
  });

  it("an empty sheet is valid", () => {
    const warn = vi.fn();
    expect(parsePositions([], { warn })).toEqual([]);
  });

  it("skips a row when a required column is not a string", () => {
    const warn = vi.fn();
    const badTitle = row({ Title: true });
    expect(parsePositions([badTitle, ROW_EVENT], { warn })).toEqual([expectedEvent]);
    expect(String(warn.mock.calls[0]![0])).toContain("invalid title type");
  });

  it("reads column headers from the union of all rows when the first row is sparse", () => {
    const warn = vi.fn();
    const sparseHeader = { Title: "Sparse header row" };
    const full = row({ Title: "Event volunteer" });
    expect(() => parsePositions([sparseHeader, full], { warn })).not.toThrow();
    expect(parsePositions([sparseHeader, full], { warn })).toEqual([
      expectedEvent,
    ]);
  });

  it("skips rows with impossible calendar deadlines", () => {
    const warn = vi.fn();
    expect(parsePositions([row({ Deadline: "2026-02-31" })], { warn })).toEqual([]);
    expect(String(warn.mock.calls[0]![0])).toContain("invalid deadline");
  });
});

const ORIGIN = "https://european-resolve.org";
const PREVIEW = "https://abc123.european-resolve.pages.dev";
const STORAGE = { url: "http://drive.internal:8080", apiKey: "test-key" };

describe("GET /positions HTTP surface (D-14, D-17 to D-20)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reader failure answers 503", async () => {
    const readPositions = vi.fn().mockRejectedValue(new Error("sheet read returned 500"));
    const app = buildApp({ readPositions });
    const res = await app.inject({ method: "GET", url: "/positions" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "positions_unavailable" });
    expect(res.headers["cache-control"]).toBe("no-store");
    await app.close();
  });

  it("missing required column answers 503", async () => {
    const missingLocation = {
      Title: "Event volunteer",
      Description: "Help on the day of an event",
      "Time commitment": "4 hours per event",
    };
    const app = buildApp({ readPositions: async () => [missingLocation] });
    const res = await app.inject({ method: "GET", url: "/positions" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "positions_unavailable" });
    expect(res.headers["cache-control"]).toBe("no-store");
    await app.close();
  });

  it.each([401, 403, 404, 500, 502, 503])(
    "drive API status %s answers 503 without upstream body",
    async (status) => {
      const fetchMock = vi.fn(async () =>
        new Response(JSON.stringify({ title: "upstream detail" }), { status }),
      );
      vi.stubGlobal("fetch", fetchMock);
      const app = buildApp({
        readPositions: () => readSheet(STORAGE, SHEET_PATH),
      });
      const res = await app.inject({ method: "GET", url: "/positions" });
      expect(res.statusCode).toBe(503);
      expect(res.json()).toEqual({ error: "positions_unavailable" });
      expect(res.body).not.toContain("upstream detail");
      await app.close();
    },
  );

  it.each([
    ["non-JSON", async () => new Response("<html>oops</html>", { status: 200 })],
    [
      "no items",
      async () =>
        new Response(JSON.stringify({ name: "Open", rowCount: 1 }), {
          status: 200,
        }),
    ],
    ["fetch failed", async () => Promise.reject(new TypeError("fetch failed"))],
    [
      "timeout",
      async () => {
        const err = new DOMException("The operation timed out.", "TimeoutError");
        return Promise.reject(err);
      },
    ],
  ])("unreadable body %s answers 503", async (_label, responseFactory) => {
    vi.stubGlobal("fetch", vi.fn(responseFactory));
    const app = buildApp({
      readPositions: () => readSheet(STORAGE, SHEET_PATH),
    });
    const res = await app.inject({ method: "GET", url: "/positions" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "positions_unavailable" });
    await app.close();
  });

  it("empty valid sheet", async () => {
    const app = buildApp({ readPositions: async () => [] });
    const res = await app.inject({ method: "GET", url: "/positions" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ positions: [] });
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    await app.close();
  });

  it("no Origin", async () => {
    const app = buildApp({ readPositions: async () => [ROW_EVENT] });
    const res = await app.inject({ method: "GET", url: "/positions" });
    expect(res.statusCode).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers.vary).toContain("Origin");
    await app.close();
  });

  it("other origin is served without CORS", async () => {
    const app = buildApp({ readPositions: async () => [ROW_EVENT] });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: "https://evil.example" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers.vary).toContain("Origin");
    await app.close();
  });

  it("allowed origin", async () => {
    const app = buildApp({ readPositions: async () => [ROW_EVENT] });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: ORIGIN },
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(res.headers["access-control-allow-credentials"]).toBeUndefined();
    await app.close();
  });

  it("extra origin", async () => {
    const readPositions = async () => [ROW_EVENT];
    const extra = buildApp({
      readPositions,
      allowedOrigins: [ORIGIN, PREVIEW],
    });
    const extraRes = await extra.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: PREVIEW },
    });
    expect(extraRes.headers["access-control-allow-origin"]).toBe(PREVIEW);

    const defaults = buildApp({ readPositions });
    const defaultRes = await defaults.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: PREVIEW },
    });
    expect(defaultRes.headers["access-control-allow-origin"]).toBeUndefined();

    await extra.close();
    await defaults.close();
  });

  it("503 keeps CORS", async () => {
    const app = buildApp({
      readPositions: vi.fn().mockRejectedValue(new Error("fail")),
    });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: ORIGIN },
    });
    expect(res.statusCode).toBe(503);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(res.headers.vary).toContain("Origin");
    await app.close();
  });

  it("no rate limit", async () => {
    const app = buildApp({ readPositions: async () => [ROW_EVENT] });
    for (let i = 0; i < 15; i++) {
      const res = await app.inject({
        method: "GET",
        url: "/positions",
        remoteAddress: "203.0.113.10",
      });
      expect(res.statusCode).toBe(200);
    }
    await app.close();
  });

  it("parses EXTRA_ALLOWED_ORIGINS", async () => {
    vi.stubEnv(
      "EXTRA_ALLOWED_ORIGINS",
      " https://a.pages.dev, ,https://b.pages.dev",
    );
    vi.resetModules();
    const { config: cfg } = await import("./config.js");
    expect(cfg.http.allowedOrigins).toEqual([
      "https://european-resolve.org",
      "https://a.pages.dev",
      "https://b.pages.dev",
    ]);

    vi.stubEnv("EXTRA_ALLOWED_ORIGINS", "");
    vi.resetModules();
    const { config: emptyCfg } = await import("./config.js");
    expect(emptyCfg.http.allowedOrigins).toEqual(["https://european-resolve.org"]);
  });
});