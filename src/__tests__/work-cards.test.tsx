import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ActivityCard } from "@/components/ui/ActivityCard";
import { ActivityRow } from "@/components/ui/ActivityRow";
import { ActivityMeta } from "@/components/ui/ActivityMeta";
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
    for (const needle of [
      "25rem",
      "10rem",
      "min-width: 30rem",
      "var(--space-8)",
      "6rem",
    ]) {
      expect(tile, `DateTile.module.css lacks ${needle}`).toContain(needle);
    }
    expect(meta).toContain("justify-content: flex-start");
    for (const css of [card, tile, meta]) {
      expect(css).not.toContain("--font-semibold");
    }
  });
});

// Text between the opening brace of `header` and its closing brace.
const ruleBlock = (css: string, header: string): string => {
  const start = css.indexOf(header);
  if (start === -1) return "";
  const end = css.indexOf("}", start);
  return css.slice(start, end);
};

describe("ActivityRow", () => {
  const full = makeActivity({
    impact: "IMPACT-LINE",
    summary: "SUMMARY-TEXT",
    campaign: "run-for-ukraine",
  });

  it("shows every field when present", () => {
    const { container } = render(
      <ActivityRow
        activity={full}
        campaignLine="Campaign: Run for Ukraine 2026"
      />,
    );
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(container.querySelectorAll("time")).toHaveLength(1);
    expect(screen.getByText("Street action")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Stand with Oleshky" });
    expect(link).toHaveAttribute("href", "/work/stand-with-oleshky");
    expect(link.closest("h2")).not.toBeNull();
    expect(screen.getByText("IMPACT-LINE")).toBeInTheDocument();
    expect(screen.getByText("SUMMARY-TEXT")).toBeInTheDocument();
    expect(
      screen.getByText("Campaign: Run for Ukraine 2026"),
    ).toBeInTheDocument();
    expect(container.innerHTML).not.toContain("run-for-ukraine");
  });

  it("renders no element for absent impact, summary or campaign line", () => {
    const { container } = render(
      <ActivityRow activity={makeActivity({ summary: "" })} />,
    );
    expect(container.querySelector("p")).toBeNull();
    expect(container.querySelectorAll("p:empty")).toHaveLength(0);
    expect(
      container.querySelector("article")?.querySelector(":empty:not(span)"),
    ).toBeNull();
  });

  it("renders no summary element for whitespace only", () => {
    const { container } = render(
      <ActivityRow activity={makeActivity({ summary: "  \n\t " })} />,
    );
    expect(container.querySelector("p")).toBeNull();
  });

  it("renders markup in impact and summary as literal text", () => {
    const { container } = render(
      <ActivityRow
        activity={makeActivity({
          impact: "<img src=x onerror=alert(1)>",
          summary: "**bold** <b>x</b>",
        })}
      />,
    );
    expect(container.querySelector("img, b, strong")).toBeNull();
    expect(container.textContent).toContain("**bold** <b>x</b>");
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("keeps the full long title as the link name", () => {
    const title = "T".repeat(149);
    render(<ActivityRow activity={makeActivity({ title })} />);
    expect(screen.getByRole("link", { name: title })).toBeInTheDocument();
  });

  it("never renders fields outside the seven wire fields, one link only", () => {
    const extra = {
      ...makeActivity(),
      place: "SECRET-PLACE",
      partners: "SECRET-PARTNER",
      tags: ["SECRET-TAG"],
    } as Activity;
    const { container } = render(<ActivityRow activity={extra} />);
    expect(container.innerHTML).not.toContain("SECRET-");
    expect(container.querySelectorAll("a")).toHaveLength(1);
  });

  it("source avoids raw HTML, Markdown, router link and local dates", () => {
    const src = read("ActivityRow.tsx");
    for (const banned of FORBIDDEN_SOURCE) {
      expect(src, `ActivityRow.tsx contains ${banned}`).not.toContain(banned);
    }
  });

  it("pins the row styles", () => {
    const css = read("ActivityRow.module.css");
    for (const needle of [
      "position: relative",
      "grid-template-columns: 20rem",
      "min-width: 48rem",
      "inset: 0",
      ":has(a:focus-visible)",
      "font-weight: 600",
      "var(--color-black-80)",
    ]) {
      expect(css, `ActivityRow.module.css lacks ${needle}`).toContain(needle);
    }
    expect(
      css.split("-webkit-line-clamp: 3").length - 1,
    ).toBeGreaterThanOrEqual(2);
    expect(ruleBlock(css, ".impact {")).not.toContain("line-clamp");
    expect(ruleBlock(css, ".campaign {")).not.toContain("line-clamp");
    expect(css).not.toContain("--font-semibold");
  });
});

describe("ActivityMeta align", () => {
  it("adds the start class only for align start", () => {
    const { container, rerender } = render(
      <ActivityMeta date="2026-12-05" category="Street action" />,
    );
    expect(container.firstElementChild!.className).not.toMatch(/start/);
    rerender(
      <ActivityMeta date="2026-12-05" category="Street action" align="start" />,
    );
    expect(container.firstElementChild!.className).toMatch(/start/);
    expect(container.querySelector("time")).toHaveTextContent(
      "5 December 2026",
    );
    expect(screen.getByText("Street action")).toBeInTheDocument();
  });
});
