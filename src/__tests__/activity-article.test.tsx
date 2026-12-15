import { describe, it, expect, afterEach } from "vitest";
import { createRef } from "react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { render, cleanup, screen, within } from "@testing-library/react";
import {
  ActivityArticle,
  type ArticleLabels,
} from "@/components/ui/ActivityArticle";
import { DateTile } from "@/components/ui/DateTile";
import type { ActivityDetail } from "@/lib/work";
import { t } from "@/locales";

afterEach(cleanup);

const labels: ArticleLabels = {
  campaign: t("work.campaign"),
  tableLabel: t("work.tableLabel"),
  share: {
    label: t("work.share.label"),
    whatsapp: t("work.share.whatsapp"),
    linkedin: t("work.share.linkedin"),
    facebook: t("work.share.facebook"),
    bluesky: t("work.share.bluesky"),
    email: t("work.share.email"),
    copy: t("work.share.copy"),
    copied: t("work.share.copied"),
    copyFailed: t("work.share.copyFailed"),
  },
};

const makeDetail = (
  overrides: Partial<ActivityDetail> = {},
): ActivityDetail => ({
  slug: "stand-with-oleshky",
  title: "Stand with Oleshky",
  date: "2026-12-05",
  category: "Street action",
  impact: null,
  summary: null,
  campaign: null,
  body: "## Heading\n\nBody text.",
  ...overrides,
});

const SHARE_URL = "https://european-resolve.org/work/stand-with-oleshky";

const renderArticle = (
  overrides: Partial<ActivityDetail> = {},
  extra: {
    campaignName?: string;
    headingRef?: React.Ref<HTMLHeadingElement>;
  } = {},
) =>
  render(
    <ActivityArticle
      activity={makeDetail(overrides)}
      shareUrl={SHARE_URL}
      labels={labels}
      {...extra}
    />,
  );

