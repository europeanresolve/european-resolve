import { afterEach, describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  ActivityNotFound,
  ActivitySkeleton,
  ActivityUnavailable,
} from "@/components/ui/ActivityStates";
import { activityLabels } from "@/lib/work-labels";
import { en } from "@/locales/en";

afterEach(cleanup);

const states = activityLabels().states;

describe("ActivitySkeleton", () => {
  it("is a busy wrapper with a status label, no heading and aria-hidden bars", () => {
    const { container } = render(<ActivitySkeleton label="Loading activity" />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading activity");
    expect(screen.queryByRole("heading")).toBeNull();
    const hidden = wrapper.querySelectorAll('[aria-hidden="true"]');
    // tile + 2 title bars + 3 lead bars
    expect(hidden).toHaveLength(6);
    // every element other than the status one is aria-hidden
    for (const el of Array.from(wrapper.children)) {
      if (el.getAttribute("role") === "status") continue;
      expect(el).toHaveAttribute("aria-hidden", "true");
    }
  });
});

describe("ActivityNotFound", () => {
  it("renders one h1, one paragraph and the See all link, no button", () => {
    const { container } = render(<ActivityNotFound labels={states} />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("We couldn't find this activity.");
    expect(h1).toHaveAttribute("tabindex", "-1");
    expect(container.querySelectorAll("p")).toHaveLength(1);
    expect(container.querySelector("p")).toHaveTextContent(states.notFoundBody);
    const link = screen.getByRole("link", { name: /See all our work/ });
    expect(link).toHaveAttribute("href", "/work");
    expect(link.querySelector('span[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ActivityUnavailable", () => {
  it("renders the honest copy, Reload before the link, and calls onReload", () => {
    const onReload = vi.fn();
    const { container } = render(
      <ActivityUnavailable labels={states} onReload={onReload} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "This activity couldn't be loaded right now.",
    );
    expect(container.querySelectorAll("p")).toHaveLength(1);
    const button = screen.getByRole("button", { name: "Reload activity" });
    const link = screen.getByRole("link", { name: /See all our work/ });
    expect(
      button.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(button);
    expect(onReload).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toMatch(/find|exist|removed/i);
  });
});

describe("headingRef", () => {
  it("points at the h1 in both states", () => {
    const a = createRef<HTMLHeadingElement>();
    const b = createRef<HTMLHeadingElement>();
    render(
      <>
        <ActivityNotFound labels={states} headingRef={a} />
        <ActivityUnavailable
          labels={states}
          onReload={() => {}}
          headingRef={b}
        />
      </>,
    );
    expect(a.current?.tagName).toBe("H1");
    expect(b.current?.tagName).toBe("H1");
    expect(a.current).not.toBe(b.current);
  });
});

describe("activityLabels", () => {
  it("returns the en string for every field", () => {
    const l = activityLabels();
    const table: [string, string][] = [
      [l.home, en["work.breadcrumbHome"]],
      [l.work, en["work.heading"]],
      [l.notFoundMetaTitle, en["work.notFound.metaTitle"]],
      [l.article.campaign, en["work.campaign"]],
      [l.article.tableLabel, en["work.tableLabel"]],
      [l.article.share.label, en["work.share.label"]],
      [l.article.share.whatsapp, en["work.share.whatsapp"]],
      [l.article.share.linkedin, en["work.share.linkedin"]],
      [l.article.share.facebook, en["work.share.facebook"]],
      [l.article.share.bluesky, en["work.share.bluesky"]],
      [l.article.share.email, en["work.share.email"]],
      [l.article.share.copy, en["work.share.copy"]],
      [l.article.share.copied, en["work.share.copied"]],
      [l.article.share.copyFailed, en["work.share.copyFailed"]],
      [l.states.loading, en["work.loading"]],
      [l.states.notFoundTitle, en["work.notFound.title"]],
      [l.states.notFoundBody, en["work.notFound.body"]],
      [l.states.seeAll, en["work.seeAll"]],
      [l.states.unavailableTitle, en["work.unavailable.title"]],
      [l.states.unavailableBody, en["work.unavailable.body"]],
      [l.states.reload, en["work.reload"]],
    ];
    for (const [actual, expected] of table) expect(actual).toBe(expected);
  });
});

describe("CSS contract", () => {
  const read = (f: string) =>
    readFileSync(path.join(process.cwd(), "src/components/ui", f), "utf8");
  const css = read("ActivityStates.module.css");
  const shell = read("ActivityShell.module.css");
  const both = css + shell;

  it.each([
    "prefers-reduced-motion",
    "animation: none",
    "1.5s",
    "var(--color-black-10)",
    "25rem",
    "aspect-ratio: 3 / 2",
    "min-width: 30rem",
    "var(--space-12)",
    "2.75rem",
    "var(--radius-lg)",
    "var(--color-text-primary)",
    "var(--color-black-80)",
    "outline: var(--focus-ring)",
    "font-weight: 600",
  ])("ActivityStates.module.css contains %s", (needle) => {
    expect(css).toContain(needle);
  });

  it.each(["4.0625rem", "var(--max-width-narrow)", "var(--max-width-content)"])(
    "ActivityShell.module.css contains %s",
    (needle) => {
      expect(shell).toContain(needle);
    },
  );

  it("uses no hex colour and never --color-link-hover", () => {
    expect(both).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(both).not.toContain("--color-link-hover");
  });
});
