import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

import {
  loadActivitiesOrThrow,
  loadActivityOrThrow,
  loadCampaignsOrThrow,
} from "@/lib/work-build";
import type { Activity } from "@/lib/work";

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
  const fn = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      ({ ok: true, status: 200, json: async () => body }) as Response,
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  // Fake only Date so the AbortController timer and promises keep working.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("loadActivitiesOrThrow", () => {
  it("resolves rows dated today or earlier, newest first", async () => {
    const A = makeActivity({ slug: "a", date: "2026-12-05" });
    const B = makeActivity({ slug: "b", date: "2026-09-28" });
    const C = makeActivity({ slug: "c", date: "2026-12-20" });
    respond({ activities: [B, C, A] });
    await expect(loadActivitiesOrThrow()).resolves.toEqual([A, B]);
  });

  it("throws on a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    await expect(loadActivitiesOrThrow()).rejects.toThrow(/Refusing to build/);
  });

  it("throws on a non-2xx status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
    );
    await expect(loadActivitiesOrThrow()).rejects.toThrow(/Refusing to build/);
  });

  it.each([[{}], [{ activities: "x" }], [null]])(
    "throws on a malformed envelope %j",
    async (body) => {
      respond(body);
      await expect(loadActivitiesOrThrow()).rejects.toThrow(
        /Refusing to build/,
      );
    },
  );

  it("throws 'empty feed' on an empty list", async () => {
    respond({ activities: [] });
    await expect(loadActivitiesOrThrow()).rejects.toThrow(/empty feed/);
  });

  it("throws 'empty feed' when every row is dated after today", async () => {
    respond({
      activities: [
        makeActivity({ date: "2026-12-15" }),
        makeActivity({ date: "2027-01-01" }),
        makeActivity({ date: "2030-06-01" }),
      ],
    });
    await expect(loadActivitiesOrThrow()).rejects.toThrow(/empty feed/);
  });

  it("requests the default backend URL", async () => {
    const fn = respond({ activities: [makeActivity()] });
    await loadActivitiesOrThrow();
    expect(fn.mock.calls[0][0]).toBe(
      "https://api.european-resolve.org/activities",
    );
  });
});

describe("loadCampaignsOrThrow", () => {
  it("resolves a non-empty list", async () => {
    const list = [{ slug: "r4u", name: "Run for Ukraine 2026" }];
    const fn = respond({ campaigns: list });
    await expect(loadCampaignsOrThrow()).resolves.toEqual(list);
    expect(fn.mock.calls[0][0]).toBe(
      "https://api.european-resolve.org/campaigns",
    );
  });

  it("throws on a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    await expect(loadCampaignsOrThrow()).rejects.toThrow(/Refusing to build/);
  });

  it("throws on a 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
    );
    await expect(loadCampaignsOrThrow()).rejects.toThrow(/Refusing to build/);
  });

  it.each([[{}], [{ campaigns: "x" }], [null]])(
    "throws on a malformed body %j",
    async (body) => {
      respond(body);
      await expect(loadCampaignsOrThrow()).rejects.toThrow(/Refusing to build/);
    },
  );

  it("throws on an empty campaigns list", async () => {
    respond({ campaigns: [] });
    await expect(loadCampaignsOrThrow()).rejects.toThrow(/Refusing to build/);
  });
});

function detail(overrides: Record<string, unknown> = {}) {
  return {
    slug: "a",
    title: "T",
    date: "2026-12-05",
    category: "Event",
    impact: "I",
    summary: "S",
    campaign: "r4u",
    body: "## Hi",
    ...overrides,
  };
}

describe("loadActivityOrThrow", () => {
  it("resolves exactly the eight public fields", async () => {
    respond({ activity: detail() });
    const got = await loadActivityOrThrow("a");
    expect(Object.keys(got).sort()).toEqual(
      [
        "body",
        "campaign",
        "category",
        "date",
        "impact",
        "slug",
        "summary",
        "title",
      ].sort(),
    );
    expect(got).toEqual(detail());
  });

  it("never copies keys the backend does not list as public", async () => {
    respond({
      activity: detail({
        place: "Brussels",
        partners: ["x"],
        sourceUrl: "https://example.com",
        tags: ["t"],
        ourRole: "host",
      }),
    });
    const got = await loadActivityOrThrow("a");
    for (const k of ["place", "partners", "sourceUrl", "tags", "ourRole"]) {
      expect(got).not.toHaveProperty(k);
    }
  });

  it("keeps a null body", async () => {
    respond({ activity: detail({ body: null }) });
    await expect(loadActivityOrThrow("a")).resolves.toMatchObject({
      body: null,
    });
  });

  it("requests the by-slug URL and encodes the slug", async () => {
    const fn = respond({ activity: detail() });
    await loadActivityOrThrow("a");
    expect(fn.mock.calls[0][0]).toBe(
      "https://api.european-resolve.org/activities/a",
    );
  });

  it("throws naming the slug on a 404", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })),
    );
    const err = await loadActivityOrThrow("a").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toMatch(/Refusing to build/);
    expect((err as Error).message).toContain("/activities/a");
  });

  it("throws on a 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
    );
    await expect(loadActivityOrThrow("a")).rejects.toThrow(/Refusing to build/);
  });

  it("throws on a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    await expect(loadActivityOrThrow("a")).rejects.toThrow(/Refusing to build/);
  });

  it("passes nothing to fetch except the abort signal", async () => {
    const fn = respond({ activity: detail() });
    await loadActivityOrThrow("a");
    expect(Object.keys(fn.mock.calls[0][1] ?? {})).toEqual(["signal"]);
  });
});
