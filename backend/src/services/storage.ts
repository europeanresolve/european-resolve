export const createRecord = async (
  storage: { url: string; apiKey: string },
  collection: string,
  record: Record<string, unknown>,
): Promise<string> => {
  const res = await fetch(`${storage.url}/v1/${collection}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${storage.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(record),
    signal: AbortSignal.timeout(5000),
  });

  if (res.status !== 201) {
    throw new Error(`storage create returned ${res.status}`);
  }

  const body = (await res.json()) as { id?: unknown };
  if (typeof body.id !== "string") {
    throw new Error("storage create returned no id");
  }
  return body.id;
};

export const readSheet = async (
  storage: { url: string; apiKey: string },
  path: string,
): Promise<unknown[]> => {
  const res = await fetch(`${storage.url}${path}`, {
    headers: {
      authorization: `Bearer ${storage.apiKey}`,
    },
    signal: AbortSignal.timeout(5000),
  });

  if (res.status !== 200) {
    throw new Error(`sheet read returned ${res.status}`);
  }

  const body = (await res.json()) as {
    items?: unknown;
    nextCursor?: unknown;
  };
  if (!Array.isArray(body.items)) {
    throw new Error("sheet read returned no items");
  }
  // Never serve a silently truncated list.
  if (body.nextCursor !== null && body.nextCursor !== undefined) {
    throw new Error("sheet read is paginated");
  }
  return body.items;
};
// Markdown of one .docx through the drive API. null only when the document does not
// exist; a wrong folder or mount also looks like 404.
export const readDocument = async (
  storage: { url: string; apiKey: string },
  path: string,
): Promise<string | null> => {
  const res = await fetch(`${storage.url}${path}`, {
    headers: {
      authorization: `Bearer ${storage.apiKey}`,
    },
    signal: AbortSignal.timeout(5000),
  });

  if (res.status === 404) {
    return null;
  }
  if (res.status !== 200) {
    throw new Error(`document read returned ${res.status}`);
  }

  const body = (await res.json()) as { markdown?: unknown };
  if (typeof body.markdown !== "string") {
    throw new Error("document read returned no markdown");
  }
  return body.markdown;
};
