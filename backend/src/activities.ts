import type { FastifyBaseLogger, FastifyInstance } from "fastify";
import type { OriginCheck } from "./allowedOriginCors.js";
import { parseCampaigns, type ReadWorkSheet } from "./campaigns.js";
import {
  assertColumns,
  buildHeaderMap,
  isBlankRow,
  isPlainObject,
  readCalendarDate,
  readOptionalString,
  readRequiredString,
} from "./sheetRows.js";

// D-22: the canonical spellings the API returns, approved in 18-02.
export const ACTIVITY_CATEGORIES = [
  "Street action",
  "Fundraising",
  "Opinion",
  "Event",
] as const;
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

// D-24: exactly these seven fields reach the public API.
export type Activity = {
  slug: string;
  title: string;
  date: string;
  category: ActivityCategory;
  impact: string | null;
  summary: string | null;
  campaign: string | null;
};

type Log = Pick<FastifyBaseLogger, "warn">;

const CATEGORY_BY_KEY = new Map<string, ActivityCategory>(
  ACTIVITY_CATEGORIES.map((c) => [c.toLowerCase(), c]),
);

const normalizeCategory = (raw: unknown): ActivityCategory | null =>
  typeof raw === "string"
    ? (CATEGORY_BY_KEY.get(raw.trim().replace(/\s+/g, " ").toLowerCase()) ?? null)
    : null;

const ACTIVITY_REQUIRED = [
  "slug",
  "date",
  "title",
  "category",
  "published",
  "opsec checked",
] as const;

export const parseActivities = (
  rows: unknown[],
  publishedCampaigns: ReadonlySet<string>,
  log: Log,
): Activity[] => {
  if (rows.length === 0) {
    return [];
  }
  const headerMap = buildHeaderMap(rows, "activities");
  assertColumns(headerMap, ACTIVITY_REQUIRED, "activities");

  const activities: Activity[] = [];
  rows.forEach((row, index) => {
    const rowNum = index + 2;
    if (!isPlainObject(row)) {
      throw new Error("activities sheet invalid row");
    }
    if (isBlankRow(row)) {
      return;
    }
    const skip = (reason: string) =>
      log.warn(`activities row ${rowNum} skipped: ${reason}`);

    const slug = readRequiredString(row, headerMap.get("slug")!);
    const title = readRequiredString(row, headerMap.get("title")!);
    const date = readCalendarDate(row[headerMap.get("date")!]);
    const category = normalizeCategory(row[headerMap.get("category")!]);
    const impact = readOptionalString(row, headerMap.get("impact"));
    const summary = readOptionalString(row, headerMap.get("summary"));
    const campaign = readOptionalString(row, headerMap.get("campaign"));
    if (
      !slug.ok ||
      !title.ok ||
      !date.ok ||
      date.value === null ||
      category === null ||
      !impact.ok ||
      !summary.ok ||
      !campaign.ok ||
      (campaign.value !== null && !publishedCampaigns.has(campaign.value))
    ) {
      return skip("invalid row");
    }

    activities.push({
      slug: slug.value,
      title: title.value,
      date: date.value,
      category,
      impact: impact.value,
      summary: summary.value,
      campaign: campaign.value,
    });
  });
  return activities;
};

export const registerActivities = (
  app: FastifyInstance,
  deps: { readWorkSheet: ReadWorkSheet },
  _isAllowedOrigin: OriginCheck,
): void => {
  app.get("/activities", async (request, reply) => {
    const [activityRows, campaignRows] = await Promise.all([
      deps.readWorkSheet("Activities"),
      deps.readWorkSheet("Campaigns"),
    ]);
    const published = new Set(
      parseCampaigns(campaignRows, request.log).map((c) => c.slug),
    );
    return reply.send({
      activities: parseActivities(activityRows, published, request.log),
    });
  });
};
