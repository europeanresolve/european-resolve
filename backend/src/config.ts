export const config = Object.freeze({
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from:
      process.env.SMTP_FROM ??
      '"Run for Ukraine 2026" <noreply@european-resolve.org>',
    replyTo: process.env.SMTP_REPLY_TO ?? "info@european-resolve.org",
  },
  imap: {
    host: process.env.IMAP_HOST ?? "imap.mailbox.org",
    port: Number(process.env.IMAP_PORT) || 993,
    user: process.env.IMAP_USER ?? "",
    pass: process.env.IMAP_PASS ?? "",
  },
  dmarc: {
    mailboxFolder: process.env.DMARC_MAILBOX_FOLDER ?? "INBOX",
    archiveFolder: process.env.DMARC_ARCHIVE_FOLDER ?? "DMARC-Reports",
    sinceDays: Number(process.env.DMARC_SINCE_DAYS) || 0,
    dryRunDefault: process.env.DMARC_DRY_RUN === "true",
  },
  storage: {
    url: process.env.STORAGE_API_URL ?? "",
    apiKey: process.env.STORAGE_API_KEY ?? "",
    positionsPath: process.env.POSITIONS_SHEET_PATH ?? "",
    workWorkbookPath: process.env.WORK_WORKBOOK_PATH ?? "",
    workActivityDocsPath: process.env.WORK_ACTIVITY_DOCS_PATH ?? "",
  },
  // IP/CIDR list of hops in front of the app; Fastify 5.12 treats a number as trust-nothing and true trusts the forged leftmost XFF entry.
  http: {
    trustProxy: process.env.TRUST_PROXY || (false as const),
    allowedOrigins: [
      "https://european-resolve.org",
      ...(process.env.EXTRA_ALLOWED_ORIGINS ?? "")
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    ],
    previewOriginSuffix: (process.env.PREVIEW_ORIGIN_SUFFIX ?? "")
      .trim()
      .toLowerCase(),
  },
});
