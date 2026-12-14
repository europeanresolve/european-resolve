import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.js";
import { ACTIVITY_CATEGORIES, parseActivities, stripImages } from "./activities.js";
import {
  ACTIVITY_ROWS,
  ACTIVITY_SECRET_MARKERS,
  CAMPAIGN_ROWS,
  STAT_ROWS,
  type SheetRow,
} from "./fixtures/work.js";

const WORKBOOK = "/v1/content/work/work.xlsx";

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
        return sheet("Activities", [ACTIVITY_ROWS[0]]);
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

const RUN = "run-for-ukraine-2026";
const published = new Set([RUN]);
const row = (over: SheetRow = {}): SheetRow => ({ ...ACTIVITY_ROWS[1], ...over });
const without = (rows: SheetRow[], key: string): SheetRow[] =>
  rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== key)));
const parse = (rows: SheetRow[]) => {
  const warn = vi.fn();
  const out = parseActivities(rows, published, { warn });
  return { out, warn };
};
const warnings = (warn: ReturnType<typeof vi.fn>): string[] =>
  warn.mock.calls.map((c) => String(c[0]));

describe("parseActivities publish gates (SRC-02, SRC-05, SRC-06, SRC-07)", () => {
  it("SRC-02 skips drafts silently, even with a bad slug or no OPSEC initials; serves yes and TRUE", () => {
    for (const p of [false, null, "no", 1]) {
      const { out, warn } = parse([
        row({ Published: p, Slug: "Bad Slug", "OPSEC checked": null }),
      ]);
      expect(out).toEqual([]);
      expect(warn).not.toHaveBeenCalled();
    }
    for (const p of ["yes", " TRUE "]) {
      expect(parse([row({ Published: p })]).out).toHaveLength(1);
    }
  });

  it.each(ACTIVITY_CATEGORIES)(
    "SRC-06 holds back a published %s without OPSEC initials, serves it with initials",
    (category) => {
      for (const opsec of [null, "", "   ", true]) {
        const { out, warn } = parse([row({ Category: category, "OPSEC checked": opsec })]);
        expect(out).toEqual([]);
        expect(warnings(warn)).toEqual(["activities row 2 skipped: not OPSEC-checked"]);
      }
      expect(parse([row({ Category: category, "OPSEC checked": "SO" })]).out).toHaveLength(1);
    },
  );

  it("SRC-06 runs the gate before every other check", () => {
    const { warn } = parse([row({ Slug: "Bad Slug", "OPSEC checked": null })]);
    expect(warnings(warn)).toEqual(["activities row 2 skipped: not OPSEC-checked"]);
  });

  it("SRC-06 a held-back row does not claim its slug", () => {
    const { out, warn } = parse([
      row({ Slug: "x", "OPSEC checked": null }),
      row({ Slug: "x" }),
    ]);
    expect(out.map((a) => a.slug)).toEqual(["x"]);
    expect(warnings(warn)).toEqual(["activities row 2 skipped: not OPSEC-checked"]);
  });

  it("SRC-01 a missing required column throws, a missing optional column gives null", () => {
    for (const name of ["Slug", "Date", "Title", "Category", "Published", "OPSEC checked"]) {
      expect(() => parse(without([row()], name))).toThrow(
        `activities sheet missing column ${name.toLowerCase()}`,
      );
    }
    for (const name of ["Impact", "Summary", "Campaign"]) {
      const { out } = parse(without([row({ Impact: "i", Summary: "s" })], name));
      expect(out).toHaveLength(1);
      expect(out[0]![name.toLowerCase() as "impact"]).toBeNull();
    }
  });

  it("SRC-05 slugs: bad ones are skipped and logged, boundary ones are served", () => {
    for (const [slug, reason] of [
      ["Bad Slug", "invalid slug"],
      ["404", "reserved slug"],
      [null, "missing slug"],
      ["-a", "invalid slug"],
      ["a-", "invalid slug"],
      ["a--b", "invalid slug"],
      ["A", "invalid slug"],
      ["a b", "invalid slug"],
      ["забіг-2026", "invalid slug"],
      ["Run-2026", "invalid slug"],
    ] as const) {
      const { out, warn } = parse([row({ Slug: slug })]);
      expect(out).toEqual([]);
      expect(warnings(warn)).toEqual([`activities row 2 skipped: ${reason}`]);
    }
    expect(
      parse(["a", "4040", "404-recap"].map((Slug) => row({ Slug }))).out.map((a) => a.slug),
    ).toEqual(["a", "4040", "404-recap"]);
  });

  it("SRC-05 a duplicate slug keeps the first row", () => {
    const { out, warn } = parse([row({ Title: "first" }), row({ Title: "second" })]);
    expect(out.map((a) => a.title)).toEqual(["first"]);
    expect(warnings(warn)).toEqual(["activities row 3 skipped: duplicate slug"]);
  });

  it("SRC-05 a missing title is skipped and logged", () => {
    const { out, warn } = parse([row({ Title: null })]);
    expect(out).toEqual([]);
    expect(warnings(warn)).toEqual(["activities row 2 skipped: missing title"]);
  });

  it("SRC-07 keeps the typed date of a datetime cell and skips non-dates", () => {
    for (const d of ["2026-03-01", "2026-03-01T23:30:00.000Z", "2026-03-01T00:30:00.000Z"]) {
      expect(parse([row({ Date: d })]).out[0]!.date).toBe("2026-03-01");
    }
    for (const [d, reason] of [
      ["01/03/2026", "invalid date"],
      ["2026-02-30", "invalid date"],
      [null, "missing date"],
    ] as const) {
      const { out, warn } = parse([row({ Date: d })]);
      expect(out).toEqual([]);
      expect(warnings(warn)).toEqual([`activities row 2 skipped: ${reason}`]);
    }
  });

  it("D-22 matches the category ignoring case and spaces and returns the canonical spelling", () => {
    for (const [raw, canonical] of [
      ["Street action", "Street action"],
      ["street action", "Street action"],
      [" STREET   ACTION ", "Street action"],
      ["fundraising", "Fundraising"],
      ["OPINION", "Opinion"],
      [" event ", "Event"],
    ]) {
      expect(parse([row({ Category: raw })]).out[0]!.category).toBe(canonical);
    }
    for (const raw of ["Roundtable", "Fundraiser", "Campaign update", "street-action", "", null, 3]) {
      const { out, warn } = parse([row({ Category: raw })]);
      expect(out).toEqual([]);
      expect(warnings(warn)).toEqual(["activities row 2 skipped: unknown category"]);
    }
  });

  it("D-05 keeps a published campaign slug, skips drafts, pending, unknown and mis-cased ones", () => {
    expect(parse([row({ Campaign: RUN })]).out[0]!.campaign).toBe(RUN);
    expect(parse([row({ Campaign: null })]).out[0]!.campaign).toBeNull();
    for (const c of ["winter-appeal-draft", "pending-campaign", "no-such-campaign", "Run-For-Ukraine-2026"]) {
      const { out, warn } = parse([row({ Campaign: c })]);
      expect(out).toEqual([]);
      expect(warnings(warn)).toEqual([
        "activities row 2 skipped: unknown or unpublished campaign",
      ]);
    }
  });

  it("SRC-01 impact and summary are trimmed text, kept as typed, never Markdown-converted", () => {
    const md = "**Bold** and [a link](https://x.org)";
    const a = parse([row({ Impact: "  12 stations  ", Summary: md })]).out[0]!;
    expect(a.impact).toBe("12 stations");
    expect(a.summary).toBe(md);
    const b = parse([row({ Impact: "   ", Summary: "" })]).out[0]!;
    expect(b.impact).toBeNull();
    expect(b.summary).toBeNull();
    expect(parse([row({ Summary: "line one\nline two" })]).out[0]!.summary).toBe(
      "line one\nline two",
    );
    expect(parse([row({ Summary: "Не змінюй цей текст" })]).out[0]!.summary).toBe(
      "Не змінюй цей текст",
    );
    for (const [over, reason] of [
      [{ Impact: 5 }, "invalid impact type"],
      [{ Summary: 5 }, "invalid summary type"],
    ] as const) {
      const { out, warn } = parse([row(over)]);
      expect(out).toEqual([]);
      expect(warnings(warn)).toEqual([`activities row 2 skipped: ${reason}`]);
    }
  });

  it("SRC-05 row numbers equal the spreadsheet row, warnings carry no cell text", () => {
    const blank = Object.fromEntries(Object.keys(row()).map((k) => [k, null]));
    const { out, warn } = parse([
      row({ Slug: "a" }),
      blank,
      row({ Slug: "b" }),
      row({ Slug: "Bad Slug", Title: "Secret title" }),
    ]);
    expect(out).toHaveLength(2);
    expect(warnings(warn)).toEqual(["activities row 5 skipped: invalid slug"]);
    expect(warnings(warn).join("")).not.toMatch(/Bad Slug|Secret title/);
  });

  it("SRC-01 empty input gives an empty list; Cyrillic title survives", () => {
    expect(parse([]).out).toEqual([]);
    expect(parse([row()]).out[0]!.title).toBe("Передача зарядних станцій");
  });

  it("SRC-02 D-24 allow-list: seven keys, no secret marker, an unknown new column changes nothing", () => {
    const { out } = parse(ACTIVITY_ROWS);
    expect(out.map((a) => a.slug)).toEqual(["brussels-roundtable", "kharkiv-stations-handover"]);
    for (const a of out) {
      expect(Object.keys(a).sort()).toEqual([
        "campaign", "category", "date", "impact", "slug", "summary", "title",
      ]);
    }
    const body = JSON.stringify(out);
    for (const marker of ACTIVITY_SECRET_MARKERS) {
      expect(body).not.toContain(marker);
    }
    const extra = parse(ACTIVITY_ROWS.map((r) => ({ ...r, "Brand new column": "SECRET-NEW-COLUMN" })));
    expect(extra.out).toEqual(out);
    expect(JSON.stringify(extra.out)).not.toContain("SECRET-NEW-COLUMN");
  });
});

