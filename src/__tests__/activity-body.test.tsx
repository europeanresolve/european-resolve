import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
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
    const { container } = renderBody(
      "| a | b |\n| - | - |\n| 1 | 2 |",
      "Costs",
    );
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

const MIXED = [
  "Intro paragraph.",
  "",
  "## Section",
  "",
  "- one",
  "- two",
  "",
  "> quoted",
  "",
  "| a | b |",
  "| - | - |",
  "| 1 | 2 |",
  "",
  "---",
].join("\n");

describe("ActivityBody safety matrix", () => {
  it("renders raw script and onerror HTML inert", () => {
    const { container } = renderBody(
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">\n\ntext',
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html;base64,AAA",
    "vbscript:msgbox(1)",
    "//evil.example",
    "/relative",
  ])("renders %s as text with no anchor", (href) => {
    const { container } = renderBody(`[label](${href})`);
    expect(container.querySelector("a")).toBeNull();
    expect(container).toHaveTextContent("label");
  });

  it("keeps mailto links", () => {
    const { container } = renderBody("[m](mailto:a@b.example)");
    expect(container.querySelector("a")).toHaveAttribute(
      "href",
      "mailto:a@b.example",
    );
  });

  it("keeps adjacent links separate", () => {
    const { container } = renderBody(
      "[a](https://x.example)[b](https://y.example)",
    );
    const anchors = [...container.querySelectorAll("a")];
    expect(anchors.map((a) => a.textContent)).toEqual(["a", "b"]);
  });

  it("maps heading levels to h2, h3, h4 and never h1", () => {
    const { container } = renderBody(
      "# A\n\n## B\n\n### C\n\n#### D\n\n##### E\n\n###### F",
    );
    const tags = [...container.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) =>
      h.tagName.toLowerCase(),
    );
    expect(tags).toEqual(["h2", "h3", "h4", "h4", "h4", "h4"]);
  });

  it("keeps block order and column order", () => {
    const { container } = renderBody(MIXED);
    const blocks = [...container.firstElementChild!.children].map((el) =>
      el.tagName.toLowerCase(),
    );
    expect(blocks).toEqual(["p", "h3", "ul", "blockquote", "div", "hr"]);
    const headers = [...container.querySelectorAll("th")].map(
      (c) => c.textContent,
    );
    const cells = [...container.querySelectorAll("td")].map(
      (c) => c.textContent,
    );
    expect(headers).toEqual(["a", "b"]);
    expect(cells).toEqual(["1", "2"]);
  });

  it("renders the allowed inline and block set and drops code, del and img", () => {
    const { container } = renderBody(
      [
        "**bold** and *em*",
        "",
        "1. first",
        "   - nested",
        "2. second",
        "",
        "> quote",
        "",
        "---",
        "",
        "line one  ",
        "line two",
        "",
        "`inline` ~~gone~~ ![alt](https://x.example/i.png)",
        "",
        "```",
        "fenced",
        "```",
      ].join("\n"),
    );
    for (const tag of ["strong", "em", "ol", "ul", "blockquote", "hr", "br"]) {
      expect(container.querySelector(tag), tag).not.toBeNull();
    }
    for (const tag of ["code", "pre", "del", "img"]) {
      expect(container.querySelector(tag), tag).toBeNull();
    }
    expect(container).toHaveTextContent("inline");
    expect(container).toHaveTextContent("fenced");
  });

  it("keeps column alignment and renders a header-only table", () => {
    const { container } = renderBody("| a | b |\n| :-: | - |\n| 1 | 2 |");
    const cell = container.querySelector("td")!;
    expect(
      cell.style.textAlign === "center" ||
        cell.getAttribute("align") === "center",
    ).toBe(true);
    expect(() => renderBody("| a | b |\n| - | - |")).not.toThrow();
  });

  it.each(["", "   ", "\n"])("renders nothing for %j", (md) => {
    const { container } = renderBody(md);
    expect(container.childNodes).toHaveLength(0);
  });

  it("matches renderToStaticMarkup (build) with a client render (browser)", () => {
    const element = <ActivityBody markdown={MIXED} tableLabel="Table" />;
    const { container } = render(element);
    // The DOM parser normalises serializer-only differences such as <hr/> vs <hr>.
    const built = document.createElement("div");
    built.innerHTML = renderToStaticMarkup(element);
    expect(built.innerHTML).toBe(container.innerHTML);
  });
});

describe("ActivityBody source guards", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        return name === "__tests__" ? [] : walk(full);
      }
      return /\.tsx?$/.test(name) ? [full] : [];
    });

  // Scoped to the Markdown path: other files legitimately inject trusted
  // JSON-LD, member bios and QR SVGs.
  it("has no raw-HTML injection prop in any Markdown-rendering file", () => {
    const needle = ["dangerously", "Set", "Inner", "HTML"].join("");
    const markdownFiles = walk(path.join(process.cwd(), "src")).filter((f) =>
      /react-markdown|@\/lib\/markdown|remark-gfm/.test(
        readFileSync(f, "utf8"),
      ),
    );
    expect(markdownFiles.length).toBeGreaterThanOrEqual(3);
    expect(
      markdownFiles.filter((f) => readFileSync(f, "utf8").includes(needle)),
    ).toEqual([]);
  });

  it("has no rehype-raw dependency", () => {
    const pkg = readFileSync(path.join(process.cwd(), "package.json"), "utf8");
    expect(pkg).not.toContain(["rehype", "raw"].join("-"));
  });
});

describe("ActivityBody CSS contract", () => {
  const css = readFileSync(
    path.join(process.cwd(), "src/components/ui/ActivityBody.module.css"),
    "utf8",
  );

  it.each([
    "overflow-wrap: break-word",
    "var(--leading-relaxed)",
    "margin-block-start: var(--space-8)",
    "padding-inline-start: var(--space-6)",
    "border-inline-start: 3px solid var(--color-black-20)",
    "overflow-x: auto",
    "outline: var(--focus-ring)",
    "border-collapse: collapse",
    "min-width: 100%",
    "var(--text-h3)",
    "var(--text-lg)",
  ])("contains %s", (needle) => {
    expect(css).toContain(needle);
  });

  it("never uses the link hover colour or a block-display table", () => {
    expect(css).not.toContain("--color-link-hover");
    expect(css).not.toMatch(/table[^{]*\{[^}]*display:\s*block/);
  });

  it("wraps output in the body class and keeps the table region class", () => {
    const { container } = renderBody(MIXED);
    expect(container.firstElementChild?.className).toMatch(/body/);
    expect(container.querySelector('[role="region"]')?.className).toMatch(
      /tableRegion/,
    );
  });
});
