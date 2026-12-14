import type { FastifyBaseLogger, FastifyInstance } from "fastify";
import { type OriginCheck } from "./allowedOriginCors.js";
import {
  assertColumns,
  buildHeaderMap,
  isBlankRow,
  isPlainObject,
  readCalendarDate,
  readOptionalString,
  readRequiredString,
} from "./sheetRows.js";

export const CAMPAIGN_STATUSES = ["active", "completed"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export type CampaignStat = {
  value: number;
  unit: string | null;
  label: string;
};

export type Campaign = {
  slug: string;
  name: string;
  status: CampaignStatus;
  beneficiary: string | null;
  asOf: string | null;
  stats: CampaignStat[];
};

export type ReadWorkSheet = (tab: string) => Promise<unknown[]>;

type Log = Pick<FastifyBaseLogger, "warn">;

const CAMPAIGN_REQUIRED = [
  "slug",
  "name",
  "status",
  "published",
  "opsec checked",
] as const;

export const parseCampaigns = (
  rows: unknown[],
  log: Log,
): Omit<Campaign, "stats">[] => {
  if (rows.length === 0) {
    return [];
  }
  const headerMap = buildHeaderMap(rows, "campaigns");
  assertColumns(headerMap, CAMPAIGN_REQUIRED, "campaigns");

  const campaigns: Omit<Campaign, "stats">[] = [];
  rows.forEach((row, index) => {
    const rowNum = index + 2;
    if (!isPlainObject(row)) {
      throw new Error("campaigns sheet invalid row");
    }
    if (isBlankRow(row)) {
      return;
    }
    const skip = (reason: string) =>
      log.warn(`campaigns row ${rowNum} skipped: ${reason}`);

    const slug = readRequiredString(row, headerMap.get("slug")!);
    const name = readRequiredString(row, headerMap.get("name")!);
    if (!slug.ok || !name.ok) {
      return skip("missing slug or name");
    }
    const status = String(row[headerMap.get("status")!]).trim().toLowerCase();
    if (!(CAMPAIGN_STATUSES as readonly string[]).includes(status)) {
      return skip("unknown status");
    }
    const beneficiary = readOptionalString(row, headerMap.get("beneficiary"));
    if (!beneficiary.ok) {
      return skip("invalid beneficiary type");
    }
    const asOf = readCalendarDate(
      headerMap.has("as of") ? row[headerMap.get("as of")!] : null,
    );
    if (!asOf.ok) {
      return skip("invalid as of date");
    }
    campaigns.push({
      slug: slug.value,
      name: name.value,
      status: status as CampaignStatus,
      beneficiary: beneficiary.value,
      asOf: asOf.value,
    });
  });
  return campaigns;
};

export const parseCampaignStats = (
  rows: unknown[],
  _publishedSlugs: ReadonlySet<string>,
  _log: Log,
): Map<string, CampaignStat[]> => {
  const stats = new Map<string, CampaignStat[]>();
  if (rows.length === 0) {
    return stats;
  }
  const headerMap = buildHeaderMap(rows, "campaign stats");
  assertColumns(headerMap, ["campaign", "value", "label"], "campaign stats");

  for (const row of rows) {
    if (!isPlainObject(row) || isBlankRow(row)) {
      continue;
    }
    const campaign = String(row[headerMap.get("campaign")!]).trim();
    const unit = readOptionalString(row, headerMap.get("unit"));
    const list = stats.get(campaign) ?? [];
    list.push({
      value: row[headerMap.get("value")!] as number,
      unit: unit.ok ? unit.value : null,
      label: String(row[headerMap.get("label")!]).trim(),
    });
    stats.set(campaign, list);
  }
  return stats;
};

export const registerCampaigns = (
  app: FastifyInstance,
  readWorkSheet: ReadWorkSheet,
  _isAllowedOrigin: OriginCheck,
): void => {
  app.get("/campaigns", async (request) => {
    const [campaignRows, statRows] = await Promise.all([
      readWorkSheet("Campaigns"),
      readWorkSheet("Campaign stats"),
    ]);
    const parsed = parseCampaigns(campaignRows, request.log);
    const stats = parseCampaignStats(
      statRows,
      new Set(parsed.map((c) => c.slug)),
      request.log,
    );
    return {
      campaigns: parsed.map((c) => ({ ...c, stats: stats.get(c.slug) ?? [] })),
    };
  });
};
