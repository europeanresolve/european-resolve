// Drive-shaped rows (every header key on every row, empty cells null) for the
// Campaigns and Campaign stats tabs of work.xlsx. Used by tests only.

export type SheetRow = Record<string, unknown>;

export const CAMPAIGN_ROWS: SheetRow[] = [
  {
    Slug: "run-for-ukraine-2026",
    Name: "Run for Ukraine 2026",
    Status: "completed",
    Beneficiary: "Hurkit",
    "As of": "2026-09-12",
    Published: true,
    "OPSEC checked": "SO",
    "Internal notes": "SECRET-INTERNAL-NOTE",
  },
  {
    Slug: "winter-appeal-draft",
    Name: "Winter appeal",
    Status: "active",
    Beneficiary: null,
    "As of": null,
    Published: false,
    "OPSEC checked": null,
    "Internal notes": "draft, do not publish",
  },
  {
    Slug: "pending-campaign",
    Name: "Pending campaign",
    Status: "active",
    Beneficiary: "Someone",
    "As of": "2026-10-01",
    Published: true,
    "OPSEC checked": null,
    "Internal notes": "waiting for initials",
  },
];

export const STAT_ROWS: SheetRow[] = [
  {
    Campaign: "run-for-ukraine-2026",
    Value: 12,
    Unit: "stations",
    Label: "charging stations funded",
    Order: 1,
  },
  {
    Campaign: "run-for-ukraine-2026",
    Value: 15000.5,
    Unit: "₴",
    Label: "зарядних станцій",
    Order: 2,
  },
  {
    Campaign: "run-for-ukraine-2026",
    Value: 340,
    Unit: null,
    Label: "runners",
    Order: null,
  },
  {
    Campaign: "winter-appeal-draft",
    Value: 1,
    Unit: null,
    Label: "draft stat",
    Order: 1,
  },
  {
    Campaign: "pending-campaign",
    Value: 2,
    Unit: null,
    Label: "pending stat",
    Order: 1,
  },
];

// Drive-shaped Activities rows: every header key on every row, empty cells null.
// ACTIVITY_SECRET_MARKERS are planted in the checker's initials and in every
// internal column, so a leak into any response is a plain string match.
const activity = (over: SheetRow): SheetRow => ({
  Slug: null,
  Date: null,
  Title: null,
  Category: null,
  Impact: null,
  Summary: null,
  Campaign: null,
  Published: true,
  "OPSEC checked": "SO",
  Place: "SECRET-PLACE",
  Partners: "SECRET-PARTNERS",
  Tags: "SECRET-TAGS",
  "Source link": "SECRET-SOURCE-LINK",
  "Media links": "SECRET-MEDIA-LINKS",
  "Our role": "SECRET-OUR-ROLE",
  "Internal notes": "SECRET-INTERNAL-NOTE",
  "Unlisted column": "SECRET-UNLISTED-COLUMN",
  ...over,
});

export const ACTIVITY_ROWS: SheetRow[] = [
  activity({
    Slug: "brussels-roundtable",
    Date: "2026-11-20",
    Title: "Roundtable on energy resilience",
    Category: "Event",
    Impact: "40 policy makers briefed",
    Summary: "A closed briefing for 40 policy makers on keeping Ukrainian cities powered.",
    Campaign: "run-for-ukraine-2026",
    "OPSEC checked": "SECRET-OPSEC-INITIALS",
  }),
  activity({
    Slug: "kharkiv-stations-handover",
    Date: "2026-09-12",
    Title: "Передача зарядних станцій",
    Category: "Fundraising",
  }),
  activity({
    Slug: "pending-opsec",
    Date: "2026-10-01",
    Title: "Waiting for initials",
    Category: "Opinion",
    "OPSEC checked": null,
  }),
  activity({
    Slug: "draft-activity",
    Date: "2026-10-02",
    Title: "Draft",
    Category: "Event",
    Published: false,
  }),
  activity({
    Slug: "winter-appeal-talk",
    Date: "2026-10-03",
    Title: "Winter appeal talk",
    Category: "Event",
    Campaign: "winter-appeal-draft",
  }),
];

export const ACTIVITY_SECRET_MARKERS = [
  "SECRET-OPSEC-INITIALS",
  "SECRET-PLACE",
  "SECRET-PARTNERS",
  "SECRET-TAGS",
  "SECRET-SOURCE-LINK",
  "SECRET-MEDIA-LINKS",
  "SECRET-OUR-ROLE",
  "SECRET-INTERNAL-NOTE",
  "SECRET-UNLISTED-COLUMN",
];
