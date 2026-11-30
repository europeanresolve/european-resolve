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

export const setup = (
  store = vi.fn().mockResolvedValue("rec-1"),
): { app: FastifyInstance; store: ReturnType<typeof vi.fn> } => {
  const app = buildApp({ storeVolunteer: store });
  return { app, store };
};

const withoutKeys = (...keys: (keyof typeof valid)[]): Record<string, unknown> => {
  const copy = { ...valid } as Record<string, unknown>;
  for (const key of keys) {
    delete copy[key];
  }
  return copy;
};

const repeat = (ch: string, n: number) => ch.repeat(n);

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
    vi.resetModules();

    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ...valid,
          id: "rec-1",
          createdAt: "2026-11-30T10:00:00.000Z",
          updatedAt: "2026-11-30T10:00:00.000Z",
        }),
        { status: 201, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { buildApp: freshBuildApp } = await import("./app.js");
    const app = freshBuildApp();

    const res = await post(app, valid);

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: "rec-1" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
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
      case: "missing availability",
      payload: () => withoutKeys("availability"),
      field: "availability",
      keyword: "required",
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