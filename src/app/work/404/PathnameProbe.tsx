"use client";

import { useEffect, useState } from "react";

// Spike only: deleted by plan 20-08. Reads location.pathname after hydration,
// never usePathname (it would report /work/404 on the fallback page).
export const PathnameProbe = () => {
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname);
  }, []);

  return <span data-work-pathname>{pathname}</span>;
};
