import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ActivityPage } from "@/components/ui/ActivityPage";
import { activityLabels } from "@/lib/work-labels";
import type { ActivityDetail } from "@/lib/work";

const SLUG = "stand-with-oleshky";
const SHARE_URL = "https://european-resolve.org/work/stand-with-oleshky/";

function makeDetail(overrides: Partial<ActivityDetail> = {}): ActivityDetail {
  return {
    slug: SLUG,
    title: "Baked title",
    date: "2026-12-05",
    category: "Street action",
    impact: null,
    summary: null,
    campaign: "r4u",
    body: "Baked body",
    ...overrides,
  };
}

type Answer = { status: number; body?: unknown } | "reject" | "badjson";

// Answers by URL: /activities/<slug> and /campaigns.
function stubBackend(opts: { activity?: Answer; campaigns?: Answer }) {
  const answer = (a: Answer | undefined) => {
    if (a === "reject") return Promise.reject(new TypeError("network"));
    if (a === "badjson") {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("bad json");
        },
      });
    }
    const { status, body } = a ?? { status: 503 };
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    });
  };
  const fn = vi.fn((url: string) =>
    String(url).includes("/activities/")
      ? answer(opts.activity)
      : answer(opts.campaigns),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  // Only Date is faked so waitFor keeps working.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const renderPage = (
  activity = makeDetail(),
  campaignNames: Record<string, string> = {},
) =>
  render(
    <ActivityPage
      activity={activity}
      campaignNames={campaignNames}
      shareUrl={SHARE_URL}
      labels={activityLabels()}
    />,
  );

describe("ActivityPage baked render and in-place refresh", () => {
  it("shows the baked activity and breadcrumbs before any fetch resolves", () => {
    stubBackend({});
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Baked title" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("article")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(within(nav).getByRole("link", { name: "Our work" })).toHaveAttribute(
      "href",
      "/work",
    );
    expect(within(nav).getByText("Baked title")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("replaces the content in place: same article node, fresh title in H1 and breadcrumb", async () => {
    stubBackend({
      activity: {
        status: 200,
        body: {
          activity: makeDetail({ title: "Fresh title", body: "Fresh body" }),
        },
      },
    });
    renderPage();
    const before = screen.getByRole("article");
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 1, name: "Fresh title" }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("article")).toBe(before);
    expect(screen.getByText("Fresh body")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByText("Fresh title")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("requests the activity and the campaigns with cache no-store", async () => {
    const fn = stubBackend({});
    renderPage();
    await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
    const calls = fn.mock.calls as unknown as [string, RequestInit][];
    const act = calls.find(([u]) => u.endsWith(`/activities/${SLUG}`));
    const camp = calls.find(([u]) => u.includes("/campaigns"));
    expect(act?.[1].cache).toBe("no-store");
    expect(camp?.[1].cache).toBe("no-store");
  });

  it("shows the baked campaign name, then the refreshed one", async () => {
    stubBackend({
      campaigns: {
        status: 200,
        body: { campaigns: [{ slug: "r4u", name: "Fresh name" }] },
      },
    });
    renderPage(makeDetail(), { r4u: "Baked name" });
    expect(screen.getByText("Campaign: Baked name")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText("Campaign: Fresh name")).toBeInTheDocument(),
    );
  });

  it("points the Share links at the canonical shareUrl", () => {
    stubBackend({});
    renderPage();
    const mail = screen.getByRole("link", { name: "Share by email" });
    expect(mail.getAttribute("href")).toContain(encodeURIComponent(SHARE_URL));
  });
});

describe("ActivityPage refresh failures and takedown", () => {
  const failures: [string, Answer][] = [
    ["a 503", { status: 503 }],
    ["a network error", "reject"],
    ["bad JSON", "badjson"],
    [
      "a different slug",
      {
        status: 200,
        body: { activity: makeDetail({ slug: "other", title: "Other" }) },
      },
    ],
  ];

  it.each(failures)(
    "keeps the baked content on %s and adds nothing",
    async (_n, answer) => {
      const fn = stubBackend({ activity: answer });
      const { container } = renderPage();
      const html = container.innerHTML;
      await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
      await act(async () => {
        await Promise.resolve();
      });
      expect(
        screen.getByRole("heading", { level: 1, name: "Baked title" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByRole("status")).toBeNull();
      expect(container.innerHTML).toBe(html);
    },
  );

  it("replaces the article with the Not found state on a 404", async () => {
    stubBackend({ activity: { status: 404 } });
    renderPage();
    const h1 = await screen.findByRole("heading", {
      level: 1,
      name: "We couldn't find this activity.",
    });
    expect(screen.queryByRole("article")).toBeNull();
    expect(
      screen.getByText(
        "It may have been removed, or the link may be incomplete.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /See all our work/ }),
    ).toHaveAttribute("href", "/work");
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getAllByRole("listitem")).toHaveLength(2);
    expect(within(nav).queryByText("Baked title")).toBeNull();
    expect(document.title).toBe("Activity not found | European Resolve");
    expect(document.activeElement).not.toBe(h1);
  });

  it("gives the Not found state for an activity dated after today", async () => {
    stubBackend({
      activity: {
        status: 200,
        body: { activity: makeDetail({ date: "2026-12-15" }) },
      },
    });
    renderPage();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "We couldn't find this activity.",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("ignores a response that arrives after unmount", async () => {
    let resolve!: (v: unknown) => void;
    const pending = new Promise((r) => {
      resolve = r;
    });
    const fn = vi.fn((url: string) =>
      String(url).includes("/activities/")
        ? pending
        : Promise.resolve({ ok: true, status: 200, json: async () => ({}) }),
    );
    vi.stubGlobal("fetch", fn);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount, container } = renderPage();
    unmount();
    await act(async () => {
      resolve({ ok: false, status: 404, json: async () => ({}) });
      await Promise.resolve();
    });
    expect(errors).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe("");
    errors.mockRestore();
  });

  it("keeps the baked campaign line when /campaigns answers 503", async () => {
    const fn = stubBackend({ campaigns: { status: 503 } });
    renderPage(makeDetail(), { r4u: "Baked name" });
    await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText("Campaign: Baked name")).toBeInTheDocument();
  });
});
