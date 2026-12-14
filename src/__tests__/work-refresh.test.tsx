import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { useFreshActivities } from "@/lib/useFreshActivities";
import type { Activity } from "@/lib/work";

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
