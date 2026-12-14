import { loadActivitiesOrThrow } from "@/lib/work-build";
import { buildRss } from "@/lib/work-rss";

export const dynamic = "force-static";

// A rejection fails `next build`, so an empty feed is never published.
export async function GET(): Promise<Response> {
  const items = await loadActivitiesOrThrow();
  return new Response(buildRss(items), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
