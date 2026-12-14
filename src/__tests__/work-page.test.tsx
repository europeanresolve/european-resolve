vi.mock("server-only", () => ({}));

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import WorkPage, { metadata } from "@/app/work/page";
import { t } from "@/locales";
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

type Answer = { ok: boolean; status: number; body: unknown } | "reject";

const ok = (body: unknown): Answer => ({ ok: true, status: 200, body });
const down: Answer = { ok: false, status: 503, body: {} };

function stubBackend({
  activities,
  campaigns = ok({
    campaigns: [{ slug: "r4u", name: "Run for Ukraine 2026" }],
  }),
}: {
  activities: Answer;
  campaigns?: Answer;
}) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      const answer = url.includes("/campaigns") ? campaigns : activities;
      if (answer === "reject") return Promise.reject(new Error("offline"));
      return Promise.resolve({
        ok: answer.ok,
        status: answer.status,
        json: async () => answer.body,
      });
    }),
  );
}

const feed = (...rows: Activity[]) => ok({ activities: rows });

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

describe("WorkPage render", () => {
  it("shows the heading and visible rows newest first, hiding future ones", async () => {
    stubBackend({
      activities: feed(
        makeActivity({ slug: "s1", title: "Second row", date: "2026-12-08" }),
        makeActivity({ slug: "s2", title: "Older row", date: "2026-09-28" }),
        makeActivity({ slug: "s3", title: "Future row", date: "2026-12-20" }),
      ),
    });
    const { container } = render(await WorkPage());
    expect(
      screen.getByRole("heading", { level: 1, name: "Our work" }),
    ).toBeInTheDocument();
    const rows = screen.getAllByRole("article");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Second row");
    expect(rows[1]).toHaveTextContent("Older row");
    expect(container.innerHTML).not.toContain("Future row");
  });

  it("names a mapped campaign and never prints an unknown or prototype slug", async () => {
    stubBackend({
      activities: feed(
        makeActivity({ slug: "m", title: "Mapped", campaign: "r4u" }),
        makeActivity({ slug: "u", title: "Unmapped", campaign: "gone" }),
        makeActivity({ slug: "p", title: "Proto", campaign: "constructor" }),
      ),
    });
    const { container } = render(await WorkPage());
    const rows = screen.getAllByRole("article");
    const byTitle = (title: string) =>
      rows.find((r) => r.textContent?.includes(title))!;
    expect(byTitle("Mapped")).toHaveTextContent(
      "Campaign: Run for Ukraine 2026",
    );
    expect(byTitle("Unmapped")).not.toHaveTextContent("Campaign:");
    expect(byTitle("Proto")).not.toHaveTextContent("Campaign:");
    expect(container.innerHTML).not.toContain("gone");
    expect(container.innerHTML).not.toContain("constructor");
  });

  it("has only the h1 and the intro paragraph in the header", async () => {
    stubBackend({ activities: feed(makeActivity({ title: "Only row" })) });
    render(await WorkPage());
    const h1 = screen.getByRole("heading", { level: 1 });
    const intro = h1.nextElementSibling;
    expect(intro?.tagName).toBe("P");
    expect(intro).toHaveTextContent(t("work.listIntro"));
    expect(intro?.textContent).toBe(t("work.listIntro"));
    expect(intro?.nextElementSibling?.tagName).toBe("OL");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    const headings = screen.getAllByRole("heading");
    expect(headings).toHaveLength(2);
    for (const h of headings) {
      expect(h.textContent).not.toMatch(/^20\d\d$/);
    }
    const source = readFileSync(
      path.join(process.cwd(), "src/app/work/page.tsx"),
      "utf8",
    );
    expect(source).not.toContain("LanguageSwitcher");
  });

  it("lists every activity with no cap", async () => {
    const twelve = Array.from({ length: 12 }, (_, i) =>
      makeActivity({
        slug: `row-${i}`,
        title: `Row ${i}`,
        date: `2026-11-${String(i + 1).padStart(2, "0")}`,
      }),
    );
    stubBackend({ activities: feed(...twelve) });
    render(await WorkPage());
    expect(screen.getAllByRole("article")).toHaveLength(12);
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
    cleanup();

    stubBackend({ activities: feed(makeActivity()) });
    render(await WorkPage());
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("WorkPage metadata", () => {
  it("mirrors the volunteer page shape for /work", () => {
    expect(metadata.title).toBe("Our work | European Resolve");
    expect(metadata.description).toBe(
      "Roundtables, street actions, op-eds and campaigns for a safe, democratic Europe. Every activity, newest first, with what it achieved.",
    );
    expect(metadata.description).toBe(t("work.listIntro"));
    expect(metadata.alternates?.canonical).toBe(
      "https://european-resolve.org/work",
    );
    expect(metadata.openGraph).toMatchObject({
      url: "https://european-resolve.org/work",
      siteName: "European Resolve",
      type: "website",
    });
    expect(metadata.twitter).toMatchObject({ card: "summary" });
  });
});

describe("WorkPage fails closed", () => {
  const good = feed(makeActivity());

  it.each([
    [
      "fetch rejects",
      { activities: "reject" as Answer, campaigns: "reject" as Answer },
    ],
    ["activities answer 503", { activities: down }],
    ["activities body is {}", { activities: ok({}) }],
    ["campaigns answer 503", { activities: good, campaigns: down }],
    [
      "campaigns list is empty",
      { activities: good, campaigns: ok({ campaigns: [] }) },
    ],
  ])("rejects when %s", async (_name, backend) => {
    stubBackend(backend);
    await expect(WorkPage()).rejects.toThrow(/Refusing to build/);
  });

  it("rejects an empty feed", async () => {
    stubBackend({ activities: ok({ activities: [] }) });
    await expect(WorkPage()).rejects.toThrow(/empty feed/);
  });

  it("rejects when every row is dated after today", async () => {
    stubBackend({
      activities: feed(makeActivity({ date: "2026-12-15" })),
    });
    await expect(WorkPage()).rejects.toThrow(/empty feed/);
  });
});

describe("work CSS contract", () => {
  const read = (file: string) =>
    readFileSync(path.join(process.cwd(), file), "utf8");

  it("page.module.css paints Paper, shell width, 7rem and the amber underline", () => {
    const css = read("src/app/work/page.module.css");
    for (const piece of [
      "background-color: var(--color-background)",
      "max-width: var(--max-width-content)",
      "7rem",
      "width: 3.5rem",
      "height: 3px",
      "var(--color-amber)",
    ]) {
      expect(css).toContain(piece);
    }
  });

  it("ActivityList.module.css resets the list and separates rows", () => {
    const css = read("src/components/ui/ActivityList.module.css");
    for (const piece of [
      "list-style: none",
      "border-top: 1px solid var(--color-border-subtle)",
      "padding-top: 0",
      "margin: 0",
    ]) {
      expect(css).toContain(piece);
    }
  });
});
