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
