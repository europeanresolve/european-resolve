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