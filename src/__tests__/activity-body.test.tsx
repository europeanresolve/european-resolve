import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { ActivityBody } from "@/components/ui/ActivityBody";

afterEach(cleanup);

const renderBody = (markdown: string, tableLabel = "Table") =>
  render(<ActivityBody markdown={markdown} tableLabel={tableLabel} />);

describe("ActivityBody tracer", () => {
  it("remaps # to h2 and leaves no h1", () => {
    const { container } = renderBody("# A");
    expect(container.querySelector("h2")).toHaveTextContent("A");
    expect(container.querySelector("h1")).toBeNull();
  });

  it("wraps a GFM table in a focusable labelled region", () => {
    const { container } = renderBody("| a | b |\n| - | - |\n| 1 | 2 |", "Costs");
    const table = container.querySelector("table");
    expect(table).not.toBeNull();
    const region = table!.parentElement!;
    expect(region.tagName).toBe("DIV");
    expect(region).toHaveAttribute("role", "region");
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveAttribute("aria-label", "Costs");
  });

  it("renders a javascript: link as text with no anchor", () => {
    const { container } = renderBody("[x](javascript:alert(1))");
    expect(container.querySelector("a")).toBeNull();
    expect(container).toHaveTextContent("x");
  });

  it("keeps the href of an https link", () => {
    const { container } = renderBody("[ok](https://example.org)");
    expect(container.querySelector("a")).toHaveAttribute(
      "href",
      "https://example.org",
    );
  });
});
