import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { parsePositions } from "./positions.js";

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

  it.each(["Title", "Description", "Time commitment", "Location"])(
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
    ["time commitment", row({ "Time commitment": null })],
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
});