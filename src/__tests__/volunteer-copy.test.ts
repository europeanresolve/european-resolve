import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

import sitemap from "@/app/sitemap";
import { en } from "@/locales/en";
import { tWithLocale } from "@/locales";

const BASE = "https://european-resolve.org";
const OTHER_LOCALES = ["fr", "nl", "de", "uk"] as const;
const EM_DASH = "\u2014";

function volunteerEntries(): [string, string][] {
  return Object.entries(en).filter(
    (entry): entry is [string, string] =>
      entry[0].startsWith("volunteer.") && typeof entry[1] === "string",
  );
}

describe("volunteer page copy and discovery (FORM-04)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists /volunteer once", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          activities: [
            {
              slug: "a",
              title: "A",
              date: "2020-01-01",
              category: "Event",
              impact: null,
              summary: null,
              campaign: null,
            },
          ],
        }),
      })),
    );
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.filter((u) => u === `${BASE}/volunteer`)).toHaveLength(1);
  });

  it("has 60 English volunteer keys without an em dash", () => {
    const entries = volunteerEntries();
    expect(entries).toHaveLength(60);
    for (const [, value] of entries) {
      expect(value.includes(EM_DASH)).toBe(false);
    }
  });

  it("falls back to English in every other locale", () => {
    const keys = volunteerEntries().map(([key]) => key);
    for (const code of OTHER_LOCALES) {
      for (const key of keys) {
        expect(tWithLocale(code, key)).toBe(en[key as keyof typeof en]);
      }
    }
  });
});
