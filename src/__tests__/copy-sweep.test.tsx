vi.mock("server-only", () => ({}));

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import type { Metadata } from "next";
import Home, { metadata as homeMeta } from "@/app/page";
import AboutPage, { metadata as aboutMeta } from "@/app/about/page";
import PrivacyPage, { metadata as privacyMeta } from "@/app/privacy/page";
import TeamMemberPage, { generateMetadata } from "@/app/about/team/[slug]/page";
import { Nav } from "@/components/layout/Nav";
import { members } from "@/data/members";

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

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          activities: [
            {
              slug: "carols",
              title: "Carols at Schuman",
              date: "2025-03-01",
              category: "Street action",
              impact: null,
              summary: null,
              campaign: null,
            },
          ],
        }),
      }),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Draft or interim copy a visitor could read. Word-bounded so "drafted" passes.
const MARKER =
  /lorem ipsum|\bTODO\b|\bFIXME\b|\bTBD\b|\bTBC\b|placeholder|coming soon|\binterim\b|\bdraft\b|to be supplied|\[insert[^\]]*\]/i;
// Unfinished-work markers in source; narrower because source may legitimately
// say "placeholder" (an input attribute) or "draft".
const SOURCE_MARKER = /\b(TODO|FIXME|TBD|TBC)\b|lorem ipsum/i;

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

const metaText = (m: Metadata) =>
  JSON.stringify({ title: m.title, description: m.description });

describe("marker pattern self-test", () => {
  it.each([
    "Lorem ipsum dolor",
    "TODO",
    "fixme later",
    "TBD",
    "tbc",
    "placeholder text",
    "Coming soon",
    "interim copy",
    "Draft",
    "to be supplied",
    "[insert text]",
  ])("matches %s", (text) => {
    expect(text).toMatch(MARKER);
  });

  it.each([
    "Frozen Assets Action",
    "We are independent, non-partisan and pro-European.",
    "Last updated: July 2026",
    "We drafted a letter",
  ])("does not match %s", (text) => {
    expect(text).not.toMatch(MARKER);
  });
});

describe("rendered org pages contain no draft copy", () => {
  const renderers: [string, () => Promise<React.ReactElement>][] = [
    ["Home", async () => await Home()],
    ["AboutPage", async () => <AboutPage />],
    ["PrivacyPage", async () => <PrivacyPage />],
    ["Nav", async () => <Nav />],
    ...members.map(
      (m) =>
        [
          `member ${m.slug}`,
          async () => await TeamMemberPage(params(m.slug)),
        ] as [string, () => Promise<React.ReactElement>],
    ),
  ];

  it.each(renderers)("%s", async (label, build) => {
    const { container } = render(await build());
    // textContent glues adjacent blocks ("TODOOur"), defeating \b; split on tags.
    const text = container.innerHTML.replace(/<[^>]*>/g, " ");
    expect(text, label).not.toMatch(MARKER);
  });
});

describe("exported metadata contains no draft copy", () => {
  it.each([
    ["home", homeMeta],
    ["about", aboutMeta],
    ["privacy", privacyMeta],
  ] as const)("%s", (label, meta) => {
    expect(metaText(meta), label).not.toMatch(MARKER);
  });

  it.each(members.map((m) => m.slug))("member %s", async (slug) => {
    expect(metaText(await generateMetadata(params(slug))), slug).not.toMatch(
      MARKER,
    );
  });
});

describe("org page sources contain no unfinished-work markers", () => {
  it.each([
    "src/app/page.tsx",
    "src/app/about/page.tsx",
    "src/app/privacy/page.tsx",
    "src/app/about/team/[slug]/page.tsx",
    "src/data/members.ts",
    "src/components/layout/Nav.tsx",
    "src/components/layout/Footer.tsx",
    "src/components/ui/MemberCard.tsx",
    "src/components/ui/BusinessCard.tsx",
  ])("%s", (file) => {
    const source = readFileSync(path.join(process.cwd(), file), "utf8");
    expect(source, file).not.toMatch(SOURCE_MARKER);
  });
});
