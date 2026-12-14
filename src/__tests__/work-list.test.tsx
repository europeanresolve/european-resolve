import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { ActivityList } from "@/components/ui/ActivityList";
import type { Activity } from "@/lib/work";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    slug: "a",
    title: "Activity",
    date: "2026-12-05",
    category: "Street action",
    impact: null,
    summary: null,
    campaign: null,
    ...overrides,
  };
}

const A = makeActivity({ slug: "a", title: "Alpha", date: "2026-12-05" });
const B = makeActivity({ slug: "b", title: "Beta", date: "2026-09-28" });
const N = makeActivity({ slug: "n", title: "Newer", date: "2026-12-10" });

type Answer =
  | { ok: boolean; status: number; body: unknown }
  | "reject"
  | "pending";

const ok = (body: unknown): Answer => ({ ok: true, status: 200, body });
const down: Answer = { ok: false, status: 503, body: {} };
const feed = (...rows: Activity[]) => ok({ activities: rows });

// Answers by URL. "pending" never settles, so the first render is observable.
function stubBackend(activities: Answer, campaigns: Answer = "pending") {
  const fn = vi.fn((url: string) => {
    const answer = url.includes("/campaigns") ? campaigns : activities;
    if (answer === "pending") return new Promise<never>(() => {});
    if (answer === "reject") return Promise.reject(new Error("offline"));
    return Promise.resolve({
      ok: answer.ok,
      status: answer.status,
      json: async () => answer.body,
    });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const renderList = (
  initial: Activity[] = [A, B],
  campaignNames: Record<string, string> = {},
) =>
  render(
    <ActivityList
      initial={initial}
      campaignNames={campaignNames}
      campaignLabel="Campaign: {name}"
    />,
  );

// Lets both refresh promises settle so "nothing changed" is a real assertion.
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

const titles = () =>
  screen.getAllByRole("article").map((a) => a.querySelector("h2")?.textContent);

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

describe("ActivityList first render", () => {
  it("shows the pre-built rows with no status, alert or message while pending", () => {
    stubBackend("pending");
    const { container } = renderList();
    expect(titles()).toEqual(["Alpha", "Beta"]);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(container.textContent).not.toMatch(
      /loading|no activities|failed|error/i,
    );
  });

  it("renders every row with no cap: 12 rows, then 1", () => {
    stubBackend("pending");
    const twelve = Array.from({ length: 12 }, (_, i) =>
      makeActivity({ slug: `row-${i}`, title: `Row ${i}` }),
    );
    renderList(twelve);
    expect(screen.getAllByRole("article")).toHaveLength(12);
    cleanup();
    renderList([A]);
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("is an ordered list with role list and one article per item", () => {
    stubBackend("pending");
    const { container } = renderList();
    const ol = container.querySelector("ol");
    expect(ol).toHaveAttribute("role", "list");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    for (const li of items) {
      expect(li.querySelectorAll("article")).toHaveLength(1);
    }
  });
});

describe("ActivityList refresh", () => {
  it("replaces the list: a new row appears and a removed row disappears", async () => {
    stubBackend(feed(N, A));
    renderList();
    await waitFor(() => expect(titles()).toEqual(["Newer", "Alpha"]));
    expect(screen.queryByText("Beta")).toBeNull();
  });

  it.each([
    ["fetch rejects", "reject" as Answer],
    ["503", down],
    ["body {}", ok({})],
    ["empty list", feed()],
    [
      "all rows in the future",
      feed(makeActivity({ slug: "f", date: "2026-12-15" })),
    ],
  ])(
    "keeps the pre-built rows when the refresh is %s",
    async (_name, answer) => {
      const fn = stubBackend(answer);
      renderList();
      await waitFor(() => expect(fn).toHaveBeenCalled());
      await settle();
      expect(titles()).toEqual(["Alpha", "Beta"]);
    },
  );

  it("filters by the Brussels date at refresh time", async () => {
    // 23:30 UTC on Dec 6 is already Dec 7 in Brussels.
    vi.setSystemTime(new Date("2026-12-06T23:30:00Z"));
    stubBackend(
      feed(
        makeActivity({ slug: "today", title: "Today", date: "2026-12-07" }),
        makeActivity({
          slug: "tomorrow",
          title: "Tomorrow",
          date: "2026-12-08",
        }),
      ),
    );
    renderList([B]);
    await waitFor(() => expect(titles()).toEqual(["Today"]));
  });

  it("keeps the DOM node of a row that was already shown", async () => {
    stubBackend(feed(N, A));
    renderList();
    const before = screen.getAllByRole("article")[0];
    expect(before).toHaveTextContent("Alpha");
    await waitFor(() => expect(titles()).toEqual(["Newer", "Alpha"]));
    const after = screen
      .getAllByRole("article")
      .find((a) => a.textContent?.includes("Alpha"));
    expect(after).toBe(before);
  });

  it("keeps equal-date rows in backend order", async () => {
    const same = ["x", "y", "z"].map((slug) =>
      makeActivity({ slug, title: slug.toUpperCase(), date: "2026-12-01" }),
    );
    stubBackend(feed(...same));
    renderList();
    await waitFor(() => expect(titles()).toEqual(["X", "Y", "Z"]));
  });
});

describe("ActivityList campaign names", () => {
  const withCampaign = makeActivity({
    slug: "c",
    title: "Campaign row",
    campaign: "new-campaign",
  });

  it("shows no line for an unknown slug, then the name once the refresh answers", async () => {
    stubBackend(
      "pending",
      ok({ campaigns: [{ slug: "new-campaign", name: "New Campaign" }] }),
    );
    const { container } = renderList([withCampaign]);
    expect(container.textContent).not.toContain("Campaign:");
    expect(container.textContent).not.toContain("new-campaign");
    await waitFor(() =>
      expect(screen.getByText("Campaign: New Campaign")).toBeInTheDocument(),
    );
  });

  it.each([
    ["fails", down],
    ["rejects", "reject" as Answer],
    ["is empty", ok({ campaigns: [] })],
  ])(
    "keeps the build map when the campaigns refresh %s",
    async (_n, answer) => {
      const fn = stubBackend("pending", answer);
      renderList([withCampaign], { "new-campaign": "Build Name" });
      await waitFor(() => expect(fn).toHaveBeenCalled());
      await settle();
      expect(screen.getByText("Campaign: Build Name")).toBeInTheDocument();
    },
  );

  it("shows a name containing $& exactly as typed", async () => {
    stubBackend(
      "pending",
      ok({ campaigns: [{ slug: "new-campaign", name: "Tom $& Jerry" }] }),
    );
    renderList([withCampaign]);
    await waitFor(() =>
      expect(screen.getByText("Campaign: Tom $& Jerry")).toBeInTheDocument(),
    );
  });
});
