import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";

export const ORIGIN = "https://european-resolve.org";

export const valid = {
  name: "Olena Kovalenko",
  email: "olena@example.org",
  cityCountry: "Brussels, Belgium",
  languages: ["uk", "en"],
  helpAreas: ["events"],
  availability: "Weekends",
  position: "Event volunteer",
  consent: true,
};

const withoutKeys = (...keys: (keyof typeof valid)[]): Record<string, unknown> => {
  const copy = { ...valid } as Record<string, unknown>;
  for (const key of keys) {
    delete copy[key];
  }
  return copy;
};

const repeat = (ch: string, n: number) => ch.repeat(n);

const row = (title: string, deadline: string | null = null) => ({
  Title: title,
  Description: "d",
  "Time commitment": "t",
  Location: "l",
  Deadline: deadline,
});

const listedRows = [
  row("Event volunteer"),
  row("Translator"),
  row(repeat("p", 200)),
];

export const setup = (
  store = vi.fn().mockResolvedValue("rec-1"),
  readPositions = vi.fn().mockResolvedValue(listedRows),
): {
  app: FastifyInstance;
  store: ReturnType<typeof vi.fn>;
  readPositions: ReturnType<typeof vi.fn>;
} => {
  const app = buildApp({ storeVolunteer: store, readPositions });
  return { app, store, readPositions };
};

const maxEmail254 = (): string => {
  const labels = [
    repeat("a", 63),
    repeat("b", 63),
    repeat("c", 63),
    repeat("d", 50),
  ];
  const domain = labels.join(".");
  const suffix = `@${domain}`;
  const local = repeat("e", 254 - suffix.length);
  const email = `${local}${suffix}`;
  if (email.length !== 254) {
    throw new Error(`email length ${email.length}`);
  }
  return email;
};

export const post = async (
  app: FastifyInstance,
  payload: typeof valid | string | Record<string, unknown>,
  headers: Record<string, string> = {},
  remoteAddress?: string,
) => {
  return app.inject({
    method: "POST",
    url: "/volunteer-applications",
    payload,
    headers: { origin: ORIGIN, ...headers },
    remoteAddress,
  });
};

const jsonPaddedToBytes = (bytes: number): string => {
  let body = JSON.stringify(valid);
  while (Buffer.byteLength(body, "utf8") < bytes) {
    body += " ";
  }
  if (Buffer.byteLength(body, "utf8") !== bytes) {
    throw new Error(`padding failed: got ${Buffer.byteLength(body, "utf8")}`);
  }
  return body;
};

const errorBodyKeysOnly = (body: Record<string, unknown>) => {
  for (const key of Object.keys(body)) {
    expect(["error", "fields"]).toContain(key);
  }
};

describe("POST /volunteer-applications", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("stores a valid submission through the drive API and returns only the id", async () => {
    vi.stubEnv("STORAGE_API_URL", "http://drive.internal:8080");
    vi.stubEnv("STORAGE_API_KEY", "test-key");
    vi.stubEnv(
      "POSITIONS_SHEET_PATH",
      "/v1/content/volunteering/positions.xlsx/Open",
    );
    vi.resetModules();

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method?.toUpperCase();
      if (method === "POST") {
        return new Response(
          JSON.stringify({
            ...valid,
            id: "rec-1",
            createdAt: "2026-11-30T10:00:00.000Z",
            updatedAt: "2026-11-30T10:00:00.000Z",
          }),
          { status: 201, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          name: "Open",
          rowCount: 2,
          items: [row("Event volunteer")],
          nextCursor: null,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: "rec-1" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [sheetUrl, sheetInit] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(sheetUrl).toBe(
      "http://drive.internal:8080/v1/content/volunteering/positions.xlsx/Open",
    );
    expect(sheetInit.method).toBeUndefined();
    const sheetHeaders = sheetInit.headers as Record<string, string>;
    expect(sheetHeaders.authorization).toBe("Bearer test-key");
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe("http://drive.internal:8080/v1/volunteer-applications");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    expect(headers["content-type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual(valid);

    await app.close();
  });

  it("stores a valid submission once via the injected store", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: "rec-1" });
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(valid);

    await app.close();
  });

  it("returns 503 storage_unavailable when storage fails and does not retry", async () => {
    const store = vi
      .fn()
      .mockRejectedValue(new Error("storage create returned 500"));
    const { app } = setup(store);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "storage_unavailable" });
    expect(res.body).not.toContain("olena@example.org");
    expect(store).toHaveBeenCalledTimes(1);

    await app.close();
  });
});


