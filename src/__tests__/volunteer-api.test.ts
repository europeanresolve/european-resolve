import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchPositions,
  formatDeadline,
  submitApplication,
  BACKEND_URL,
  type ApplicationPayload,
} from "@/lib/volunteer";

const P = {
  title: "Event volunteer",
  description: "Help on the day of an event",
  timeCommitment: "4 hours per event",
  location: "Brussels",
  deadline: "2027-01-15",
};

function stubFetch(
  ...responses: Array<{
    ok: boolean;
    status: number;
    json?: () => Promise<unknown>;
    reject?: Error;
  }>
) {
  let i = 0;
  const fn = vi.fn((_url: string, _init?: RequestInit) => {
    const spec = responses[i++] ?? responses[responses.length - 1];
    if (spec.reject) return Promise.reject(spec.reject);
    return Promise.resolve({
      ok: spec.ok,
      status: spec.status,
      json: spec.json ?? (async () => ({})),
    });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("fetchPositions (POS-03)", () => {
  it("returns positions for 200 with array", async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({ positions: [P] }),
    });

    const result = await fetchPositions();

    expect(result).toEqual([P]);
    expect(fetchMock).toHaveBeenCalledWith(
      `${BACKEND_URL}/positions`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("returns [] for 200 empty array", async () => {
    stubFetch({
      ok: true,
      status: 200,
      json: async () => ({ positions: [] }),
    });

    await expect(fetchPositions()).resolves.toEqual([]);
  });

  it("returns null for 503", async () => {
    stubFetch({ ok: false, status: 503, json: async () => ({}) });

    await expect(fetchPositions()).resolves.toBeNull();
  });

  it("returns null when fetch rejects", async () => {
    stubFetch({ ok: true, status: 200, reject: new TypeError("network") });

    await expect(fetchPositions()).resolves.toBeNull();
  });

  it("returns null when body has no positions array", async () => {
    stubFetch({ ok: true, status: 200, json: async () => ({}) });

    await expect(fetchPositions()).resolves.toBeNull();
  });

  it("returns null when positions is not an array", async () => {
    stubFetch({
      ok: true,
      status: 200,
      json: async () => ({ positions: "x" }),
    });

    await expect(fetchPositions()).resolves.toBeNull();
  });

  it("returns null when json() rejects", async () => {
    stubFetch({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error("parse");
      },
    });

    await expect(fetchPositions()).resolves.toBeNull();
  });

  it("passes cache no-store when requested", async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({ positions: [] }),
    });

    await fetchPositions({ cache: "no-store" });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("returns null after 10s timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      }),
    );

    const promise = fetchPositions();
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(promise).resolves.toBeNull();
  });
});

const SAMPLE_PAYLOAD: ApplicationPayload = {
  position: "Event volunteer",
  name: "Ada Lovelace",
  email: "ada@example.org",
  cityCountry: "Brussels, Belgium",
  languages: ["en"],
  helpAreas: [],
  availability: "Weekday evenings",
  consent: true,
  website: "",
};

describe("submitApplication (FORM-01)", () => {
  it("returns ok for 201 and sends JSON", async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 201,
      json: async () => ({ id: "abc" }),
    });

    const result = await submitApplication(SAMPLE_PAYLOAD);

    expect(result).toEqual({ kind: "ok" });
    expect(fetchMock).toHaveBeenCalledWith(
      `${BACKEND_URL}/volunteer-applications`,
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SAMPLE_PAYLOAD),
      }),
    );
  });

  it("returns network when fetch rejects", async () => {
    stubFetch({ ok: true, status: 201, reject: new TypeError("network") });

    await expect(submitApplication(SAMPLE_PAYLOAD)).resolves.toEqual({
      kind: "network",
    });
  });

  it("returns unavailable for 500", async () => {
    stubFetch({ ok: false, status: 500, json: async () => ({}) });

    await expect(submitApplication(SAMPLE_PAYLOAD)).resolves.toEqual({
      kind: "unavailable",
    });
  });
});

describe("formatDeadline (D-08)", () => {
  it('formats "2027-01-15"', () => {
    expect(formatDeadline("2027-01-15")).toBe("15 January 2027");
  });

  it('formats "2020-02-29"', () => {
    expect(formatDeadline("2020-02-29")).toBe("29 February 2020");
  });
});