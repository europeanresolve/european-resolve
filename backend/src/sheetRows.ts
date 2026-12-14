// Row helpers shared by the sheet parsers (positions, campaigns, activities).

export const normalizeHeader = (key: string): string =>
  key.trim().replace(/\s+/g, " ").toLowerCase();

export const isPlainObject = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isBlankRow = (row: Record<string, unknown>): boolean =>
  Object.values(row).every(
    (v) => v === null || (typeof v === "string" && v.trim() === ""),
  );

export const isValidDateOnly = (iso: string): boolean => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) {
    return false;
  }
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const parsed = new Date(Date.UTC(year, month, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month &&
    parsed.getUTCDate() === day
  );
};

export const readRequiredString = (
  row: Record<string, unknown>,
  columnKey: string,
): { ok: true; value: string } | { ok: false; reason: string } => {
  const raw = row[columnKey];
  if (raw === null || raw === undefined) {
    return { ok: false, reason: "missing" };
  }
  if (typeof raw !== "string") {
    return { ok: false, reason: "non-string cell" };
  }
  const value = raw.trim();
  if (value === "") {
    return { ok: false, reason: "missing" };
  }
  return { ok: true, value };
};

export const readOptionalString = (
  row: Record<string, unknown>,
  columnKey: string | undefined,
): { ok: true; value: string | null } | { ok: false; reason: "non-string cell" } => {
  if (columnKey === undefined) {
    return { ok: true, value: null };
  }
  const raw = row[columnKey];
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, reason: "non-string cell" };
  }
  const value = raw.trim();
  if (value === "") {
    return { ok: true, value: null };
  }
  return { ok: true, value };
};

export const buildHeaderMap = (
  rows: unknown[],
  sheet: string,
): Map<string, string> => {
  const headerMap = new Map<string, string>();
  for (const row of rows) {
    if (!isPlainObject(row)) {
      throw new Error(`${sheet} sheet invalid row`);
    }
    for (const key of Object.keys(row)) {
      const norm = normalizeHeader(key);
      if (!headerMap.has(norm)) {
        headerMap.set(norm, key);
      }
    }
  }
  return headerMap;
};

export const assertColumns = (
  headerMap: Map<string, string>,
  required: readonly string[],
  sheet: string,
): void => {
  for (const name of required) {
    if (!headerMap.has(name)) {
      throw new Error(`${sheet} sheet missing column ${name}`);
    }
  }
};

// Excel times carry no zone and the drive API emits UTC, so the UTC date part
// is the date as typed. Never convert to a time zone.
export const readCalendarDate = (
  raw: unknown,
): { ok: true; value: string | null } | { ok: false } => {
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false };
  }
  if (raw.trim() === "") {
    return { ok: true, value: null };
  }
  if (!/^\d{4}-\d{2}-\d{2}(T|$)/.test(raw)) {
    return { ok: false };
  }
  const dateOnly = raw.slice(0, 10);
  return isValidDateOnly(dateOnly) ? { ok: true, value: dateOnly } : { ok: false };
};

export const isValidSlug = (s: string): boolean =>
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s !== "404";

export const isPublished = (v: unknown): boolean =>
  v === true ||
  (typeof v === "string" && ["yes", "true"].includes(v.trim().toLowerCase()));
