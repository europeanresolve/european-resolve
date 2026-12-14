import { describe, it, expect, vi, afterEach } from "vitest";
import {
  activityHref,
  brusselsToday,
  campaignName,
  campaignNames,
  dateParts,
  fetchActivities,
  fetchActivity,
  fetchCampaigns,
  fillTemplate,
  formatActivityDate,
  isRoutableSlug,
  isVisible,
  slugFromPathname,
  visibleActivities,
  type Activity,
} from "@/lib/work";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    slug: "a",
    title: "Title",
    date: "2026-12-01",
    category: "Event",
    impact: null,
    summary: null,
    campaign: null,
    ...overrides,
  };
}

describe("formatActivityDate", () => {
  it.each([
    ["2026-12-05", "5 December 2026"],
    ["2026-09-28", "28 September 2026"],
    ["2026-01-01", "1 January 2026"],
  ])("formats %s as %s", (input, expected) => {
    expect(formatActivityDate(input)).toBe(expected);
  });

  it("returns an unparseable date unchanged without throwing", () => {
    expect(formatActivityDate("not-a-date")).toBe("not-a-date");
  });
});

describe("dateParts", () => {
  it("splits a date into day, long month and year", () => {
    expect(dateParts("2026-09-28")).toEqual({
      day: "28",
      month: "September",
      year: "2026",
    });
  });

  it("has no leading zero on the day", () => {
    expect(dateParts("2026-03-08")?.day).toBe("8");
  });

  it("returns null for garbage", () => {
    expect(dateParts("garbage")).toBeNull();
  });

  it("uses the long English month name for all twelve months", () => {
    const names = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    names.forEach((name, i) => {
      const mm = String(i + 1).padStart(2, "0");
      expect(dateParts(`2026-${mm}-15`)?.month).toBe(name);
    });
  });
});

