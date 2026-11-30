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

  const body = (await res.json()) as { id: string };
  return body.id;
};