import type { Metadata } from "next";
import { t } from "@/locales";
import { PathnameProbe } from "./PathnameProbe";

// The fallback answers 200 at /work/404 itself, so it is noindex in every state.
export const metadata: Metadata = {
  title: t("work.meta.title"),
  robots: { index: false, follow: false },
};

export default function WorkFallbackPage() {
  return (
    <div data-work-router="shell">
      <PathnameProbe />
    </div>
  );
}
