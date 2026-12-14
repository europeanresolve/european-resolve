import Fastify, { type FastifyError } from "fastify";
import { makeOriginCheck } from "./allowedOriginCors.js";
import { registerActivities, type ReadActivityBody } from "./activities.js";
import { registerCampaigns, type ReadWorkSheet } from "./campaigns.js";
import { config } from "./config.js";
import { registerPositions, type ReadPositions } from "./positions.js";
import { createRecord, readDocument, readSheet } from "./services/storage.js";
import { registerVolunteer, type StoreVolunteer } from "./volunteer.js";

const CTP_ERROR_CODES: Record<string, string> = {
  FST_ERR_CTP_INVALID_MEDIA_TYPE: "unsupported_media_type",
  FST_ERR_CTP_BODY_TOO_LARGE: "payload_too_large",
  FST_ERR_CTP_INVALID_JSON_BODY: "invalid_json",
  FST_ERR_CTP_EMPTY_JSON_BODY: "invalid_json",
};

export const buildApp = (opts: {
  logger?: boolean;
  storeVolunteer?: StoreVolunteer;
  readPositions?: ReadPositions;
  readWorkSheet?: ReadWorkSheet;
  readActivityBody?: ReadActivityBody;
  allowedOrigins?: readonly string[];
  previewOriginSuffix?: string;
  trustProxy?: string | false;
} = {}) => {
  const app = Fastify({
    logger: opts.logger ?? false,
    trustProxy: opts.trustProxy ?? false,
    // Fastify defaults coerce "true" to true and silently drop unknown keys.
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  // text/plain is a CORS simple type that skips preflight; with no parser every non-JSON type is 415.
  app.removeContentTypeParser("text/plain");

  app.setErrorHandler((err: FastifyError, request, reply) => {
    if (err.validation) {
      const e = err.validation[0]!;
      const pathParts = e.instancePath.split("/");
      const missing = (e.params as { missingProperty?: string }).missingProperty;
      const field = pathParts[1] ?? missing;
      const payload: { error: string; fields?: Record<string, string> } = {
        error: "validation_failed",
      };
      if (field) {
        payload.fields = { [field]: e.keyword };
      }
      return reply.code(400).send(payload);
    }

    const status = err.statusCode ?? 500;
    if (status >= 500) {
      request.log.error(err);
    }
    const code =
      (err.code && CTP_ERROR_CODES[err.code]) ??
      (status < 500 ? "bad_request" : "internal_error");
    return reply.code(status).send({ error: code });
  });

  app.get("/health", async () => ({ status: "ok" }));

  const readPositions =
    opts.readPositions ??
    (() => readSheet(config.storage, config.storage.positionsPath));
  const isAllowedOrigin = makeOriginCheck(
    opts.allowedOrigins ?? config.http.allowedOrigins,
    opts.previewOriginSuffix ?? config.http.previewOriginSuffix,
  );
  registerPositions(app, readPositions, isAllowedOrigin);

  // D-01: one workbook, one env var; the tab name is the last path segment.
  const readWorkSheet: ReadWorkSheet =
    opts.readWorkSheet ??
    (async (tab) => {
      if (!config.storage.workWorkbookPath) {
        throw new Error("WORK_WORKBOOK_PATH is not set");
      }
      return readSheet(
        config.storage,
        `${config.storage.workWorkbookPath}/${encodeURIComponent(tab)}`,
      );
    });
  registerCampaigns(app, readWorkSheet, isAllowedOrigin);
  // D-06: the path comes from the env folder and the matched row's validated slug only.
  const readActivityBody: ReadActivityBody =
    opts.readActivityBody ??
    (async (slug) => {
      if (!config.storage.workActivityDocsPath) {
        throw new Error("WORK_ACTIVITY_DOCS_PATH is not set");
      }
      return readDocument(
        config.storage,
        `${config.storage.workActivityDocsPath}/${slug}.docx`,
      );
    });
  registerActivities(app, { readWorkSheet, readActivityBody }, isAllowedOrigin);

  registerVolunteer(
    app,
    opts.storeVolunteer ??
      ((record) =>
        createRecord(config.storage, "volunteer-applications", record)),
    readPositions,
    isAllowedOrigin,
  );
  return app;
};