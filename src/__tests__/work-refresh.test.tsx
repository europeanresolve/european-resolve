import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import {
  useFreshActivities,
  useFreshCampaignNames,
} from "@/lib/useFreshActivities";
import { campaignName, type Activity } from "@/lib/work";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    slug: "a",
    title: "Activity",
    date: "2026-12-05",
    category: "event",
    impact: null,
    summary: null,
    campaign: null,
    ...overrides,
  };
}

function stubFetch(body: unknown) {
  const fn = vi.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => body }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

const slugs = (list: Activity[]) => list.map((a) => a.slug);

beforeEach(() => {
  // Only Date is faked so waitFor and the AbortController timer keep running.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useFreshActivities replace rule", () => {
  const A = makeActivity({ slug: "a", date: "2026-12-05" });
  const B = makeActivity({ slug: "b", date: "2026-09-28" });
  const N = makeActivity({ slug: "n", date: "2026-12-10" });

  it("returns the very same initial array on the first render", () => {
    stubFetch({ activities: [N, A, B] });
    const initial = [A, B];
    const { result } = renderHook(() => useFreshActivities(initial, 5));
    expect(result.current).toBe(initial);
  });

  it("requests /activities once with cache no-store", () => {
    const fn = stubFetch({ activities: [A] });
    renderHook(() => useFreshActivities([A, B], 5));
    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url.endsWith("/activities")).toBe(true);
    expect(init.cache).toBe("no-store");
  });

  it("shows a row that is new in the response", async () => {
    stubFetch({ activities: [N, A, B] });
    const { result } = renderHook(() => useFreshActivities([A, B], 5));
    await waitFor(() => expect(slugs(result.current)).toEqual(["n", "a", "b"]));
  });

  it("drops a row the backend stopped returning (takedown, no merge)", async () => {
    stubFetch({ activities: [A] });
    const { result } = renderHook(() => useFreshActivities([A, B], 5));
    await waitFor(() => expect(slugs(result.current)).toEqual(["a"]));
  });
});

