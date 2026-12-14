import { notFound } from "next/navigation";
import { loadActivitiesOrThrow } from "@/lib/work-build";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const activities = await loadActivitiesOrThrow();
  return activities.map((a) => ({ slug: a.slug }));
}

// Minimal skeleton, replaced by the real page in plan 20-09.
export default async function WorkActivityPage({ params }: Props) {
  const { slug } = await params;
  const activity = (await loadActivitiesOrThrow()).find((a) => a.slug === slug);
  if (!activity) notFound();

  return (
    <div>
      <h1>{activity.title}</h1>
    </div>
  );
}
