import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

import { GET } from "@/app/work/feed.xml/route";
import { t } from "@/locales";
import { buildRss, escapeXml } from "@/lib/work-rss";
import type { Activity } from "@/lib/work";

const BASE = "https://european-resolve.org";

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

function respond(body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        ({ ok: true, status: 200, json: async () => body }) as Response,
    ),
  );
}

function parse(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
  return doc;
}

function childText(el: Element, name: string): string | null {
  const c = Array.from(el.children).find((x) => x.tagName === name);
  return c ? c.textContent : null;
}

const A = makeActivity({
  slug: "a",
  title: "Title A",
  date: "2026-12-05",
  impact: "Impact A",
  summary: "Summary A",
});
const B = makeActivity({
  slug: "b",
  title: "Title B",
  date: "2026-09-28",
  summary: "Summary B",
});
const C = makeActivity({ slug: "c", title: "Title C", date: "2999-01-01" });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("GET /work/feed.xml", () => {
  it("answers 200 with an rss content type", async () => {
    respond({ activities: [B, C, A] });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/rss\+xml/);
  });

  it("is RSS 2.0 with the visible items newest first", async () => {
    respond({ activities: [B, C, A] });
    const doc = parse(await (await GET()).text());
    expect(doc.documentElement.tagName).toBe("rss");
    expect(doc.documentElement.getAttribute("version")).toBe("2.0");
    const items = Array.from(doc.getElementsByTagName("item"));
    expect(items.map((i) => childText(i, "title"))).toEqual([
      "Title A",
      "Title B",
    ]);
  });

  it("gives each item link, permalink guid, pubDate and description", async () => {
    respond({ activities: [B, C, A] });
    const doc = parse(await (await GET()).text());
    const [a, b] = Array.from(doc.getElementsByTagName("item"));
    expect(childText(a, "link")).toBe(`${BASE}/work/a`);
    const guid = a.getElementsByTagName("guid")[0];
    expect(guid.getAttribute("isPermaLink")).toBe("true");
    expect(guid.textContent).toBe(`${BASE}/work/a`);
    expect(childText(a, "pubDate")).toBe("Sat, 05 Dec 2026 12:00:00 GMT");
    expect(childText(a, "description")).toBe("Impact A");
    expect(childText(b, "description")).toBe("Summary B");
  });

  it("carries the channel title, link, description, atom self link and lastBuildDate", async () => {
    respond({ activities: [B, C, A] });
    const doc = parse(await (await GET()).text());
    const channel = doc.getElementsByTagName("channel")[0];
    expect(childText(channel, "title")).toBe(t("work.meta.title"));
    expect(childText(channel, "link")).toBe(`${BASE}/work`);
    expect(childText(channel, "description")).toBe(t("work.listIntro"));
    const self = Array.from(channel.children).find(
      (x) => x.tagName === "atom:link",
    );
    expect(self?.getAttribute("rel")).toBe("self");
    expect(self?.getAttribute("href")).toBe(`${BASE}/work/feed.xml`);
    const first = channel.getElementsByTagName("item")[0];
    expect(childText(channel, "lastBuildDate")).toBe(
      childText(first, "pubDate"),
    );
  });

  it("rejects when the backend fails or is empty", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
    );
    await expect(GET()).rejects.toThrow(/Refusing/);
    respond({ activities: [] });
    await expect(GET()).rejects.toThrow(/Refusing/);
  });
});

function items(xml: string): Element[] {
  return Array.from(parse(xml).getElementsByTagName("item"));
}

describe("escapeXml", () => {
  it("escapes the five XML characters", () => {
    expect(escapeXml(`& < > " '`)).toBe("&amp; &lt; &gt; &quot; &apos;");
  });

  it("strips forbidden control characters and keeps the rest", () => {
    const bad = "\u0000\u0008\u000B\u000C\u001F\uFFFE\uFFFF";
    expect(escapeXml(`a${bad}b`)).toBe("ab");
    expect(escapeXml("\t\n\rЖиття 🇺🇦")).toBe("\t\n\rЖиття 🇺🇦");
  });
});

describe("buildRss hardening", () => {
  it("keeps hostile sheet text from adding an element", () => {
    const xml = buildRss([
      makeActivity({
        title: `A & B <b>"q"</b>`,
        summary: "]]></description><item><title>x</title></item>",
      }),
      makeActivity({ slug: "z", summary: "bad\u0000\u000Bchar" }),
    ]);
    const list = items(xml);
    expect(list).toHaveLength(2);
    expect(childText(list[0], "title")).toBe(`A & B <b>"q"</b>`);
  });

  it("falls back impact, then summary, then title", () => {
    const d = (o: Partial<Activity>) =>
      childText(items(buildRss([makeActivity(o)]))[0], "description");
    expect(d({ impact: "  ", summary: "S" })).toBe("S");
    expect(d({ impact: null, summary: "  " })).toBe("Title");
    expect(d({ impact: "I", summary: "S" })).toBe("I");
  });

  it("emits exactly five child elements and leaks no other field", () => {
    const row = {
      ...makeActivity(),
      body: "SECRET-BODY",
      place: "SECRET-PLACE",
      partners: "SECRET-PARTNERS",
      sourceUrl: "SECRET-URL",
    } as Activity;
    const xml = buildRss([row]);
    expect(
      Array.from(items(xml)[0].children).map((c) => c.tagName),
    ).toEqual(["title", "link", "guid", "pubDate", "description"]);
    expect(xml).not.toMatch(/SECRET/);
  });

  it("formats pubDate from the calendar day", () => {
    const pd = (date: string) =>
      childText(items(buildRss([makeActivity({ date })]))[0], "pubDate");
    expect(pd("2026-01-01")).toBe("Thu, 01 Jan 2026 12:00:00 GMT");
    expect(pd("2026-03-08")).toMatch(/^Sun, 08 Mar/);
  });

  it("keeps backend order for equal dates", () => {
    const xml = buildRss([
      makeActivity({ slug: "x", title: "X", date: "2026-05-05" }),
      makeActivity({ slug: "y", title: "Y", date: "2026-05-05" }),
    ]);
    expect(items(xml).map((i) => childText(i, "title"))).toEqual(["X", "Y"]);
  });
});
