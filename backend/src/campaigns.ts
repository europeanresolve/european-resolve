import type { FastifyBaseLogger, FastifyInstance } from "fastify";
import { applyAllowedOriginCors, type OriginCheck } from "./allowedOriginCors.js";
import {
  assertColumns,
  buildHeaderMap,
  isBlankRow,
  isPlainObject,
  isPublished,
  isValidSlug,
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
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    const rowNum = index + 2;
    if (!isPlainObject(row)) {
      throw new Error("campaigns sheet invalid row");
    }
    if (isBlankRow(row)) {
      return;
    }
    // D-04: a draft is not an error, so it is skipped before any validation.
    if (!isPublished(row[headerMap.get("published")!])) {
      return;
    }
    // Warnings carry the row number and reason only, never cell text.
    const skip = (reason: string) =>
      log.warn(`campaigns row ${rowNum} skipped: ${reason}`);

    // SRC-06 as amended: a published campaign needs the checker's initials.
    const opsec = row[headerMap.get("opsec checked")!];
    if (typeof opsec !== "string" || opsec.trim() === "") {
      return skip("not OPSEC-checked");
    }

    const slug = readRequiredString(row, headerMap.get("slug")!);
    if (!slug.ok) {
      return skip(slug.reason === "missing" ? "missing slug" : "invalid slug");
    }
    if (slug.value === "404") {
      return skip("reserved slug");
    }
    if (!isValidSlug(slug.value)) {
      return skip("invalid slug");
    }
    const name = readRequiredString(row, headerMap.get("name")!);
    if (!name.ok) {
      return skip(name.reason === "missing" ? "missing name" : "invalid name type");
    }
    const rawStatus = row[headerMap.get("status")!];
    const status =
      typeof rawStatus === "string" ? rawStatus.trim().toLowerCase() : "";
    if (!(CAMPAIGN_STATUSES as readonly string[]).includes(status)) {
      return skip("unknown status");
    }
    const beneficiary = readOptionalString(row, headerMap.get("beneficiary"));
    if (!beneficiary.ok) {
      return skip("invalid beneficiary type");
    }
    const asOfKey = headerMap.get("as of");
    const asOf = readCalendarDate(asOfKey === undefined ? null : row[asOfKey]);
    if (!asOf.ok) {
      return skip("invalid as of date");
    }
    if (seen.has(slug.value)) {
      return skip("duplicate slug");
    }
    seen.add(slug.value);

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
  publishedSlugs: ReadonlySet<string>,
  log: Log,
): Map<string, CampaignStat[]> => {
  const result = new Map<string, CampaignStat[]>();
  if (rows.length === 0) {
    return result;
  }
  const headerMap = buildHeaderMap(rows, "campaign stats");
  assertColumns(headerMap, ["campaign", "value", "label"], "campaign stats");

  const ordered = new Map<string, { stat: CampaignStat; order: number | null }[]>();
  rows.forEach((row, index) => {
    const rowNum = index + 2;
    if (!isPlainObject(row)) {
      throw new Error("campaign stats sheet invalid row");
    }
    if (isBlankRow(row)) {
      return;
    }
    const skip = (reason: string) =>
      log.warn(`campaign stats row ${rowNum} skipped: ${reason}`);

    // One reason for unknown, draft and OPSEC-pending: the log never reveals held-back campaigns.
    const campaign = readRequiredString(row, headerMap.get("campaign")!);
    if (!campaign.ok || !publishedSlugs.has(campaign.value)) {
      return skip("unknown or unpublished campaign");
    }
    const value = row[headerMap.get("value")!];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return skip("value is not a number");
    }
    const label = readRequiredString(row, headerMap.get("label")!);
    if (!label.ok) {
      return skip("missing label");
    }
    const unit = readOptionalString(row, headerMap.get("unit"));
    if (!unit.ok) {
      return skip("invalid unit type");
    }
    const orderKey = headerMap.get("order");
    const rawOrder = orderKey === undefined ? null : row[orderKey];
    let order: number | null = null;
    if (typeof rawOrder === "number" && Number.isFinite(rawOrder)) {
      order = rawOrder;
    } else if (
      rawOrder !== null &&
      !(typeof rawOrder === "string" && rawOrder.trim() === "")
    ) {
      return skip("invalid order");
    }

    const list = ordered.get(campaign.value) ?? [];
    list.push({ stat: { value, unit: unit.value, label: label.value }, order });
    ordered.set(campaign.value, list);
  });

  for (const [slug, list] of ordered) {
    // Array.prototype.sort is stable, so ties keep sheet order.
    list.sort(
      (a, b) =>
        (a.order ?? Number.POSITIVE_INFINITY) -
          (b.order ?? Number.POSITIVE_INFINITY) || 0,
    );
    result.set(
      slug,
      list.map((e) => e.stat),
    );
  }
  return result;
};

export const registerCampaigns = (
  app: FastifyInstance,
  readWorkSheet: ReadWorkSheet,
  isAllowedOrigin: OriginCheck,
): void => {
  app.get(
    "/campaigns",
    {
      // GET never 403s on origin (P15 D-17): a disallowed origin just gets no ACAO.
      onRequest: async (request, reply) => {
        applyAllowedOriginCors(request, reply, isAllowedOrigin, "reflect-if-allowed");
      },
    },
    async (request, reply) => {
      try {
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
        const campaigns = parsed.map((c) => ({ ...c, stats: stats.get(c.slug) ?? [] }));
        return reply
          .header("cache-control", "public, max-age=60")
          .send({ campaigns });
      } catch (err) {
        // P14 D-11: the body carries no storage detail; the error goes to the log only.
        request.log.error({ err }, "campaigns read failed");
        return reply
          .header("cache-control", "no-store")
          .code(503)
          .send({ error: "campaigns_unavailable" });
      }
    },
  );
};
