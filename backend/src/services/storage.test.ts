import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecord } from "./storage.js";

const storage = {
  url: "http://drive.internal:8080",
  apiKey: "test-key",
};

describe("createRecord", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the id from the full record", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          name: "Olena",
          email: "olena@example.org",
          id: "rec-9",
          createdAt: "x",
          updatedAt: "x",
        }),
        { status: 201, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const id = await createRecord(storage, "volunteer-applications", {
      email: "olena@example.org",
    });

    expect(id).toBe("rec-9");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://drive.internal:8080/v1/volunteer-applications");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    expect(headers["content-type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({
      email: "olena@example.org",
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([200, 400, 401, 403, 413, 500, 503])(
    "throws with the status only when status is %s",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () =>
          new Response(
            JSON.stringify({ email: "olena@example.org" }),
            { status, headers: { "content-type": "application/json" } },
          ),
        ),
      );

      await expect(
        createRecord(storage, "volunteer-applications", {
          email: "olena@example.org",
        }),
      ).rejects.toSatisfy((err: Error) => {
        expect(String(err.message)).toContain(String(status));
        expect(err.message).not.toContain("test-key");
        expect(err.message).not.toContain("olena@example.org");
        return true;
      });
    },
  );

  it.each([{}, { id: 42 }])(
    "throws when the 201 body has no string id",
    async (body) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () =>
          new Response(JSON.stringify(body), {
            status: 201,
            headers: { "content-type": "application/json" },
          }),
        ),
      );

      await expect(
        createRecord(storage, "volunteer-applications", {
          email: "olena@example.org",
        }),
      ).rejects.toThrow();
    },
  );

  it("rejects when the 201 body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not json", { status: 201 })),
    );

    await expect(
      createRecord(storage, "volunteer-applications", {
        email: "olena@example.org",
      }),
    ).rejects.toThrow();
  });

  it("propagates a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );

    await expect(
      createRecord(storage, "volunteer-applications", {
        email: "olena@example.org",
      }),
    ).rejects.toThrow();
  });
});