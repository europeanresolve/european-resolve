import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ActivityCard } from "@/components/ui/ActivityCard";
import type { Activity } from "@/lib/work";

afterEach(cleanup);

const makeActivity = (overrides: Partial<Activity> = {}): Activity => ({
  slug: "stand-with-oleshky",
  title: "Stand with Oleshky",
  date: "2026-09-28",
  category: "Street action",
  impact: null,
  summary: null,
  campaign: null,
  ...overrides,
});

const read = (file: string): string =>
  readFileSync(path.join(process.cwd(), "src/components/ui", file), "utf8");

// Pieces a source file must never contain: raw HTML injection, a Markdown
// renderer, the router link, local-time date parsing, the locale bundle.
const FORBIDDEN_SOURCE = [
  "dangerouslySetInnerHTML",
  "react-markdown",
  "next/link",
  "new Date(",
  "@/locales",
];

describe("ActivityCard", () => {
  it("links the title to /work/<slug> inside an h3", () => {
    render(<ActivityCard activity={makeActivity()} />);
    const link = screen.getByRole("link", { name: "Stand with Oleshky" });
    expect(link).toHaveAttribute("href", "/work/stand-with-oleshky");
    expect(link.closest("h3")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 3 })).toContainElement(link);
  });

  it("shows one time element with the full date, read once", () => {
    const { container } = render(<ActivityCard activity={makeActivity()} />);
    const times = container.querySelectorAll("time");
    expect(times).toHaveLength(1);
    expect(times[0]).toHaveAttribute("datetime", "2026-09-28");
    expect(times[0]).toHaveTextContent("28 September 2026");
    expect(screen.getAllByText("28 September 2026")).toHaveLength(1);
  });

  it("shows the badge and an aria-hidden date tile", () => {
    const { container } = render(<ActivityCard activity={makeActivity()} />);
    expect(screen.getByText("Street action")).toBeInTheDocument();
    const hidden = container.querySelectorAll('[aria-hidden="true"]');
    expect(hidden).toHaveLength(1);
    expect(hidden[0].textContent).toContain("28");
    expect(hidden[0].textContent).toContain("September 2026");
  });

  it("never renders impact, summary or campaign", () => {
    const { container } = render(
      <ActivityCard
        activity={makeActivity({
          impact: "IMPACT-LINE",
          summary: "SUMMARY-TEXT",
          campaign: "run-for-ukraine",
        })}
      />,
    );
    expect(container.innerHTML).not.toContain("IMPACT-LINE");
    expect(container.innerHTML).not.toContain("SUMMARY-TEXT");
    expect(container.innerHTML).not.toContain("run-for-ukraine");
    expect(container.querySelectorAll("a")).toHaveLength(1);
    expect(container.querySelector("img, picture")).toBeNull();
    expect(container.querySelector("p")).toBeNull();
  });

  it("never renders fields outside the seven wire fields", () => {
    const extra = {
      ...makeActivity(),
      place: "SECRET-PLACE",
      partners: "SECRET-PARTNER",
      tags: ["SECRET-TAG"],
    } as Activity;
    const { container } = render(<ActivityCard activity={extra} />);
    expect(container.innerHTML).not.toContain("SECRET-");
  });

  it("renders markup in the title as literal text", () => {
    const title = "<img src=x onerror=alert(1)>";
    const { container } = render(
      <ActivityCard activity={makeActivity({ title })} />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("a")?.textContent).toBe(title);
  });

  it("keeps a hostile slug a path under /work/", () => {
    const { container } = render(
      <ActivityCard activity={makeActivity({ slug: "javascript:alert(1)" })} />,
    );
    const href = container.querySelector("a")?.getAttribute("href");
    expect(href).toBe("/work/javascript%3Aalert(1)");
    expect(href).toMatch(/^\/work\//);
  });

  it("renders Cyrillic and emoji verbatim", () => {
    render(
      <ActivityCard
        activity={makeActivity({ title: "Забіг для України 🇺🇦" })}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Забіг для України 🇺🇦" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Street action")).toBeInTheDocument();
  });

  it("renders no tile and does not throw for an unparseable date", () => {
    const { container } = render(
      <ActivityCard activity={makeActivity({ date: "not-a-date" })} />,
    );
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(container.querySelector("time")).toHaveTextContent("not-a-date");
  });
});

describe("card sources and CSS contract", () => {
  it("source files avoid raw HTML, Markdown, router link and local dates", () => {
    for (const file of [
      "DateTile.tsx",
      "ActivityMeta.tsx",
      "ActivityCard.tsx",
    ]) {
      const src = read(file);
      for (const banned of FORBIDDEN_SOURCE) {
        expect(src, `${file} contains ${banned}`).not.toContain(banned);
      }
    }
  });

  it("pins the card, tile and badge styles", () => {
    const card = read("ActivityCard.module.css");
    for (const needle of [
      "position: relative",
      "-webkit-line-clamp: 3",
      "line-clamp: 3",
      "overflow-wrap: break-word",
      "inset: 0",
      ":has(a:focus-visible)",
      "outline: var(--focus-ring)",
    ]) {
      expect(card, `ActivityCard.module.css lacks ${needle}`).toContain(needle);
    }
    const tile = read("DateTile.module.css");
    for (const needle of [
      "aspect-ratio: 3 / 2",
      "var(--color-black)",
      "var(--color-amber)",
      "font-weight: 700",
      "6rem",
    ]) {
      expect(tile, `DateTile.module.css lacks ${needle}`).toContain(needle);
    }
    const meta = read("ActivityMeta.module.css");
    for (const needle of [
      "text-transform: uppercase",
      "white-space: nowrap",
      "var(--color-amber-100)",
      "var(--color-amber-10)",
      "var(--color-black-80)",
      "font-weight: 600",
    ]) {
      expect(meta, `ActivityMeta.module.css lacks ${needle}`).toContain(needle);
    }
    for (const css of [card, tile, meta]) {
      expect(css).not.toContain("--font-semibold");
    }
  });
});
