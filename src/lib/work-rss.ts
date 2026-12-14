import { t } from "@/locales";
import { BASE_URL } from "@/lib/seo";
import { activityHref, type Activity } from "@/lib/work";

// XML 1.0 forbids these; a stray one in sheet text would invalidate the feed.
const FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

export function escapeXml(text: string): string {
  return text
    .replace(FORBIDDEN, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Noon UTC keeps the calendar day in every zone.
const pubDate = (date: string) => new Date(`${date}T12:00:00Z`).toUTCString();

function buildItem(a: Activity): string {
  const link = escapeXml(`${BASE_URL}${activityHref(a.slug)}`);
  return [
    "<item>",
    `<title>${escapeXml(a.title)}</title>`,
    `<link>${link}</link>`,
    `<guid isPermaLink="true">${link}</guid>`,
    `<pubDate>${escapeXml(pubDate(a.date))}</pubDate>`,
    `<description>${escapeXml(
      a.impact?.trim() || a.summary?.trim() || a.title.trim(),
    )}</description>`,
    "</item>",
  ].join("");
}

export function buildRss(items: Activity[]): string {
  const self = escapeXml(`${BASE_URL}/work/feed.xml`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${escapeXml(t("work.meta.title"))}</title>`,
    `<link>${escapeXml(`${BASE_URL}/work`)}</link>`,
    `<description>${escapeXml(t("work.listIntro"))}</description>`,
    `<atom:link href="${self}" rel="self" type="application/rss+xml"/>`,
    items.length > 0
      ? `<lastBuildDate>${escapeXml(pubDate(items[0].date))}</lastBuildDate>`
      : "",
    ...items.map(buildItem),
    "</channel></rss>",
  ].join("");
}