describe("GET /activities HTTP surface (SRC-01, SRC-02)", () => {
  const ORIGIN = "https://european-resolve.org";
  const reader = (activities: unknown[] = ACTIVITY_ROWS, campaigns: unknown[] = CAMPAIGN_ROWS) =>
    vi.fn(async (tab: string) => (tab === "Activities" ? activities : campaigns));
  const get = (readWorkSheet: (tab: string) => Promise<unknown[]>, headers: Record<string, string> = {}) =>
    buildApp({ readWorkSheet, allowedOrigins: [ORIGIN] }).inject({
      method: "GET",
      url: "/activities",
      headers,
    });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("SRC-01 sorts newest first and keeps sheet order for equal dates", async () => {
    const res = await get(
      reader([
        row({ Slug: "a", Date: "2026-10-01" }),
        row({ Slug: "b", Date: "2026-11-20" }),
        row({ Slug: "c", Date: "2026-10-01" }),
      ]),
    );
    expect(res.json().activities.map((a: { slug: string }) => a.slug)).toEqual(["b", "a", "c"]);
  });

  it("SRC-02 never exposes internal columns, drafts or held-back activities", async () => {
    const res = await get(reader());
    const body = JSON.stringify(res.json());
    for (const secret of [
      ...ACTIVITY_SECRET_MARKERS,
      "draft-activity",
      "pending-opsec",
      "winter-appeal-talk",
    ]) {
      expect(body).not.toContain(secret);
    }
    expect(body.toLowerCase()).not.toContain("published");
    expect(body.toLowerCase()).not.toContain("opsec");
    const { activities } = res.json();
    expect(activities).toHaveLength(2);
    for (const a of activities) {
      expect(Object.keys(a).sort()).toEqual([
        "campaign", "category", "date", "impact", "slug", "summary", "title",
      ]);
    }
    expect(activities[0]).toEqual({
      slug: "brussels-roundtable",
      title: "Roundtable on energy resilience",
      date: "2026-11-20",
      category: "Event",
      impact: "40 policy makers briefed",
      summary: "A closed briefing for 40 policy makers on keeping Ukrainian cities powered.",
      campaign: RUN,
    });
  });

  it("SRC-01 answers 503 with no-store when a tab is unreadable or a column is missing", async () => {
    const failing = [
      vi.fn(async (tab: string) => {
        if (tab === "Activities") throw new Error("sheet read returned 404");
        return CAMPAIGN_ROWS;
      }),
      vi.fn(async (tab: string) => {
        if (tab === "Campaigns") throw new Error("sheet read returned 500");
        return ACTIVITY_ROWS;
      }),
      reader(without(ACTIVITY_ROWS, "OPSEC checked")),
      reader(ACTIVITY_ROWS, without(CAMPAIGN_ROWS, "Status")),
    ];
    for (const readWorkSheet of failing) {
      const res = await get(readWorkSheet);
      expect(res.statusCode).toBe(503);
      expect(res.json()).toEqual({ error: "activities_unavailable" });
      expect(res.headers["cache-control"]).toBe("no-store");
      expect(String(res.headers.vary)).toMatch(/origin/i);
    }
  });

  it("SRC-01 caches a 200 for 60 s and reads only the Activities and Campaigns tabs", async () => {
    const readWorkSheet = reader();
    const res = await get(readWorkSheet);
    expect(res.statusCode).toBe(200);
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    expect(readWorkSheet.mock.calls.map((c) => c[0]).sort()).toEqual(["Activities", "Campaigns"]);
  });

  it("SRC-01 reflects an allowed origin, still answers any other origin, and varies on Origin", async () => {
    const allowed = await get(reader(), { origin: ORIGIN });
    expect(allowed.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(String(allowed.headers.vary)).toMatch(/origin/i);
    const evil = await get(reader(), { origin: "https://evil.example" });
    expect(evil.statusCode).toBe(200);
    expect(evil.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("SRC-01 empty: an empty Activities tab gives an empty list", async () => {
    const res = await get(reader([], []));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ activities: [] });
  });

  it("SRC-01 unset WORK_WORKBOOK_PATH answers 503 without a network call", async () => {
    vi.stubEnv("WORK_WORKBOOK_PATH", "");
    vi.resetModules();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await app.inject({ method: "GET", url: "/activities" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "activities_unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

const DOCS = "/v1/content/work/activities";
const SEVEN_PLUS_BODY = [
  "body", "campaign", "category", "date", "impact", "slug", "summary", "title",
];

describe("GET /activities/:slug (SRC-03)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("SRC-03 tracer: serves an activity with its body read through the drive API", async () => {
    vi.stubEnv("STORAGE_API_URL", "http://drive.internal:8080");
    vi.stubEnv("STORAGE_API_KEY", "test-key");
    vi.stubEnv("WORK_WORKBOOK_PATH", WORKBOOK);
    vi.stubEnv("WORK_ACTIVITY_DOCS_PATH", DOCS);
    vi.resetModules();

    const sheet = (name: string, items: unknown[]) =>
      new Response(
        JSON.stringify({ name, rowCount: items.length + 1, items, nextCursor: null }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    const docUrl = `http://drive.internal:8080${DOCS}/brussels-roundtable.docx`;
    const fetchMock = vi.fn(async (url: string) => {
      if (url === `http://drive.internal:8080${WORKBOOK}/Activities`) {
        return sheet("Activities", [ACTIVITY_ROWS[0]]);
      }
      if (url === `http://drive.internal:8080${WORKBOOK}/Campaigns`) {
        return sheet("Campaigns", [CAMPAIGN_ROWS[0]]);
      }
      if (url === docUrl) {
        return new Response(
          JSON.stringify({
            name: "brussels-roundtable.docx",
            markdown: `Intro\n\n![Station handed over](${DOCS}/brussels-roundtable.docx/images/1.png)\n\nAfter`,
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await app.inject({ method: "GET", url: "/activities/brussels-roundtable" });

    expect(res.statusCode).toBe(200);
    const { activity } = res.json();
    expect(activity).toEqual({
      slug: "brussels-roundtable",
      title: "Roundtable on energy resilience",
      date: "2026-11-20",
      category: "Event",
      impact: "40 policy makers briefed",
      summary: "A closed briefing for 40 policy makers on keeping Ukrainian cities powered.",
      campaign: "run-for-ukraine-2026",
      body: "Intro\n\nStation handed over\n\nAfter",
    });
    expect(Object.keys(activity).sort()).toEqual(SEVEN_PLUS_BODY);
    const docCall = fetchMock.mock.calls.find((c) => c[0] === docUrl) as unknown as [
      string,
      RequestInit,
    ];
    expect((docCall[1].headers as Record<string, string>).authorization).toBe("Bearer test-key");
    expect(docCall[1].signal).toBeInstanceOf(AbortSignal);
  });
});

describe("stripImages (SRC-03, D-09)", () => {
  it.each([
    [
      "Before\n\n![Station handed over](/v1/content/x.docx/images/1.png)\n\nAfter",
      "Before\n\nStation handed over\n\nAfter",
    ],
    ["![](/v1/c/a.docx/images/2.jpg)", ""],
    [
      "![A picture\n\nDescription automatically generated](/v1/c/a.docx/images/3.png)",
      "A picture Description automatically generated",
    ],
    ["![a]b](/v1/c/a.docx/images/4.png) tail", "a]b tail"],
    [
      "Donate![here](https://x.org) then ![img](/v1/c/a.docx/images/5.png)",
      "Donate![here](https://x.org) then img",
    ],
    [
      "[![logo](/v1/c/a.docx/images/6.png)](https://partner.org)",
      "[logo](https://partner.org)",
    ],
    ["Literal !\\[x\\]\\(y\\) stays", "Literal !\\[x\\]\\(y\\) stays"],
    ["![Передача станції](/v1/c/a.docx/images/7.png)", "Передача станції"],
  ])("SRC-03 stripImages(%j) gives %j", (input, expected) => {
    expect(stripImages(input)).toBe(expected);
  });
});

describe("GET /activities/:slug missing and failing documents (SRC-03)", () => {
  const ORIGIN = "https://european-resolve.org";
  const get = (readActivityBody: (slug: string) => Promise<string | null>) =>
    buildApp({
      readWorkSheet: async (tab) => (tab === "Activities" ? ACTIVITY_ROWS : CAMPAIGN_ROWS),
      readActivityBody,
      allowedOrigins: [ORIGIN],
    }).inject({ method: "GET", url: "/activities/brussels-roundtable" });

  it.each([
    ["no document", null],
    ["a whitespace document", "  \n "],
    ["a document of only an image", "![](/v1/c/a.docx/images/1.png)"],
  ])("SRC-03 gives body null for %s", async (_name, markdown) => {
    const res = await get(async () => markdown);
    expect(res.statusCode).toBe(200);
    expect(res.json().activity.body).toBeNull();
    expect(Object.keys(res.json().activity).sort()).toEqual(SEVEN_PLUS_BODY);
  });

  it.each([
    ["a failed read", () => new Error("document read returned 500")],
    ["a timeout", () => new DOMException("timed out", "AbortError")],
  ])("SRC-03 answers 503 no-store for %s", async (_name, make) => {
    const res = await get(async () => {
      throw make();
    });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "activities_unavailable" });
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("GET /activities/:slug not found and headers (SRC-03, SRC-06)", () => {
  const ORIGIN = "https://european-resolve.org";
  const sheets = (activities: unknown[] = ACTIVITY_ROWS) =>
    vi.fn(async (tab: string) => (tab === "Activities" ? activities : CAMPAIGN_ROWS));
  const make = (
    readActivityBody = vi.fn(async (_slug: string): Promise<string | null> => "Body text"),
    readWorkSheet: (tab: string) => Promise<unknown[]> = sheets(),
  ) => ({
    readActivityBody,
    app: buildApp({ readWorkSheet, readActivityBody, allowedOrigins: [ORIGIN] }),
  });
  const get = (app: ReturnType<typeof buildApp>, url: string, headers = {}) =>
    app.inject({ method: "GET", url, headers });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    "/activities/draft-activity",
    "/activities/pending-opsec",
    "/activities/no-such-slug",
    "/activities/Bad%20Slug",
    "/activities/404",
    "/activities/..%2F..%2Fsecret",
    "/activities/BRUSSELS-ROUNDTABLE",
    "/activities/",
  ])("SRC-03 answers one not_found for %s and reads no document", async (url) => {
    const { app, readActivityBody } = make();
    const res = await get(app, url);
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: "not_found" });
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(readActivityBody).not.toHaveBeenCalled();
  });

  it("SRC-03 answers a held-back slug exactly like an unknown slug (prohibition)", async () => {
    const { app } = make();
    const seen = [];
    for (const slug of ["draft-activity", "pending-opsec", "no-such-slug"]) {
      const res = await get(app, `/activities/${slug}`, { origin: ORIGIN });
      seen.push([res.statusCode, res.body, res.headers["cache-control"], res.headers.vary]);
    }
    expect(seen[1]).toEqual(seen[0]);
    expect(seen[2]).toEqual(seen[0]);
  });

  it.each(ACTIVITY_CATEGORIES)(
    "SRC-06 a %s activity needs the checker's initials (D-25)",
    async (category) => {
      const pending = row({ Slug: "x-activity", Category: category, "OPSEC checked": null });
      const held = make(undefined, sheets([pending]));
      const res = await get(held.app, "/activities/x-activity");
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: "not_found" });
      expect(held.readActivityBody).not.toHaveBeenCalled();

      const checked = make(undefined, sheets([{ ...pending, "OPSEC checked": "SO" }]));
      expect((await get(checked.app, "/activities/x-activity")).statusCode).toBe(200);
    },
  );

  it("SRC-03 reads the document once, with the matched row's slug", async () => {
    const { app, readActivityBody } = make();
    await get(app, "/activities/brussels-roundtable");
    expect(readActivityBody).toHaveBeenCalledTimes(1);
    expect(readActivityBody).toHaveBeenCalledWith("brussels-roundtable");
  });

  it("SRC-03 answers 503 no-store when a tab is unreadable", async () => {
    const { app } = make(undefined, async () => {
      throw new Error("sheet read returned 500");
    });
    const res = await get(app, "/activities/brussels-roundtable");
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "activities_unavailable" });
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("SRC-03 caches a 200 for 60 s; 200, 404 and 503 reflect an allowed origin and vary on Origin", async () => {
    const ok = await get(make().app, "/activities/brussels-roundtable", { origin: ORIGIN });
    expect(ok.statusCode).toBe(200);
    expect(ok.headers["cache-control"]).toBe("public, max-age=60");
    const missing = await get(make().app, "/activities/nope", { origin: ORIGIN });
    const failing = await get(
      make(vi.fn(async () => { throw new Error("document read returned 500"); })).app,
      "/activities/brussels-roundtable",
      { origin: ORIGIN },
    );
    for (const res of [ok, missing, failing]) {
      expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);
      expect(String(res.headers.vary)).toMatch(/origin/i);
    }
    expect(missing.statusCode).toBe(404);
    expect(failing.statusCode).toBe(503);
  });

  it("SRC-03 unset WORK_ACTIVITY_DOCS_PATH answers 503 without fetching a document", async () => {
    vi.stubEnv("STORAGE_API_URL", "http://drive.internal:8080");
    vi.stubEnv("STORAGE_API_KEY", "test-key");
    vi.stubEnv("WORK_WORKBOOK_PATH", WORKBOOK);
    vi.stubEnv("WORK_ACTIVITY_DOCS_PATH", "");
    vi.resetModules();
    const sheet = (name: string, items: unknown[]) =>
      new Response(
        JSON.stringify({ name, rowCount: items.length + 1, items, nextCursor: null }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/Activities")
        ? sheet("Activities", ACTIVITY_ROWS)
        : url.endsWith("/Campaigns")
          ? sheet("Campaigns", CAMPAIGN_ROWS)
          : new Response("{}", { status: 404 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    expect((await get(app, "/activities/brussels-roundtable")).statusCode).toBe(503);
    expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith(".docx"))).toBe(false);
    expect((await get(app, "/activities")).statusCode).toBe(200);
  });
});

describe("GET /activities, GET /activities/:slug and GET /campaigns never leak internal columns (SRC-02)", () => {
  it("SRC-02 no internal column or marker reaches any of the three responses", async () => {
    const app = buildApp({
      readWorkSheet: async (tab) =>
        tab === "Activities" ? ACTIVITY_ROWS : tab === "Campaigns" ? CAMPAIGN_ROWS : STAT_ROWS,
      readActivityBody: async () => "Body text",
    });
    const list = await app.inject({ method: "GET", url: "/activities" });
    const detail = await app.inject({ method: "GET", url: "/activities/brussels-roundtable" });
    const campaigns = await app.inject({ method: "GET", url: "/campaigns" });
    for (const res of [list, detail, campaigns]) {
      expect(res.statusCode).toBe(200);
      const json = res.body;
      for (const marker of [...ACTIVITY_SECRET_MARKERS, "SECRET-INTERNAL-NOTE"]) {
        expect(json).not.toContain(marker);
      }
      expect(json.toLowerCase()).not.toContain("published");
      expect(json.toLowerCase()).not.toContain("opsec");
    }
    expect(Object.keys(detail.json().activity).sort()).toEqual(SEVEN_PLUS_BODY);
    for (const c of campaigns.json().campaigns) {
      expect(Object.keys(c).sort()).toEqual([
        "asOf", "beneficiary", "name", "slug", "stats", "status",
      ]);
    }
  });
});
