import type { MetadataRoute } from "next";
import { BASE_URL } from "@/lib/seo";
import { activityHref } from "@/lib/work";
import { loadActivitiesOrThrow } from "@/lib/work-build";

export const dynamic = "force-static";

// A loader rejection fails the build rather than ship a sitemap without activities.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const activities = await loadActivitiesOrThrow();
  return [
    { url: BASE_URL, lastModified: new Date(), priority: 1.0 },
    { url: `${BASE_URL}/about`, priority: 0.8 },
    { url: `${BASE_URL}/work`, lastModified: new Date(), priority: 0.9 },
    {
      url: `${BASE_URL}/events/2026-run-for-ukraine`,
      lastModified: new Date(),
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/events/2026-run-for-ukraine/register`,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/events/2026-run-for-ukraine/fundraise`,
      priority: 0.8,
    },
    { url: `${BASE_URL}/volunteer`, priority: 0.7 },
    { url: `${BASE_URL}/privacy`, priority: 0.2 },
    ...activities.map((a) => ({
      url: `${BASE_URL}${activityHref(a.slug)}`,
      priority: 0.7,
    })),
  ];
}
