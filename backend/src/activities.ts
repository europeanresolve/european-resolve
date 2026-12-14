import type { FastifyBaseLogger, FastifyInstance } from "fastify";
import { applyAllowedOriginCors, type OriginCheck } from "./allowedOriginCors.js";
import { parseCampaigns, type ReadWorkSheet } from "./campaigns.js";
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

export type ActivityDetail = Activity & { body: string | null };
export type ReadActivityBody = (slug: string) => Promise<string | null>;

// The drive API emits images only as ![alt](/v1/...) and escapes literal "[" and "(" in
// text, so an unescaped "![" with a /v1/ src is an image; the guard keeps "!" before an
// ordinary link from swallowing text up to a later image. Alt text is kept, whitespace collapsed (D-09).
export const stripImages = (md: string): string =>
  md.replace(
    /!\[((?:(?!\]\()[\s\S])*)\]\(\/v1\/[^\s)]*\)/g,
    (_, alt: string) => alt.replace(/\s+/g, " ").trim(),
  );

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
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    const rowNum = index + 2;
    if (!isPlainObject(row)) {
      throw new Error("activities sheet invalid row");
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
      log.warn(`activities row ${rowNum} skipped: ${reason}`);

    // SRC-06, D-25: every activity, of any category, needs the checker's initials.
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
    const title = readRequiredString(row, headerMap.get("title")!);
    if (!title.ok) {
      return skip(title.reason === "missing" ? "missing title" : "invalid title type");
    }
    const date = readCalendarDate(row[headerMap.get("date")!]);
    if (!date.ok) {
      return skip("invalid date");
    }
    if (date.value === null) {
      return skip("missing date");
    }
    const category = normalizeCategory(row[headerMap.get("category")!]);
    if (category === null) {
      return skip("unknown category");
    }
    const impact = readOptionalString(row, headerMap.get("impact"));
    if (!impact.ok) {
      return skip("invalid impact type");
    }
    const summary = readOptionalString(row, headerMap.get("summary"));
    if (!summary.ok) {
      return skip("invalid summary type");
    }
    const campaign = readOptionalString(row, headerMap.get("campaign"));
    if (!campaign.ok) {
      return skip("invalid campaign type");
    }
    // D-05: drafts, OPSEC-pending and unknown campaigns share one reason.
    if (campaign.value !== null && !publishedCampaigns.has(campaign.value)) {
      return skip("unknown or unpublished campaign");
    }
    if (seen.has(slug.value)) {
      return skip("duplicate slug");
    }
    seen.add(slug.value);

    // D-24: built field by field, never by copying or iterating the sheet row.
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
  deps: { readWorkSheet: ReadWorkSheet; readActivityBody: ReadActivityBody },
  isAllowedOrigin: OriginCheck,
): void => {
  app.get(
    "/activities",
    {
      // GET never 403s on origin (P15 D-17): a disallowed origin just gets no ACAO.
      onRequest: async (request, reply) => {
        applyAllowedOriginCors(request, reply, isAllowedOrigin, "reflect-if-allowed");
      },
    },
    async (request, reply) => {
      try {
        const [activityRows, campaignRows] = await Promise.all([
          deps.readWorkSheet("Activities"),
          deps.readWorkSheet("Campaigns"),
        ]);
        // A Campaigns failure is a 503 too: without the published set an
        // unpublished campaign slug could leak.
        const published = new Set(
          parseCampaigns(campaignRows, request.log).map((c) => c.slug),
        );
        // Array.prototype.sort is stable, so equal dates keep sheet order.
        const activities = parseActivities(activityRows, published, request.log).sort(
          (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
        );
        return reply
          .header("cache-control", "public, max-age=60")
          .send({ activities });
      } catch (err) {
        // P14 D-11: the body carries no storage detail; the error goes to the log only.
        request.log.error({ err }, "activities read failed");
        return reply
          .header("cache-control", "no-store")
          .code(503)
          .send({ error: "activities_unavailable" });
      }
    },
  );

  // No params schema: a slug that does not match must be a plain 404, never a 400.
  app.get<{ Params: { slug: string } }>(
    "/activities/:slug",
    {
      onRequest: async (request, reply) => {
        applyAllowedOriginCors(request, reply, isAllowedOrigin, "reflect-if-allowed");
      },
    },
    async (request, reply) => {
      try {
        const [activityRows, campaignRows] = await Promise.all([
          deps.readWorkSheet("Activities"),
          deps.readWorkSheet("Campaigns"),
        ]);
        const published = new Set(
          parseCampaigns(campaignRows, request.log).map((c) => c.slug),
        );
        const activity = parseActivities(activityRows, published, request.log).find(
          (a) => a.slug === request.params.slug,
        );
        // A draft, a held-back activity and an unknown slug are indistinguishable, and the
        // parameter is only compared with parsed slugs, never put into a path (D-06, D-25).
        if (!activity) {
          return reply
            .header("cache-control", "no-store")
            .code(404)
            .send({ error: "not_found" });
        }
        const markdown = await deps.readActivityBody(activity.slug);
        if (markdown === null) {
          request.log.info({ slug: activity.slug }, "activity has no body document");
        }
        const body = stripImages(markdown ?? "");
        return reply
          .header("cache-control", "public, max-age=60")
          .send({ activity: { ...activity, body: body.trim() === "" ? null : body } });
      } catch (err) {
        // D-08: never a response that looks like an empty body.
        request.log.error({ err }, "activity read failed");
        return reply
          .header("cache-control", "no-store")
          .code(503)
          .send({ error: "activities_unavailable" });
      }
    },
  );
};
