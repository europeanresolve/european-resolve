import { afterEach, describe, expect, it, vi } from "vitest";

const SUFFIX = "european-resolve.pages.dev";
const PREVIEW_ALIAS = "https://ziohimself-feed.european-resolve.pages.dev";
const PREVIEW_HASH = "https://3f9a1c2b.european-resolve.pages.dev";
const LOOKALIKE = "https://evil-european-resolve.pages.dev";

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
});
