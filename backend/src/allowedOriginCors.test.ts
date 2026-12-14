import { afterEach, describe, expect, it, vi } from "vitest";
import { makeOriginCheck } from "./allowedOriginCors.js";

const SUFFIX = "european-resolve.pages.dev";
const PREVIEW_ALIAS = "https://ziohimself-feed.european-resolve.pages.dev";
const PREVIEW_HASH = "https://3f9a1c2b.european-resolve.pages.dev";
const LOOKALIKE = "https://evil-european-resolve.pages.dev";
const PRODUCTION = "https://european-resolve.org";

const validVolunteer = {
  name: "Olena Kovalenko",
  email: "olena@example.org",
  cityCountry: "Brussels, Belgium",
  languages: ["uk", "en"],
  helpAreas: ["events"],
  availability: "Weekends",
  position: "Event volunteer",
  consent: true,
};

const positionRows = [
  {
    Title: "Event volunteer",
    Description: "d",
    "Time commitment": "t",
    Location: "l",
    Deadline: null,
  },
];

describe("preview origins (SRC-10, D-10 to D-12)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const loadApp = async () => {
    vi.stubEnv("PREVIEW_ORIGIN_SUFFIX", SUFFIX);
    vi.resetModules();
    return import("./app.js");
  };

  it("SRC-10 tracer: a preview origin gets CORS on GET /positions", async () => {
    const { buildApp } = await loadApp();
    const app = buildApp({ readPositions: vi.fn().mockResolvedValue([]) });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: PREVIEW_ALIAS },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW_ALIAS);
    expect(res.headers.vary?.toLowerCase()).toContain("origin");

    await app.close();
  });

  it("SRC-10 tracer: a lookalike origin gets none", async () => {
    const { buildApp } = await loadApp();
    const app = buildApp({ readPositions: vi.fn().mockResolvedValue([]) });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: LOOKALIKE },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();

    await app.close();
  });

  it("SRC-10 tracer: a preview origin can submit the volunteer form (D-12)", async () => {
    const { buildApp } = await loadApp();
    const store = vi.fn().mockResolvedValue("rec-1");
    const app = buildApp({
      storeVolunteer: store,
      readPositions: vi.fn().mockResolvedValue(positionRows),
    });
    const res = await app.inject({
      method: "POST",
      url: "/volunteer-applications",
      payload: validVolunteer,
      headers: { origin: PREVIEW_HASH },
    });

    expect(res.statusCode).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW_HASH);

    await app.close();
  });

  it("SRC-10 env value is trimmed and lower-cased", async () => {
    vi.stubEnv("PREVIEW_ORIGIN_SUFFIX", " European-Resolve.Pages.Dev ");
    vi.resetModules();
    const { config } = await import("./config.js");
    expect(config.http.previewOriginSuffix).toBe(SUFFIX);

    vi.unstubAllEnvs();
    vi.resetModules();
    const unset = await import("./config.js");
    expect(unset.config.http.previewOriginSuffix).toBe("");
  });

  it.each([
    "pages.dev",
    "dev",
    "european-resolve..pages.dev",
    "european-resolve.pages.dev/",
    "european-resolve.pages.dev:443",
    "European-Resolve.pages.dev",
  ])("SRC-10 a broad suffix is refused: %s", (suffix) => {
    expect(() => makeOriginCheck([], suffix)).toThrow(/PREVIEW_ORIGIN_SUFFIX/);
  });

  it("SRC-10 buildApp refuses a broad suffix", async () => {
    const { buildApp } = await import("./app.js");
    expect(() => buildApp({ previewOriginSuffix: "pages.dev" })).toThrow(
      /PREVIEW_ORIGIN_SUFFIX/,
    );
  });

  it("SRC-10 an empty or one-project suffix does not throw", () => {
    expect(() => makeOriginCheck([], "")).not.toThrow();
    expect(() => makeOriginCheck([], SUFFIX)).not.toThrow();
  });

  describe("origin table", () => {
    const check = makeOriginCheck([PRODUCTION], SUFFIX);

    it.each([PRODUCTION, PREVIEW_ALIAS, PREVIEW_HASH])(
      "SRC-10 allows %s",
      (origin) => {
        expect(check(origin)).toBe(true);
      },
    );

    it.each([
      "http://ziohimself-feed.european-resolve.pages.dev",
      "https://a.b.european-resolve.pages.dev",
      "https://european-resolve.pages.dev",
      "https://evil.pages.dev",
      "https://evil-european-resolve.pages.dev",
      "https://x.european-resolve.pages.dev:8443",
      "https://X.european-resolve.pages.dev",
      "https://user@x.european-resolve.pages.dev",
      "https://evil.com/.european-resolve.pages.dev",
      "https://x.european-resolve.pages.dev.evil.com",
      "https://.european-resolve.pages.dev",
      "null",
      "",
    ])("SRC-10 denies %j", (origin) => {
      expect(check(origin)).toBe(false);
    });
  });

  it("SRC-10 an empty suffix turns previews off", () => {
    const extra = "https://abc123.european-resolve.pages.dev";
    const check = makeOriginCheck([PRODUCTION, extra], "");
    expect(check(PREVIEW_ALIAS)).toBe(false);
    expect(check(PRODUCTION)).toBe(true);
    expect(check(extra)).toBe(true);
  });

  it("SRC-10 concurrent requests keep origins apart", async () => {
    const { buildApp } = await import("./app.js");
    const app = buildApp({
      readPositions: vi.fn().mockResolvedValue([]),
      previewOriginSuffix: SUFFIX,
    });
    const get = (origin?: string) =>
      app.inject({
        method: "GET",
        url: "/positions",
        headers: origin ? { origin } : {},
      });
    const results = await Promise.all([
      get(PRODUCTION),
      get(PREVIEW_ALIAS),
      get(LOOKALIKE),
      get(),
    ]);

    expect(results.map((r) => r.statusCode)).toEqual([200, 200, 200, 200]);
    expect(results.map((r) => r.headers["access-control-allow-origin"])).toEqual(
      [PRODUCTION, PREVIEW_ALIAS, undefined, undefined],
    );
    for (const r of results) {
      expect(r.headers.vary?.toLowerCase()).toContain("origin");
    }

    await app.close();
  });

  it("SRC-10 a 503 still carries Vary and the preview ACAO", async () => {
    const { buildApp } = await import("./app.js");
    const app = buildApp({
      readPositions: vi.fn().mockRejectedValue(new Error("sheet down")),
      previewOriginSuffix: SUFFIX,
    });
    const res = await app.inject({
      method: "GET",
      url: "/positions",
      headers: { origin: PREVIEW_ALIAS },
    });

    expect(res.statusCode).toBe(503);
    expect(res.headers.vary?.toLowerCase()).toContain("origin");
    expect(res.headers["access-control-allow-origin"]).toBe(PREVIEW_ALIAS);

    await app.close();
  });
});