describe("ActivityArticle tracer", () => {
  it("renders one focusable h1 with the title", () => {
    renderArticle();
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Stand with Oleshky");
    expect(h1s[0]).toHaveAttribute("tabindex", "-1");
  });

  it("puts the aria-hidden tile before the h1 and the date in one time element", () => {
    const { container } = renderArticle();
    const tile = container.querySelector('[aria-hidden="true"]');
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(tile).not.toBeNull();
    expect(
      tile!.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const times = container.querySelectorAll("time");
    expect(times).toHaveLength(1);
    expect(times[0]).toHaveAttribute("datetime", "2026-12-05");
    expect(times[0]).toHaveTextContent("5 December 2026");
  });

  it("renders the Markdown body one level down, with no second h1", () => {
    renderArticle();
    expect(
      screen.getByRole("heading", { level: 3, name: "Heading" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Body text.").tagName).toBe("P");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("ends with the Share group", () => {
    const { container } = renderArticle();
    const article = container.querySelector("article")!;
    const last = article.lastElementChild!;
    expect(last).toBe(screen.getByRole("group", { name: "Share" }));
  });

  it("renders no photo: the only images are the Share icons", () => {
    const { container } = renderArticle();
    const imgs = Array.from(container.querySelectorAll("img"));
    const share = screen.getByRole("group", { name: "Share" });
    for (const img of imgs) expect(share.contains(img)).toBe(true);
  });

  it("hands the h1 to headingRef", () => {
    const ref = createRef<HTMLHeadingElement>();
    renderArticle({}, { headingRef: ref });
    expect(ref.current).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("DateTile size l", () => {
  it("is aria-hidden, shows day, month and year, and has its own size class", () => {
    const { container } = render(<DateTile date="2026-12-05" size="l" />);
    const tile = container.firstElementChild as HTMLElement;
    expect(tile).toHaveAttribute("aria-hidden", "true");
    expect(tile).toHaveTextContent("5");
    expect(tile).toHaveTextContent("December 2026");
    expect(tile.className).toMatch(/(^|[\s_])l([\s_]|$)/);
  });

  it("keeps sizes s and m", () => {
    for (const size of ["s", "m"] as const) {
      const { container, unmount } = render(
        <DateTile date="2026-12-05" size={size} />,
      );
      const tile = container.firstElementChild as HTMLElement;
      expect(tile).toHaveAttribute("aria-hidden", "true");
      expect(tile.className).toMatch(new RegExp(`(^|[\\s_])${size}([\\s_]|$)`));
      expect(within(tile).getByText("5")).toBeInTheDocument();
      unmount();
    }
  });
});

describe("ActivityArticle header and partial states", () => {
  it("renders the impact lead between the h1 and the time, only when filled", () => {
    const { container } = renderArticle({ impact: "Cut the supply line." });
    const lead = screen.getByText("Cut the supply line.");
    expect(lead.tagName).toBe("P");
    const h1 = screen.getByRole("heading", { level: 1 });
    const time = container.querySelector("time")!;
    expect(
      h1.compareDocumentPosition(lead) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      lead.compareDocumentPosition(time) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    cleanup();
    for (const impact of [null, "", "   "]) {
      const { container: c } = renderArticle({ impact, body: null });
      expect(c.querySelector("header p")).toBeNull();
      cleanup();
    }
  });

  it("prints the campaign name as plain text and never the slug", () => {
    const { container } = renderArticle(
      { campaign: "r4u" },
      { campaignName: "Run for Ukraine 2026" },
    );
    const line = screen.getByText("Campaign: Run for Ukraine 2026");
    expect(line.closest("a")).toBeNull();
    expect(line.compareDocumentPosition(container.querySelector("time")!)).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );
    cleanup();
    const { container: c2 } = renderArticle({ campaign: "r4u" });
    expect(c2.textContent).not.toContain("r4u");
    expect(c2.textContent).not.toContain("Campaign:");
  });

  it("falls back to plain-text summary paragraphs split on blank lines", () => {
    const { container } = renderArticle({
      body: null,
      summary: "First.\n\nSecond.\r\n\r\nThird.\n \nFourth.",
    });
    const ps = Array.from(container.querySelectorAll("article > div p"));
    expect(ps.map((p) => p.textContent)).toEqual([
      "First.",
      "Second.",
      "Third.",
      "Fourth.",
    ]);
  });

  it("shows summary Markdown syntax literally", () => {
    const { container } = renderArticle({
      body: null,
      summary: "**not bold**\n\n# not a heading",
    });
    expect(screen.getByText("**not bold**")).toBeInTheDocument();
    expect(screen.getByText("# not a heading")).toBeInTheDocument();
    expect(container.querySelector("strong")).toBeNull();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("prefers a real body over the summary", () => {
    const { container } = renderArticle({
      body: "Real body",
      summary: "Summary text",
    });
    expect(screen.getByText("Real body")).toBeInTheDocument();
    expect(container.textContent).not.toContain("Summary text");
  });

  it("treats a whitespace-only body as missing", () => {
    renderArticle({ body: "   ", summary: "S" });
    expect(screen.getByText("S")).toBeInTheDocument();
  });

  it("renders no body wrapper with neither body nor summary", () => {
    const { container } = renderArticle({ body: null, summary: null });
    const article = container.querySelector("article")!;
    expect(article.children).toHaveLength(2);
    expect(article.children[0].tagName).toBe("HEADER");
    expect(article.children[1]).toBe(
      screen.getByRole("group", { name: "Share" }),
    );
    expect(article.querySelector("p")).toBeNull();
  });

  it("renders Cyrillic, emoji and HTML-looking text verbatim", () => {
    const { container } = renderArticle(
      {
        title: "Акція 🙂 Київ",
        impact: "Вплив 🇺🇦",
        body: null,
        summary: "Підсумок 🙂",
      },
      { campaignName: "Забіг 🙂" },
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Акція 🙂 Київ",
    );
    expect(screen.getByText("Вплив 🇺🇦")).toBeInTheDocument();
    expect(screen.getByText("Підсумок 🙂")).toBeInTheDocument();
    expect(screen.getByText("Campaign: Забіг 🙂")).toBeInTheDocument();
    cleanup();
    const { container: c2 } = renderArticle({ title: "<b>x</b>" });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "<b>x</b>",
    );
    expect(c2.querySelector("b")).toBeNull();
    expect(container).toBeTruthy();
  });

  it("never renders a non-public field", () => {
    const extra = {
      place: "PLACE-X",
      partners: "PARTNER-X",
      sourceUrl: "SOURCE-X",
      tags: "TAG-X",
      ourRole: "ROLE-X",
    };
    const { container } = renderArticle(
      extra as unknown as Partial<ActivityDetail>,
    );
    for (const v of Object.values(extra)) {
      expect(container.textContent).not.toContain(v);
      expect(container.innerHTML).not.toContain(v);
    }
  });
});

describe("ActivityArticle CSS contract", () => {
  const css = readFileSync(
    path.join(process.cwd(), "src/components/ui/ActivityArticle.module.css"),
    "utf8",
  );

  it("pins the UI-SPEC tokens and clamp", () => {
    for (const needle of [
      "var(--text-h2)",
      "var(--text-display-m)",
      "min-width: 40rem",
      "var(--leading-tight)",
      "text-wrap: balance",
      "-webkit-line-clamp: 3",
      "line-clamp: 3",
      "var(--max-width-narrow)",
      "var(--space-8)",
      "var(--space-12)",
      "var(--leading-relaxed)",
      "var(--color-black-80)",
    ]) {
      expect(css, `ActivityArticle.module.css lacks ${needle}`).toContain(
        needle,
      );
    }
  });

  it("uses tokens only: no px font size beyond the Meta line, no semibold, no raw colour", () => {
    const pxFonts = css.match(/font-size:\s*[\d.]+px/g) ?? [];
    expect(pxFonts.length).toBeLessThanOrEqual(1);
    expect(css).not.toContain("--font-semibold");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla|oklch)\(/);
  });
});