describe("open position check (POS-02)", () => {
  it("stores a submission naming a listed position", async () => {
    const { app, store, readPositions } = setup();
    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(valid);
    expect(readPositions).toHaveBeenCalledTimes(1);

    await app.close();
  });

  it("rejects an unlisted position and stores nothing", async () => {
    const { app, store, readPositions } = setup();
    const res = await post(app, { ...valid, position: "Grant writer" });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      error: "validation_failed",
      fields: { position: "enum" },
    });
    expect(store).not.toHaveBeenCalled();
    expect(readPositions).toHaveBeenCalledTimes(1);
    expect(res.body).not.toContain("Grant writer");

    await app.close();
  });
});


describe("position check edges (POS-02)", () => {
  it("trims the submitted position", async () => {
    const { app, store } = setup();
    const res = await post(app, { ...valid, position: " Event volunteer " });

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledWith({
      ...valid,
      position: "Event volunteer",
    });

    await app.close();
  });

  it("sheet unreadable on submit", async () => {
    const readPositions = vi.fn().mockRejectedValue(new Error("drive timeout"));
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "positions_unavailable" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("invalid sheet on submit", async () => {
    const readPositions = vi.fn().mockResolvedValue([
      { Title: "Event volunteer", Description: "d", "Time commitment": "t" },
    ]);
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "positions_unavailable" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("other letter case is rejected", async () => {
    const { app, store } = setup();
    const res = await post(app, { ...valid, position: "event volunteer" });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      error: "validation_failed",
      fields: { position: "enum" },
    });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("several positions in one string are rejected", async () => {
    const { app, store } = setup();
    const res = await post(app, {
      ...valid,
      position: "Event volunteer, Translator",
    });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      error: "validation_failed",
      fields: { position: "enum" },
    });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("a removed position is rejected", async () => {
    const readPositions = vi
      .fn()
      .mockResolvedValueOnce(listedRows)
      .mockResolvedValueOnce([row("Translator")]);
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);

    expect((await post(app, valid)).statusCode).toBe(201);
    const second = await post(app, valid);
    expect(second.statusCode).toBe(400);
    expect(second.json()).toEqual({
      error: "validation_failed",
      fields: { position: "enum" },
    });
    expect(store).toHaveBeenCalledTimes(1);

    await app.close();
  });

  it("empty sheet rejects every position", async () => {
    const readPositions = vi.fn().mockResolvedValue([]);
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      error: "validation_failed",
      fields: { position: "enum" },
    });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("past deadline does not block", async () => {
    const readPositions = vi
      .fn()
      .mockResolvedValue([row("Event volunteer", "2020-01-01")]);
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledTimes(1);

    await app.close();
  });

  it.each([
    {
      case: "missing position",
      payload: () => withoutKeys("position"),
      field: "required",
    },
    {
      case: 'position ""',
      payload: () => ({ ...valid, position: "" }),
      field: "minLength",
    },
    {
      case: "position wrong type",
      payload: () => ({ ...valid, position: ["Event volunteer"] }),
      field: "type",
    },
  ])("schema failure $case never reads the sheet", async ({ payload, field }) => {
    const readPositions = vi.fn().mockResolvedValue(listedRows);
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);
    const res = await post(app, payload());

    expect(res.statusCode).toBe(400);
    const body = res.json() as {
      error: string;
      fields?: Record<string, string>;
    };
    expect(body.error).toBe("validation_failed");
    expect(body.fields?.position).toBe(field);
    expect(readPositions).not.toHaveBeenCalled();
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("honeypot does not read the sheet", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const readPositions = vi.fn().mockResolvedValue(listedRows);
    const { app } = setup(store, readPositions);
    const res = await post(app, { ...valid, website: "x" });

    expect(res.statusCode).toBe(201);
    expect((res.json() as { id: string }).id).toBeDefined();
    expect(readPositions).not.toHaveBeenCalled();
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("other origin does not read the sheet", async () => {
    const readPositions = vi.fn().mockResolvedValue(listedRows);
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store, readPositions);
    const res = await post(app, valid, { origin: "https://evil.example" });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: "origin_not_allowed" });
    expect(readPositions).not.toHaveBeenCalled();
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("rate-limited requests do not read the sheet", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const readPositions = vi.fn().mockResolvedValue(listedRows);
    const { app } = setup(store, readPositions);
    const ip = "203.0.113.55";

    for (let i = 0; i < 10; i++) {
      expect((await post(app, valid, {}, ip)).statusCode).toBe(201);
    }
    expect((await post(app, valid, {}, ip)).statusCode).toBe(429);
    expect(readPositions).toHaveBeenCalledTimes(10);

    await app.close();
  });
});


describe("payload size, content type and JSON", () => {
  it.each([
    "text/plain",
    "application/x-www-form-urlencoded",
    "multipart/form-data; boundary=x",
  ])("rejects Content-Type %s with 415", async (contentType) => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, "x", { "content-type": contentType });

    expect(res.statusCode).toBe(415);
    expect(res.json()).toEqual({ error: "unsupported_media_type" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("accepts a body of exactly 8192 bytes", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, jsonPaddedToBytes(8192), {
      "content-type": "application/json",
    });

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(valid);

    await app.close();
  });

  it("rejects a body of 8193 bytes", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, jsonPaddedToBytes(8193), {
      "content-type": "application/json",
    });

    expect(res.statusCode).toBe(413);
    expect(res.json()).toEqual({ error: "payload_too_large" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it.each([
    { label: "malformed", raw: '{"name":' },
    { label: "empty", raw: "" },
    { label: "proto pollution", raw: '{"__proto__":{"admin":true}}' },
  ])("rejects $label JSON with 400 invalid_json", async ({ raw }) => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, raw, { "content-type": "application/json" });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: "invalid_json" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("error bodies carry only error and fields", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);

    const cases = [
      await post(app, "x", { "content-type": "text/plain" }),
      await post(app, jsonPaddedToBytes(8193), {
        "content-type": "application/json",
      }),
      await post(app, '{"name":', { "content-type": "application/json" }),
    ];

    for (const res of cases) {
      errorBodyKeysOnly(res.json() as Record<string, unknown>);
    }

    await app.close();
  });
});

describe("schema (D-12)", () => {
  it.each([
    {
      case: "missing name",
      payload: () => withoutKeys("name"),
      field: "name",
      keyword: "required",
    },
    {
      case: 'name ""',
      payload: () => ({ ...valid, name: "" }),
      field: "name",
    },
    {
      case: "name whitespace",
      payload: () => ({ ...valid, name: "   " }),
      field: "name",
    },
    {
      case: "name over max",
      payload: () => ({ ...valid, name: repeat("n", 101) }),
      field: "name",
      keyword: "maxLength",
    },
    {
      case: "missing email",
      payload: () => withoutKeys("email"),
      field: "email",
      keyword: "required",
    },
    {
      case: "invalid email format",
      payload: () => ({ ...valid, email: "not-an-email" }),
      field: "email",
      keyword: "format",
    },
    {
      case: "email over max",
      payload: () => ({ ...valid, email: `${repeat("e", 250)}@x.co` }),
      field: "email",
    },
    {
      case: "phone over max",
      payload: () => ({ ...valid, phone: repeat("p", 31) }),
      field: "phone",
      keyword: "maxLength",
    },
    {
      case: "phone wrong type",
      payload: () => ({ ...valid, phone: 123 }),
      field: "phone",
      keyword: "type",
    },
    {
      case: "missing cityCountry",
      payload: () => withoutKeys("cityCountry"),
      field: "cityCountry",
      keyword: "required",
    },
    {
      case: "cityCountry over max",
      payload: () => ({ ...valid, cityCountry: repeat("c", 101) }),
      field: "cityCountry",
    },
    {
      case: "languages empty",
      payload: () => ({ ...valid, languages: [] }),
      field: "languages",
    },
    {
      case: "languages unknown code",
      payload: () => ({ ...valid, languages: ["ru"] }),
      field: "languages",
      keyword: "enum",
    },
    {
      case: "languages wrong type",
      payload: () => ({ ...valid, languages: "en" }),
      field: "languages",
      keyword: "type",
    },
    {
      case: "languages duplicate",
      payload: () => ({ ...valid, languages: ["en", "en"] }),
      field: "languages",
    },
    {
      case: "missing helpAreas",
      payload: () => withoutKeys("helpAreas"),
      field: "helpAreas",
      keyword: "required",
    },
    {
      case: "helpAreas unknown",
      payload: () => ({ ...valid, helpAreas: ["cooking"] }),
      field: "helpAreas",
      keyword: "enum",
    },
    {
      case: "helpNote over max",
      payload: () => ({ ...valid, helpNote: repeat("h", 1001) }),
      field: "helpNote",
      keyword: "maxLength",
    },
    {
      case: "availability over max",
      payload: () => ({ ...valid, availability: repeat("a", 501) }),
      field: "availability",
    },
    {
      case: "missing position",
      payload: () => withoutKeys("position"),
      field: "position",
      keyword: "required",
    },
    {
      case: 'position ""',
      payload: () => ({ ...valid, position: "" }),
      field: "position",
    },
    {
      case: "position over max",
      payload: () => ({ ...valid, position: repeat("p", 201) }),
      field: "position",
      keyword: "maxLength",
    },
    {
      case: "consent false",
      payload: () => ({ ...valid, consent: false }),
      field: "consent",
      keyword: "const",
    },
    {
      case: "consent string",
      payload: () => ({ ...valid, consent: "true" }),
      field: "consent",
      keyword: "type",
    },
    {
      case: "missing consent",
      payload: () => withoutKeys("consent"),
      field: "consent",
      keyword: "required",
    },
  ])("rejects $case", async ({ payload, field, keyword }) => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, payload());

    expect(res.statusCode).toBe(400);
    const body = res.json() as { error: string; fields?: Record<string, string> };
    expect(body.error).toBe("validation_failed");
    expect(body.fields).toBeDefined();
    expect(body.fields).toHaveProperty(field);
    if (keyword !== undefined) {
      expect(body.fields![field]).toBe(keyword);
    }
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("rejects an unknown key without echoing it", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, { ...valid, zzz: 1 });

    expect(res.statusCode).toBe(400);
    const body = res.json() as Record<string, unknown>;
    expect(body.error).toBe("validation_failed");
    expect(body).not.toHaveProperty("fields");
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("accepts every field at its maximum", async () => {
    const atMax = {
      name: repeat("n", 100),
      email: maxEmail254(),
      phone: repeat("p", 30),
      cityCountry: repeat("c", 100),
      languages: ["en", "fr", "nl", "de", "uk"],
      helpAreas: ["events", "translation", "design", "outreach", "other"],
      helpNote: repeat("h", 1000),
      availability: repeat("a", 500),
      position: repeat("p", 200),
      consent: true,
    };
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, atMax);

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(atMax);

    await app.close();
  });

  it("accepts when availability is omitted", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const { availability: _a, ...withoutAvailability } = valid;
    void _a;
    const res = await post(app, withoutAvailability);

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledWith({
      ...withoutAvailability,
      availability: " ",
    });

    await app.close();
  });

  it("stores a single space when availability is blank", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, { ...valid, availability: "   " });

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledWith({ ...valid, availability: " " });

    await app.close();
  });

  it("accepts optional fields absent and an empty helpAreas", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const payload = { ...valid, helpAreas: [] };
    const res = await post(app, payload);

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(payload);

    await app.close();
  });

  it("never stores the honeypot key", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, { ...valid, website: "" });

    expect(res.statusCode).toBe(201);
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith(valid);
    expect(store.mock.calls[0]![0]).not.toHaveProperty("website");

    await app.close();
  });
});


