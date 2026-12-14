import { describe, it, expect } from "vitest";
import { en } from "@/locales/en";
import { tWithLocale } from "@/locales";

const OTHER_LOCALES = ["fr", "nl", "de", "uk"] as const;
const EM_DASH = "—";

// Expected copy lives here so any later copy edit needs a deliberate test change.
const EXPECTED: Record<string, string> = {
  "work.heading": "Our work",
  "work.intro":
    "From closed-door advocacy to public campaigns, check out our latest activities:",
  "work.allActivities": "All activities",
  "work.previous": "Previous activity",
  "work.next": "Next activity",
  "work.progress": "{current} / {total}",
  "work.campaign": "Campaign: {name}",
  "work.meta.title": "Our work | European Resolve",
  "work.listIntro":
    "Roundtables, street actions, op-eds and campaigns for a safe, democratic Europe. Every activity, newest first, with what it achieved.",
  "work.breadcrumbHome": "Home",
  "work.share.label": "Share",
  "work.share.whatsapp": "Share on WhatsApp (opens in a new tab)",
  "work.share.linkedin": "Share on LinkedIn (opens in a new tab)",
  "work.share.facebook": "Share on Facebook (opens in a new tab)",
  "work.share.bluesky": "Share on Bluesky (opens in a new tab)",
  "work.share.email": "Share by email",
  "work.share.copy": "Copy link",
  "work.share.copied": "Link copied",
  "work.share.copyFailed": "Couldn't copy the link",
  "work.tableLabel": "Table",
  "work.loading": "Loading activity",
  "work.notFound.title": "We couldn't find this activity.",
  "work.notFound.body":
    "It may have been removed, or the link may be incomplete.",
  "work.notFound.metaTitle": "Activity not found | European Resolve",
  "work.seeAll": "See all our work",
  "work.unavailable.title": "This activity couldn't be loaded right now.",
  "work.unavailable.body": "Check your connection, then reload the activity.",
  "work.reload": "Reload activity",
};

function workEntries(): [string, string][] {
  return Object.entries(en).filter(
    (entry): entry is [string, string] =>
      entry[0].startsWith("work.") && typeof entry[1] === "string",
  );
}

describe("work copy (D-11)", () => {
  it("has exactly the expected work.* keys", () => {
    const keys = workEntries()
      .map(([key]) => key)
      .sort();
    expect(keys).toEqual(Object.keys(EXPECTED).sort());
  });

  it("matches the UI-SPEC strings verbatim", () => {
    for (const [key, value] of workEntries()) {
      expect(value).toBe(EXPECTED[key]);
    }
  });

  it("has no em dash in any work.* value", () => {
    for (const [, value] of workEntries()) {
      expect(value.includes(EM_DASH)).toBe(false);
    }
  });

  it("falls back to English in every other locale", () => {
    for (const code of OTHER_LOCALES) {
      for (const [key, value] of workEntries()) {
        expect(tWithLocale(code, key)).toBe(value);
      }
    }
  });

  it("keeps the placeholders", () => {
    const get = (k: string) => String(en[k as keyof typeof en]);
    expect(get("work.progress")).toContain("{current}");
    expect(get("work.progress")).toContain("{total}");
    expect(get("work.campaign")).toContain("{name}");
  });
});
