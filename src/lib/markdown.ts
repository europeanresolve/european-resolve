// The one Markdown policy shared by every react-markdown consumer. No React here.

export const VOLUNTEER_ELEMENTS = [
  "p",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "a",
] as const;

// h1 stays allowed: allowedElements runs before the components heading remap.
export const ACTIVITY_ELEMENTS = [
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "a",
  "strong",
  "em",
  "blockquote",
  "hr",
  "br",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
] as const;

export function urlTransform(url: string): string {
  return /^(https?:|mailto:)/i.test(url) ? url : "";
}
