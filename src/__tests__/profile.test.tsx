import {
  describe,
  it,
  expect,
  vi,
  afterEach,
  beforeAll,
  afterAll,
} from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import TeamMemberPage, {
  generateMetadata,
  generateStaticParams,
} from "@/app/about/team/[slug]/page";
import { members } from "@/data/members";
import sitemap from "@/app/sitemap";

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

afterEach(() => {
  cleanup();
});

const EM_DASH = "—";
const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

describe("profile page", () => {
  it.each(members.map((m) => [m.slug, m] as const))(
    "%s renders breadcrumbs, heading and QR",
    async (slug, member) => {
      const { container } = render(await TeamMemberPage(params(slug)));

      const nav = within(
        screen.getByRole("navigation", { name: "Breadcrumb" }),
      );
      expect(nav.getAllByRole("listitem")).toHaveLength(3);
      expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute(
        "href",
        "/",
      );
      expect(nav.getByRole("link", { name: "About us" })).toHaveAttribute(
        "href",
        "/about",
      );
      const current = container.querySelector('[aria-current="page"]');
      expect(current?.textContent).toBe(member.name);

      expect(
        screen.getByRole("heading", { level: 1, name: member.name }),
      ).toBeInTheDocument();
      expect(container.querySelector("svg")).not.toBeNull();
      expect(container.textContent).not.toContain(EM_DASH);
    },
  );

  it.each(members.map((m) => [m.slug, m] as const))(
    "%s metadata has title, description and absolute canonical",
    async (slug, member) => {
      const meta = await generateMetadata(params(slug));
      expect(meta.title).toBe(`${member.name} | European Resolve`);
      expect(meta.description).toBe(
        `${member.name}, ${member.title} at European Resolve`,
      );
      expect(meta.alternates?.canonical).toBe(
        `https://european-resolve.org/about/team/${slug}`,
      );
      expect(String(meta.title)).not.toContain(EM_DASH);
      expect(String(meta.description)).not.toContain(EM_DASH);
    },
  );

  it("generateStaticParams returns every member slug", () => {
    expect(generateStaticParams()).toEqual(
      members.map((m) => ({ slug: m.slug })),
    );
  });

  it("unknown slug yields empty metadata and notFound", async () => {
    expect(await generateMetadata(params("no-such-member"))).toEqual({});
    await expect(TeamMemberPage(params("no-such-member"))).rejects.toThrow();
  });
});

const row = (slug: string, date: string) => ({
  slug,
  title: slug,
  date,
  category: "Event",
  impact: null,
  summary: null,
  campaign: null,
});

function stubFetch(activities: unknown[], ok = true, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok, status, json: async () => ({ activities }) })),
  );
}

describe("sitemap", () => {
  let urls: string[] = [];
  const BASE = "https://european-resolve.org";

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
    stubFetch([
      row("b", "2026-09-28"),
      row("c", "2999-01-01"),
      row("a", "2026-12-05"),
      row("d", "2026-12-05"),
    ]);
    urls = (await sitemap()).map((e) => e.url);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("lists /about exactly once", () => {
    expect(urls.filter((u) => u === `${BASE}/about`)).toHaveLength(1);
  });

  it("lists no member page", () => {
    expect(urls.filter((u) => u.includes("/team"))).toEqual([]);
  });

  it("lists /work exactly once", () => {
    expect(urls.filter((u) => u === `${BASE}/work`)).toHaveLength(1);
  });

  it("lists each visible activity once in feed order, after the static entries", () => {
    expect(urls.slice(8)).toEqual([
      `${BASE}/work/a`,
      `${BASE}/work/d`,
      `${BASE}/work/b`,
    ]);
    expect(urls).not.toContain(`${BASE}/work/c`);
    expect(urls).not.toContain(`${BASE}/work/404`);
  });

  it("has 8 static plus 3 activity URLs, all unique", () => {
    expect(urls).toHaveLength(11);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("rejects when the backend fails or is empty", async () => {
    stubFetch([], false, 503);
    await expect(sitemap()).rejects.toThrow(/Refusing/);
    stubFetch([]);
    await expect(sitemap()).rejects.toThrow(/empty feed/);
  });
});