describe("useFreshActivities keep rules", () => {
  const A = makeActivity({ slug: "a", date: "2026-12-05" });
  const B = makeActivity({ slug: "b", date: "2026-09-28" });
  const initial = [A, B];

  // Lets the effect's fetch chain settle, then asserts nothing changed.
  async function expectKept(fetchFn: ReturnType<typeof vi.fn>) {
    const { result } = renderHook(() => useFreshActivities(initial, 5));
    await waitFor(() => expect(fetchFn).toHaveBeenCalled());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(result.current).toBe(initial);
  }

  it("keeps initial when fetch rejects", async () => {
    const fn = vi.fn(() => Promise.reject(new TypeError("offline")));
    vi.stubGlobal("fetch", fn);
    await expectKept(fn);
  });

  it("keeps initial on a 503", async () => {
    const fn = vi.fn(() =>
      Promise.resolve({ ok: false, status: 503, json: async () => ({}) }),
    );
    vi.stubGlobal("fetch", fn);
    await expectKept(fn);
  });

  it("keeps initial on a malformed body", async () => {
    await expectKept(stubFetch({}));
    cleanup();
    await expectKept(stubFetch({ activities: "x" }));
  });

  it("keeps initial on an empty response", async () => {
    await expectKept(stubFetch({ activities: [] }));
  });

  it("keeps initial when every row is future-dated", async () => {
    await expectKept(
      stubFetch({
        activities: [makeActivity({ slug: "f", date: "2027-01-01" })],
      }),
    );
  });

  it("filters on the Europe/Brussels date at the day boundary", async () => {
    vi.setSystemTime(new Date("2026-12-06T23:30:00Z"));
    stubFetch({
      activities: [
        makeActivity({ slug: "tomorrow", date: "2026-12-08" }),
        makeActivity({ slug: "today", date: "2026-12-07" }),
      ],
    });
    const { result } = renderHook(() => useFreshActivities([A], 5));
    await waitFor(() => expect(slugs(result.current)).toEqual(["today"]));
  });

  it("shows a row dated today", async () => {
    stubFetch({
      activities: [makeActivity({ slug: "t", date: "2026-12-14" })],
    });
    const { result } = renderHook(() => useFreshActivities([A], 5));
    await waitFor(() => expect(slugs(result.current)).toEqual(["t"]));
  });

  it("applies limit after the filter", async () => {
    const seven = Array.from({ length: 7 }, (_, i) =>
      makeActivity({ slug: `r${i}`, date: `2026-11-0${i + 1}` }),
    );
    stubFetch({ activities: seven });
    const first = renderHook(() => useFreshActivities([A], 5));
    await waitFor(() =>
      expect(slugs(first.result.current)).toEqual([
        "r6",
        "r5",
        "r4",
        "r3",
        "r2",
      ]),
    );
    cleanup();

    const future = [
      makeActivity({ slug: "f1", date: "2027-02-01" }),
      makeActivity({ slug: "f2", date: "2027-01-01" }),
      ...seven.slice(0, 6),
    ];
    stubFetch({ activities: future });
    const second = renderHook(() => useFreshActivities([A], 5));
    await waitFor(() =>
      expect(slugs(second.result.current)).toEqual([
        "r5",
        "r4",
        "r3",
        "r2",
        "r1",
      ]),
    );
  });

  it("keeps backend order for rows sharing a date", async () => {
    stubFetch({
      activities: ["x", "y", "z"].map((slug) =>
        makeActivity({ slug, date: "2026-12-01" }),
      ),
    });
    const { result } = renderHook(() => useFreshActivities([A], 5));
    await waitFor(() => expect(slugs(result.current)).toEqual(["x", "y", "z"]));
  });

  it("leaves an identical refresh equal and in the same order", async () => {
    const fn = stubFetch({ activities: [A, B] });
    const { result } = renderHook(() => useFreshActivities([A, B], 5));
    await waitFor(() => expect(fn).toHaveBeenCalled());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(result.current).toEqual([A, B]);
  });

  it("does not update state or log after unmount", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    let resolve!: (v: unknown) => void;
    const pending = new Promise((r) => (resolve = r));
    vi.stubGlobal(
      "fetch",
      vi.fn(() => pending),
    );
    const { result, unmount } = renderHook(() => useFreshActivities([A], 5));
    unmount();
    await act(async () => {
      resolve({
        ok: true,
        status: 200,
        json: async () => ({
          activities: [makeActivity({ slug: "late", date: "2026-12-10" })],
        }),
      });
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(errors).not.toHaveBeenCalled();
    expect(slugs(result.current)).toEqual(["a"]);
    errors.mockRestore();
  });

  it("always returns an array of rows", async () => {
    const fn = vi.fn(() => Promise.reject(new TypeError("offline")));
    vi.stubGlobal("fetch", fn);
    const { result } = renderHook(() => useFreshActivities([A], 5));
    expect(Array.isArray(result.current)).toBe(true);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(Array.isArray(result.current)).toBe(true);
  });
});

describe("useFreshCampaignNames", () => {
  const initial = { r4u: "Run for Ukraine 2026" };

  it("returns initial first and requests /campaigns with no-store", () => {
    const fn = stubFetch({ campaigns: [] });
    const { result } = renderHook(() => useFreshCampaignNames(initial));
    expect(result.current).toBe(initial);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url.endsWith("/campaigns")).toBe(true);
    expect(init.cache).toBe("no-store");
  });

  it("replaces the map whole on a non-empty list", async () => {
    stubFetch({
      campaigns: [
        { slug: "r4u", name: "Run for Ukraine 2026 (final)" },
        { slug: "vigil", name: "Vigil" },
      ],
    });
    const { result } = renderHook(() => useFreshCampaignNames(initial));
    await waitFor(() =>
      expect(result.current).toEqual({
        r4u: "Run for Ukraine 2026 (final)",
        vigil: "Vigil",
      }),
    );
  });

  it("keeps the build map on reject, 503, malformed and empty", async () => {
    const failures = [
      vi.fn(() => Promise.reject(new TypeError("offline"))),
      vi.fn(() =>
        Promise.resolve({ ok: false, status: 503, json: async () => ({}) }),
      ),
      stubFetch({ campaigns: "x" }),
      stubFetch({ campaigns: [] }),
    ];
    for (const fn of failures) {
      vi.stubGlobal("fetch", fn);
      const { result } = renderHook(() => useFreshCampaignNames(initial));
      await waitFor(() => expect(fn).toHaveBeenCalled());
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      expect(result.current).toBe(initial);
      cleanup();
    }
  });

  it("never yields a name for an unknown or prototype slug", async () => {
    stubFetch({ campaigns: [{ slug: "vigil", name: "Vigil" }] });
    const { result } = renderHook(() => useFreshCampaignNames(initial));
    await waitFor(() => expect(result.current).toEqual({ vigil: "Vigil" }));
    expect(campaignName(result.current, "unknown-slug")).toBeUndefined();
    expect(campaignName(result.current, "constructor")).toBeUndefined();
  });
});
