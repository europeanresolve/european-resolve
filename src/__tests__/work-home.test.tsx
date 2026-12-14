vi.mock("server-only", () => ({}));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import Home from "@/app/page";
import type { Activity } from "@/lib/work";

const LEAD =
  "We exist to turn Europe's concern into resolve, and resolve into action.";
const INTRO =
  "From closed-door advocacy to public campaigns, check out our latest activities:";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    slug: "a",
    title: "Activity",
    date: "2025-03-01",
    category: "Street action",
    impact: null,
    summary: null,
    campaign: null,
    ...overrides,
  };
}

// Seven visible rows (newest first: n1..n7) plus one dated in the future.
const seven = Array.from({ length: 7 }, (_, i) =>
  makeActivity({
    slug: `n${i + 1}`,
    title: `Visible item ${i + 1}`,
    date: `2025-0${7 - i}-10`,
  }),
);
const future = makeActivity({
  slug: "far",
  title: "Far future item",
  date: "2999-01-01",
});

let urls: string[] = [];

function stubFetch(answer: {
  ok?: boolean;
  status?: number;
  body?: unknown;
  reject?: boolean;
}) {
  urls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      urls.push(url);
      if (answer.reject) return Promise.reject(new Error("offline"));
      return Promise.resolve({
        ok: answer.ok ?? true,
        status: answer.status ?? 200,
        json: async () => answer.body,
      });
    }),
  );
}

const stubBackend = (activities: Activity[]) =>
  stubFetch({ body: { activities } });

beforeEach(() => {
  // Only Date is faked so the AbortController timer keeps running.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Home composition", () => {
  it("keeps the hero and follows it with the Our work section", async () => {
    stubBackend([...seven, future]);
    const { container } = render(await Home());
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "European Resolve is being built.",
      }),
    ).toBeInTheDocument();
    expect(container.querySelector("h1 + p")?.textContent).toBe(LEAD);
    expect(screen.getByRole("link", { name: "More about us" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(
      screen.getByRole("region", { name: "Our work" }),
    ).toBeInTheDocument();
  });

  it("shows the intro, the All activities link and the five newest cards", async () => {
    stubBackend([...seven, future]);
    const { container } = render(await Home());
    const section = screen.getByRole("region", { name: "Our work" });
    expect(within(section).getByText(INTRO)).toBeInTheDocument();
    expect(
      within(section).getByRole("link", { name: /All activities/ }),
    ).toHaveAttribute("href", "/work");
    const hrefs = Array.from(section.querySelectorAll("a"))
      .map((a) => a.getAttribute("href"))
      .filter((h) => h?.startsWith("/work/"));
    expect(hrefs).toEqual([
      "/work/n1",
      "/work/n2",
      "/work/n3",
      "/work/n4",
      "/work/n5",
    ]);
    for (const absent of ["Visible item 6", "Visible item 7", "Far future"]) {
      expect(container.innerHTML).not.toContain(absent);
    }
  });

  it("places the hero before the carousel", async () => {
    stubBackend(seven);
    const { container } = render(await Home());
    const hero = container.querySelector("h1")!.closest("section")!;
    const work = screen.getByRole("region", { name: "Our work" });
    expect(
      hero.compareDocumentPosition(work) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows no campaign tag or impact for a campaign activity", async () => {
    stubBackend([
      makeActivity({
        slug: "c1",
        title: "Campaign item",
        campaign: "r4u",
        impact: "Reached many people",
      }),
      ...seven.slice(1),
    ]);
    const { container } = render(await Home());
    expect(container.innerHTML).toContain("Campaign item");
    expect(container.textContent).not.toContain("Campaign");
    expect(container.textContent).not.toContain("Reached many people");
  });
});

describe("Home fails closed", () => {
  it.each([
    ["fetch rejects", { reject: true }],
    ["503", { ok: false, status: 503, body: {} }],
    ["malformed body", { body: {} }],
    ["empty list", { body: { activities: [] } }],
    ["only future rows", { body: { activities: [future] } }],
  ])("rejects when the backend gives %s", async (_label, answer) => {
    stubFetch(answer);
    await expect(Home()).rejects.toThrow();
  });
});

describe("Home requests and markup", () => {
  it("only ever asks for /activities", async () => {
    stubBackend(seven);
    render(await Home());
    await vi.waitFor(() => expect(urls.length).toBeGreaterThan(1));
    for (const url of urls) {
      expect(url.endsWith("/activities")).toBe(true);
      expect(url).not.toContain("/campaigns");
    }
  });

  it("has unique ids and no em dash", async () => {
    stubBackend(seven);
    const { container } = render(await Home());
    const ids = Array.from(container.querySelectorAll("[id]")).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(container.textContent).not.toContain("—");
  });

  it("stays scoped to the Our work section (D-30)", () => {
    const source = readFileSync(
      path.join(process.cwd(), "src/app/page.tsx"),
      "utf8",
    );
    expect(source).not.toContain("Latest work");
    expect(source).not.toContain("Next section");
  });
});
