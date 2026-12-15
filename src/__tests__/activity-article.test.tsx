import { describe, it, expect, afterEach } from "vitest";
import { createRef } from "react";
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