describe("brusselsToday", () => {
  it.each([
    ["2026-12-06T23:30:00Z", "2026-12-07"],
    ["2026-06-30T22:30:00Z", "2026-07-01"],
    ["2026-12-31T23:30:00Z", "2027-01-01"],
    ["2026-03-29T00:30:00Z", "2026-03-29"],
  ])("%s is %s in Brussels", (instant, expected) => {
    expect(brusselsToday(new Date(instant))).toBe(expected);
  });

  it("works with no argument", () => {
    expect(brusselsToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("visibleActivities", () => {
  it("keeps today and hides tomorrow", () => {
    const today = makeActivity({ slug: "t", date: "2026-12-14" });
    const tomorrow = makeActivity({ slug: "n", date: "2026-12-15" });
    expect(visibleActivities([tomorrow, today], "2026-12-14")).toEqual([today]);
  });

  it("sorts newest first and keeps input order for equal dates", () => {
    const a = makeActivity({ slug: "a", date: "2026-10-01" });
    const b = makeActivity({ slug: "b", date: "2026-11-01" });
    const c = makeActivity({ slug: "c", date: "2026-10-01" });
    const d = makeActivity({ slug: "d", date: "2026-10-01" });
    const e = makeActivity({ slug: "e", date: "2026-12-01" });
    const out = visibleActivities([a, b, c, d, e], "2026-12-14");
    expect(out.map((x) => x.slug)).toEqual(["e", "b", "a", "c", "d"]);
  });

  it("does not mutate input and returns identical row objects", () => {
    const cyr = makeActivity({
      slug: "u",
      title: "Допомога \u{1F499}",
      date: "2026-01-01",
    });
    const later = makeActivity({ slug: "l", date: "2026-02-01" });
    const input = [cyr, later];
    const out = visibleActivities(input, "2026-12-14");
    expect(input).toEqual([cyr, later]);
    expect(input[0]).toBe(cyr);
    expect(out).not.toBe(input);
    expect(out[0]).toBe(later);
    expect(out[1]).toBe(cyr);
  });

  it("handles empty, single and rows without a usable date", () => {
    expect(visibleActivities([], "2026-12-14")).toEqual([]);
    const one = makeActivity();
    expect(visibleActivities([one], "2026-12-14")).toEqual([one]);
    const bad = [
      {} as Activity,
      { ...one, date: null } as unknown as Activity,
      { ...one, date: 20261201 } as unknown as Activity,
    ];
    expect(visibleActivities(bad, "2026-12-14")).toEqual([]);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function stubFetch(spec: {
  ok?: boolean;
  status?: number;
  json?: () => Promise<unknown>;
  reject?: Error;
}) {
  const fn = vi.fn(async (_url: string, _init?: RequestInit) => {
    if (spec.reject) throw spec.reject;
    return {
      ok: spec.ok ?? true,
      status: spec.status ?? 200,
      json: spec.json ?? (async () => ({})),
    } as Response;
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe.each([
  ["fetchActivities", fetchActivities, "activities", "/activities"],
  ["fetchCampaigns", fetchCampaigns, "campaigns", "/campaigns"],
] as const)("%s", (_name, fetcher, key, path) => {
  it("requests the backend path", async () => {
    const fn = stubFetch({ json: async () => ({ [key]: [] }) });
    await fetcher();
    expect(fn.mock.calls[0][0]).toBe(`https://api.european-resolve.org${path}`);
  });

  it("returns the array, rows untouched", async () => {
    const rows = [{ slug: "a", extra: 1 }];
    stubFetch({ json: async () => ({ [key]: rows }) });
    expect(await fetcher()).toEqual(rows);
  });

  it.each([
    ["a network error", { reject: new TypeError("down") }],
    ["a 503", { ok: false, status: 503 }],
    [
      "unparseable JSON",
      { json: async () => Promise.reject(new SyntaxError()) },
    ],
    ["a null body", { json: async () => null }],
    ["a missing key", { json: async () => ({}) }],
    ["a non-array value", { json: async () => ({ [key]: "x" }) }],
  ])("returns null for %s", async (_label, spec) => {
    stubFetch(spec);
    expect(await fetcher()).toBeNull();
  });

  it("resolves null after 10 s when the request hangs", async () => {
    vi.useFakeTimers();
    const fn = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fn);
    const result = fetcher();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await result).toBeNull();
    expect(fn.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("campaignNames and campaignName", () => {
  const names = campaignNames([
    { slug: "r4u", name: "Run for Ukraine 2026", status: "active" } as never,
  ]);

  it("maps slug to name and ignores other keys", () => {
    expect(names).toEqual({ r4u: "Run for Ukraine 2026" });
  });

  it("looks up a known slug", () => {
    expect(campaignName(names, "r4u")).toBe("Run for Ukraine 2026");
  });

  it.each([null, "unknown", "constructor", "toString", "__proto__"])(
    "returns undefined for %s",
    (slug) => {
      expect(campaignName(names, slug)).toBeUndefined();
    },
  );
});

describe("fillTemplate", () => {
  it("fills placeholders", () => {
    expect(fillTemplate("{current} / {total}", { current: 3, total: 5 })).toBe(
      "3 / 5",
    );
  });

  it("keeps dollar sequences in values exactly as typed", () => {
    expect(fillTemplate("Campaign: {name}", { name: "A $& B $$ $1" })).toBe(
      "Campaign: A $& B $$ $1",
    );
  });

  it("leaves a placeholder with no value as written", () => {
    expect(fillTemplate("{a} {b}", { a: "x" })).toBe("x {b}");
  });
});

describe("activityHref", () => {
  it.each([
    ["stand-with-oleshky", "/work/stand-with-oleshky"],
    ["a b", "/work/a%20b"],
    ["javascript:alert(1)", "/work/javascript%3Aalert(1)"],
    ["a/../b?x=1#y", "/work/a%2F..%2Fb%3Fx%3D1%23y"],
  ])("%s -> %s", (slug, href) => {
    expect(activityHref(slug)).toBe(href);
  });
});

describe("isRoutableSlug", () => {
  it.each(["a", "kyiv-street-action", "a1-b2", "2026-run"])(
    "accepts %s",
    (slug) => {
      expect(isRoutableSlug(slug)).toBe(true);
    },
  );

  it.each([
    "",
    "A",
    "a_b",
    "a--b",
    "-a",
    "a-",
    "a b",
    "a/b",
    "a.b",
    "../x",
    "%2e%2e",
    "404",
    "\u043a\u0438\u0457\u0432",
  ])("rejects %j", (slug) => {
    expect(isRoutableSlug(slug)).toBe(false);
  });
});

describe("slugFromPathname", () => {
  it.each([
    ["/work/kyiv-street-action", "kyiv-street-action"],
    ["/work/kyiv-street-action/", "kyiv-street-action"],
    ["/work/%61bc", "abc"],
  ])("%s -> %s", (path, slug) => {
    expect(slugFromPathname(path)).toBe(slug);
  });

  it.each([
    "/work",
    "/work/",
    "/work/404",
    "/work/404/",
    "/work/a/b",
    "/work/a.b",
    "/work/a.png",
    "/work/UPPER",
    "/work/%2e%2e",
    "/work/%2E%2E",
    "/other/a",
    "",
    "/",
    "/work/%E0%A4%A",
    "/work/a%2Fb",
    "/work/%D0%BA",
  ])("%j -> null", (path) => {
    expect(slugFromPathname(path)).toBeNull();
  });
});

describe("fetchActivity slug guard", () => {
  it.each(["../x", "404", ""])(
    "%j resolves not_found without calling fetch",
    async (slug) => {
      const fn = stubFetch({});
      expect(await fetchActivity(slug)).toEqual({ status: "not_found" });
      expect(fn).not.toHaveBeenCalled();
    },
  );
});

const wire = (overrides: Record<string, unknown> = {}) => ({
  slug: "a",
  title: "T",
  date: "2026-12-05",
  category: "Event",
  impact: "I",
  summary: "S",
  campaign: "r4u",
  body: "B",
  ...overrides,
});

describe("fetchActivity result", () => {
  it("returns ok with the eight fields", async () => {
    stubFetch({ json: async () => ({ activity: wire({ place: "x" }) }) });
    expect(await fetchActivity("a")).toEqual({
      status: "ok",
      activity: wire(),
    });
  });

  it("gives not_found only for a 404", async () => {
    stubFetch({ ok: false, status: 404 });
    expect(await fetchActivity("a")).toEqual({ status: "not_found" });
  });

  it.each([403, 429, 500, 502, 503])("gives unavailable for %i", async (s) => {
    stubFetch({ ok: false, status: s });
    expect(await fetchActivity("a")).toEqual({ status: "unavailable" });
  });

  it("gives unavailable for a network error", async () => {
    stubFetch({ reject: new TypeError("down") });
    expect(await fetchActivity("a")).toEqual({ status: "unavailable" });
  });

  it("gives unavailable after 10 s when the request hangs", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("aborted", "AbortError")),
            );
          }),
      ),
    );
    const result = fetchActivity("a");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await result).toEqual({ status: "unavailable" });
  });

  it("gives unavailable for unparseable JSON", async () => {
    stubFetch({ json: async () => Promise.reject(new SyntaxError()) });
    expect(await fetchActivity("a")).toEqual({ status: "unavailable" });
  });

  it.each([
    [null],
    [[]],
    [{}],
    [{ activity: null }],
    [{ activity: "x" }],
    [{ activity: [] }],
  ])("gives unavailable for envelope %j", async (body) => {
    stubFetch({ json: async () => body });
    expect(await fetchActivity("a")).toEqual({ status: "unavailable" });
  });

  it("gives unavailable when the slug differs from the requested one", async () => {
    stubFetch({ json: async () => ({ activity: wire({ slug: "b" }) }) });
    expect(await fetchActivity("a")).toEqual({ status: "unavailable" });
  });

  it.each([
    ["title", 1],
    ["date", 20261205],
    ["category", null],
    ["impact", 1],
    ["summary", 1],
    ["campaign", 1],
    ["body", 1],
    ["impact", undefined],
    ["summary", undefined],
    ["campaign", undefined],
    ["body", undefined],
  ])("gives unavailable for %s = %j", async (key, value) => {
    stubFetch({
      json: async () => ({ activity: wire({ [key]: value }) }),
    });
    expect(await fetchActivity("a")).toEqual({ status: "unavailable" });
  });

  it("accepts null impact, summary, campaign and body", async () => {
    const nulls = { impact: null, summary: null, campaign: null, body: null };
    stubFetch({ json: async () => ({ activity: wire(nulls) }) });
    expect(await fetchActivity("a")).toEqual({
      status: "ok",
      activity: wire(nulls),
    });
  });

  it("passes no-store and an abort signal through", async () => {
    const fn = stubFetch({ json: async () => ({ activity: wire() }) });
    await fetchActivity("a", { cache: "no-store" });
    const init = fn.mock.calls[0][1];
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("isVisible", () => {
  it.each([
    ["2026-12-14", true],
    ["2026-12-15", false],
    ["2026-12-13", true],
  ])("%s against 2026-12-14 is %s", (date, expected) => {
    expect(isVisible({ date }, "2026-12-14")).toBe(expected);
  });

  it("is false for a non-string date", () => {
    expect(isVisible({ date: 20261201 }, "2026-12-14")).toBe(false);
    expect(isVisible({ date: null }, "2026-12-14")).toBe(false);
  });
});