describe("allowed origins (D-20)", () => {
  const PREVIEW = "https://abc123.european-resolve.pages.dev";

  it("POST from an extra allowed origin", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({
      storeVolunteer: store,
      readPositions: vi.fn().mockResolvedValue(listedRows),
      allowedOrigins: [ORIGIN, PREVIEW],
    });
    const res = await post(app, valid, { origin: PREVIEW });

    expect(res.statusCode).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW);
    expect(res.headers.vary?.toLowerCase()).toContain("origin");

    await app.close();
  });

  it("preflight from an extra allowed origin", async () => {
    const app = buildApp({
      readPositions: vi.fn().mockResolvedValue(listedRows),
      allowedOrigins: [ORIGIN, PREVIEW],
    });
    const res = await app.inject({
      method: "OPTIONS",
      url: "/volunteer-applications",
      headers: {
        origin: PREVIEW,
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(res.statusCode).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW);

    await app.close();
  });

  it("the site origin still works", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({
      storeVolunteer: store,
      readPositions: vi.fn().mockResolvedValue(listedRows),
      allowedOrigins: [ORIGIN, PREVIEW],
    });
    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);

    await app.close();
  });

  it("one list serves both routes", async () => {
    const app = buildApp({
      readPositions: vi.fn().mockResolvedValue(listedRows),
      allowedOrigins: [ORIGIN, PREVIEW],
    });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: PREVIEW },
    });

    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW);

    await app.close();
  });

  it("SRC-10 preflight from a preview origin", async () => {
    const app = buildApp({
      readPositions: vi.fn().mockResolvedValue(listedRows),
      previewOriginSuffix: "european-resolve.pages.dev",
    });
    const res = await app.inject({
      method: "OPTIONS",
      url: "/volunteer-applications",
      headers: {
        origin: PREVIEW,
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(res.statusCode).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW);

    await app.close();
  });

  it("SRC-10 POST from a lookalike pages.dev origin", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({
      storeVolunteer: store,
      readPositions: vi.fn().mockResolvedValue(listedRows),
      previewOriginSuffix: "european-resolve.pages.dev",
    });
    const res = await post(app, valid, {
      origin: "https://evil-european-resolve.pages.dev",
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: "origin_not_allowed" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("the default app refuses the preview origin", async () => {
    const { app, readPositions } = setup();
    const res = await post(app, valid, { origin: PREVIEW });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: "origin_not_allowed" });
    expect(readPositions).not.toHaveBeenCalled();

    await app.close();
  });
});

describe("CORS (BACK-03)", () => {
  it("allowed origin gets CORS headers", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(res.headers.vary?.toLowerCase()).toContain("origin");
    expect(res.headers["access-control-allow-credentials"]).toBeUndefined();

    await app.close();
  });

  it.each([
    {
      case: "schema failure",
      run: (app: FastifyInstance) =>
        post(app, { ...valid, email: "not-an-email" }),
    },
    {
      case: "unsupported media type",
      run: (app: FastifyInstance) => post(app, "plain text"),
    },
  ])("CORS header survives error replies ($case)", async ({ run }) => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await run(app);

    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);

    await app.close();
  });

  it("CORS header survives storage failure", async () => {
    const store = vi
      .fn()
      .mockRejectedValue(new Error("storage create returned 500"));
    const { app } = setup(store);
    const res = await post(app, valid);

    expect(res.statusCode).toBe(503);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);

    await app.close();
  });

  it.each([
    "https://evil.example",
    "http://european-resolve.org",
    "https://www.european-resolve.org",
    "https://european-resolve.org.evil.example",
    "https://european-resolve.org:8443",
    "null",
  ])("refuses disallowed origin %s", async (origin) => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, valid, { origin });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: "origin_not_allowed" });
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("missing Origin is refused", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await app.inject({
      method: "POST",
      url: "/volunteer-applications",
      payload: valid,
      headers: { "content-type": "application/json" },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: "origin_not_allowed" });
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("preflight from the allowed origin", async () => {
    const { app } = setup();
    const res = await app.inject({
      method: "OPTIONS",
      url: "/volunteer-applications",
      headers: {
        origin: ORIGIN,
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(res.statusCode).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(res.headers["access-control-allow-methods"]).toBe("POST");
    expect(res.headers["access-control-allow-headers"]).toBe("content-type");
    expect(res.headers["access-control-max-age"]).toBe("600");

    await app.close();
  });

  it("preflight from another origin is refused", async () => {
    const { app } = setup();
    const res = await app.inject({
      method: "OPTIONS",
      url: "/volunteer-applications",
      headers: {
        origin: "https://evil.example",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(res.statusCode).toBe(403);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();

    await app.close();
  });

  it("concurrent mixed-origin requests get independent outcomes", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);

    const [r1, r2, r3, r4] = await Promise.all([
      post(app, valid),
      post(app, valid, { origin: "https://evil.example" }),
      app.inject({
        method: "OPTIONS",
        url: "/volunteer-applications",
        headers: {
          origin: ORIGIN,
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type",
        },
      }),
      post(app, valid),
    ]);

    expect([r1.statusCode, r2.statusCode, r3.statusCode, r4.statusCode]).toEqual([
      201, 403, 204, 201,
    ]);
    expect(r1.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(r2.headers["access-control-allow-origin"]).toBeUndefined();
    expect(r3.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(r4.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(store).toHaveBeenCalledTimes(2);

    await app.close();
  });
});


describe("abuse handling (BACK-04)", () => {
  const UUID_V4 =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  afterEach(() => {
    vi.useRealTimers();
  });

  it("filled honeypot gets a fake 201", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, { ...valid, website: "x" });

    expect(res.statusCode).toBe(201);
    expect((res.json() as { id: string }).id).toMatch(UUID_V4);
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("filled honeypot with an invalid body still gets 201", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const res = await post(app, { website: "x", email: "bad" });

    expect(res.statusCode).toBe(201);
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("allows 10 POSTs per IP per hour, the 11th is 429", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
  const ip = "203.0.113.7";

    for (let i = 0; i < 10; i++) {
      const res = await post(app, valid, {}, ip);
      expect(res.statusCode).toBe(201);
    }
    const limited = await post(app, valid, {}, ip);
    expect(limited.statusCode).toBe(429);
    expect(limited.json()).toEqual({ error: "rate_limited" });
    expect(limited.headers["retry-after"]).toBe("3600");
    expect(store).toHaveBeenCalledTimes(10);

    const other = await post(app, valid, {}, "203.0.113.8");
    expect(other.statusCode).toBe(201);

    await app.close();
  });

  it("every POST counts, including invalid and honeypot ones", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const ip = "203.0.113.9";

    for (let i = 0; i < 5; i++) {
      const res = await post(
        app,
        { ...valid, email: "not-an-email" },
        {},
        ip,
      );
      expect(res.statusCode).toBe(400);
    }
    for (let i = 0; i < 5; i++) {
      const res = await post(app, { ...valid, website: "x" }, {}, ip);
      expect(res.statusCode).toBe(201);
    }
    const blocked = await post(app, valid, {}, ip);
    expect(blocked.statusCode).toBe(429);
    expect(store).not.toHaveBeenCalled();

    await app.close();
  });

  it("preflights do not count", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const ip = "203.0.113.20";

    for (let i = 0; i < 20; i++) {
      const res = await app.inject({
        method: "OPTIONS",
        url: "/volunteer-applications",
        remoteAddress: ip,
        headers: {
          origin: ORIGIN,
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type",
        },
      });
      expect(res.statusCode).toBe(204);
    }

    const postRes = await post(app, valid, {}, ip);
    expect(postRes.statusCode).toBe(201);

    await app.close();
  });

  it("a concurrent burst stores at most 10", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const ip = "203.0.113.30";

    const results = await Promise.all(
      Array.from({ length: 15 }, () => post(app, valid, {}, ip)),
    );
    const ok = results.filter((r) => r.statusCode === 201);
    const limited = results.filter((r) => r.statusCode === 429);
    expect(ok).toHaveLength(10);
    expect(limited).toHaveLength(5);
    expect(store).toHaveBeenCalledTimes(10);

    await app.close();
  });

  it("window boundary and Retry-After rounding", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-01T10:00:00.000Z"));

    const store = vi.fn().mockResolvedValue("rec-1");
    const { app } = setup(store);
    const ip = "203.0.113.40";

    for (let i = 0; i < 10; i++) {
      expect((await post(app, valid, {}, ip)).statusCode).toBe(201);
    }

    vi.setSystemTime(new Date("2026-12-01T10:59:59.500Z"));
    const almost = await post(app, valid, {}, ip);
    expect(almost.statusCode).toBe(429);
    expect(almost.headers["retry-after"]).toBe("1");

    vi.setSystemTime(new Date("2026-12-01T11:00:00.000Z"));
    const reset = await post(app, valid, {}, ip);
    expect(reset.statusCode).toBe(201);

    await app.close();
  });

  it("evicts the oldest IP beyond 10 000 keys", async () => {
    const { rateLimiter } = await import("./volunteer.js");
    const hook = rateLimiter(1, 3_600_000);

    const makeReply = () => ({
      code: vi.fn().mockReturnThis(),
      header: vi.fn().mockReturnThis(),
      send: vi.fn(),
    });

    const req = (ip: string) => ({ ip }) as never;
    const allowed = async (ip: string) => {
      const reply = makeReply();
      await hook(req(ip), reply as never);
      expect(reply.code).not.toHaveBeenCalled();
    };

    await allowed("ip-0");
    for (let i = 1; i <= 10_000; i++) {
      await allowed(`ip-${i}`);
    }

    const blocked = makeReply();
    await hook(req("ip-2"), blocked as never);
    expect(blocked.code).toHaveBeenCalledWith(429);

    const evicted = makeReply();
    await hook(req("ip-0"), evicted as never);
    expect(evicted.code).not.toHaveBeenCalled();
  });
});


describe("client IP (D-03)", () => {
  it("keys on the X-Forwarded-For client behind a trusted proxy", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({ storeVolunteer: store, readPositions: vi.fn().mockResolvedValue(listedRows), trustProxy: "127.0.0.1" });
    const hdr = { "x-forwarded-for": "198.51.100.1, 203.0.113.9" };

    for (let i = 0; i < 10; i++) {
      expect((await post(app, valid, hdr, "127.0.0.1")).statusCode).toBe(201);
    }
    expect((await post(app, valid, hdr, "127.0.0.1")).statusCode).toBe(429);
    expect(
      (await post(app, valid, { "x-forwarded-for": "198.51.100.1, 203.0.113.10" }, "127.0.0.1"))
        .statusCode,
    ).toBe(201);

    await app.close();
  });

  it("keys on the X-Forwarded-For client when the peer is a Cloudflare edge", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({ storeVolunteer: store, readPositions: vi.fn().mockResolvedValue(listedRows),
      trustProxy: "173.245.48.0/20",
    });
    const hdr = { "x-forwarded-for": "198.51.100.7" };

    for (let i = 0; i < 10; i++) {
      expect((await post(app, valid, hdr, "173.245.48.1")).statusCode).toBe(201);
    }
    expect((await post(app, valid, hdr, "173.245.48.1")).statusCode).toBe(429);
    expect(
      (await post(app, valid, { "x-forwarded-for": "198.51.100.8" }, "173.245.48.1"))
        .statusCode,
    ).toBe(201);

    await app.close();
  });

  it("keys on the client through Cloudflare and a local proxy", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({ storeVolunteer: store, readPositions: vi.fn().mockResolvedValue(listedRows),
      trustProxy: "127.0.0.1,173.245.48.0/20",
    });
    const hdr = { "x-forwarded-for": "198.51.100.7, 173.245.48.1" };

    for (let i = 0; i < 10; i++) {
      expect((await post(app, valid, hdr, "127.0.0.1")).statusCode).toBe(201);
    }
    const forged = {
      "x-forwarded-for": "203.0.113.66, 198.51.100.7, 173.245.48.1",
    };
    expect((await post(app, valid, forged, "127.0.0.1")).statusCode).toBe(429);
    expect(
      (await post(app, valid, { "x-forwarded-for": "198.51.100.8, 173.245.48.1" }, "127.0.0.1"))
        .statusCode,
    ).toBe(201);

    await app.close();
  });

  it("ignores X-Forwarded-For and CF-Connecting-IP from an untrusted peer", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({ storeVolunteer: store, readPositions: vi.fn().mockResolvedValue(listedRows), trustProxy: "127.0.0.1" });

    for (let i = 0; i < 10; i++) {
      const n = 101 + i;
      const res = await post(
        app,
        valid,
        {
          "x-forwarded-for": `203.0.113.${n}`,
          "cf-connecting-ip": `203.0.113.${n}`,
        },
        "192.0.2.50",
      );
      expect(res.statusCode).toBe(201);
    }
    const limited = await post(
      app,
      valid,
      { "x-forwarded-for": "203.0.113.111", "cf-connecting-ip": "203.0.113.111" },
      "192.0.2.50",
    );
    expect(limited.statusCode).toBe(429);

    await app.close();
  });

  it("ignores X-Forwarded-For when trustProxy is off", async () => {
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({ storeVolunteer: store, readPositions: vi.fn().mockResolvedValue(listedRows) });
    const peer = "192.0.2.60";

    for (let i = 0; i < 10; i++) {
      const res = await post(
        app,
        valid,
        { "x-forwarded-for": `203.0.113.${200 + i}` },
        peer,
      );
      expect(res.statusCode).toBe(201);
    }
    expect(
      (await post(app, valid, { "x-forwarded-for": "203.0.113.210" }, peer)).statusCode,
    ).toBe(429);

    await app.close();
  });
});
