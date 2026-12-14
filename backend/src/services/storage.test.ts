import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecord, readDocument, readSheet } from "./storage.js";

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
describe("readSheet", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const reply = (status: number, body: unknown) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }));

  it("returns the items of a complete sheet read", async () => {
    const fetchMock = reply(200, { items: [{ a: 1 }], nextCursor: null });
    vi.stubGlobal("fetch", fetchMock);

    expect(await readSheet(storage, "/v1/x.xlsx/Tab")).toEqual([{ a: 1 }]);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://drive.internal:8080/v1/x.xlsx/Tab");
    expect(init.headers).toEqual({ authorization: "Bearer test-key" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("throws on a non-200 status, a body without items and a paginated sheet", async () => {
    vi.stubGlobal("fetch", reply(404, {}));
    await expect(readSheet(storage, "/p")).rejects.toThrow("sheet read returned 404");
    vi.stubGlobal("fetch", reply(200, { nextCursor: null }));
    await expect(readSheet(storage, "/p")).rejects.toThrow("sheet read returned no items");
    vi.stubGlobal("fetch", reply(200, { items: [], nextCursor: "abc" }));
    await expect(readSheet(storage, "/p")).rejects.toThrow("sheet read is paginated");
  });
});

describe("readDocument (SRC-03)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stub = (status: number, body: unknown = {}) => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("SRC-03 returns the markdown with a bearer key and a timeout", async () => {
    const fetchMock = stub(200, { name: "a.docx", markdown: "Text" });
    await expect(readDocument(storage, "/v1/c/a.docx")).resolves.toBe("Text");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://drive.internal:8080/v1/c/a.docx");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer test-key");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("SRC-03 returns null for a missing document (D-07)", async () => {
    stub(404);
    await expect(readDocument(storage, "/v1/c/a.docx")).resolves.toBeNull();
  });

  it.each([500, 502, 503, 401, 403])("SRC-03 throws on status %i (D-08)", async (status) => {
    stub(status);
    await expect(readDocument(storage, "/v1/c/a.docx")).rejects.toThrow(
      `document read returned ${status}`,
    );
  });

  it("SRC-03 throws when a 200 carries no markdown string (D-08)", async () => {
    stub(200, { name: "a.docx" });
    await expect(readDocument(storage, "/v1/c/a.docx")).rejects.toThrow(
      "document read returned no markdown",
    );
  });
});
