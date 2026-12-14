"use client";

import { useEffect, useRef, useState } from "react";

export type ShareLabels = {
  label: string;
  whatsapp: string;
  linkedin: string;
  facebook: string;
  bluesky: string;
  email: string;
  copy: string;
  copied: string;
  copyFailed: string;
};

export type ShareTarget = {
  key: "whatsapp" | "linkedin" | "facebook" | "bluesky" | "email";
  href: string;
  external: boolean;
};

// Plain intent URLs: no SDK, no script, no cookie. Every value is encoded.
export const shareTargets = (title: string, url: string): ShareTarget[] => {
  const text = encodeURIComponent(`${title} ${url}`);
  const u = encodeURIComponent(url);
  return [
    { key: "whatsapp", href: `https://wa.me/?text=${text}`, external: true },
    {
      key: "linkedin",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      external: true,
    },
    {
      key: "facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      external: true,
    },
    {
      key: "bluesky",
      href: `https://bsky.app/intent/compose?text=${text}`,
      external: true,
    },
    {
      key: "email",
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n\n${url}`)}`,
      external: false,
    },
  ];
};

export const ShareLinks = ({
  title,
  url,
  labels,
}: {
  title: string;
  url: string;
  labels: ShareLabels;
}) => {
  // Copy link exists only after hydration and only where the Clipboard API does.
  const [canCopy, setCanCopy] = useState(false);
  const [status, setStatus] = useState<"" | "copied" | "failed">("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setCanCopy(
      typeof navigator !== "undefined" &&
        typeof navigator.clipboard?.writeText === "function",
    );
    return () => clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      next = "failed";
    }
    setStatus(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 3000);
  };

  return (
    <div role="group" aria-labelledby="share-label">
      <span id="share-label">{labels.label}</span>
      <ul>
        {shareTargets(title, url).map(({ key, href, external }) => (
          <li key={key}>
            <a
              href={href}
              aria-label={labels[key]}
              {...(external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              <img src={`/icons/${key}-sig.png`} alt="" />
            </a>
          </li>
        ))}
        {canCopy && (
          <li>
            <button type="button" aria-label={labels.copy} onClick={copy}>
              <img src="/icons/link-sig.png" alt="" />
            </button>
          </li>
        )}
      </ul>
      {canCopy && (
        <span role="status">
          {status === "copied"
            ? labels.copied
            : status === "failed"
              ? labels.copyFailed
              : ""}
        </span>
      )}
    </div>
  );
};
