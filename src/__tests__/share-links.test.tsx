import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup, screen, within } from "@testing-library/react";
import { ShareLinks, type ShareLabels } from "@/components/ui/ShareLinks";
import { t } from "@/locales";

afterEach(cleanup);

const TITLE = "Stand with Oleshky";
const URL_ = "https://european-resolve.org/work/stand-with-oleshky";
const enc = encodeURIComponent;

const labels: ShareLabels = {
  label: t("work.share.label"),
  whatsapp: t("work.share.whatsapp"),
  linkedin: t("work.share.linkedin"),
  facebook: t("work.share.facebook"),
  bluesky: t("work.share.bluesky"),
  email: t("work.share.email"),
  copy: t("work.share.copy"),
  copied: t("work.share.copied"),
  copyFailed: t("work.share.copyFailed"),
};

const renderShare = (title = TITLE, url = URL_) =>
  render(<ShareLinks title={title} url={url} labels={labels} />);

const hrefsFor = (title = TITLE, url = URL_) => {
  const { container } = renderShare(title, url);
  return Array.from(container.querySelectorAll("a")).map((a) => a);
};

describe("ShareLinks tracer", () => {
  it("renders a labelled group with five links in order", () => {
    renderShare();
    const group = screen.getByRole("group", { name: "Share" });
    const links = within(group).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual([
      labels.whatsapp,
      labels.linkedin,
      labels.facebook,
      labels.bluesky,
      labels.email,
    ]);
  });

  it("builds the exact intent URLs", () => {
    const hrefs = hrefsFor().map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      `https://wa.me/?text=${enc(`${TITLE} ${URL_}`)}`,
      `https://www.linkedin.com/sharing/share-offsite/?url=${enc(URL_)}`,
      `https://www.facebook.com/sharer/sharer.php?u=${enc(URL_)}`,
      `https://bsky.app/intent/compose?text=${enc(`${TITLE} ${URL_}`)}`,
      `mailto:?subject=${enc(TITLE)}&body=${enc(`${TITLE}\n\n${URL_}`)}`,
    ]);
  });

  it("percent-encodes hostile titles and cannot inject parameters", () => {
    const title = 'A & b=c #d ? "q"\nЖ 🙂';
    const hrefs = hrefsFor(title).map((a) => a.getAttribute("href")!);
    const [wa, li, fb, bs, mail] = hrefs;
    for (const href of hrefs) {
      expect(href).not.toContain(" ");
      expect(href).not.toContain("\n");
      expect(href).not.toContain('"');
      expect(href).not.toContain("#");
    }
    // one "?" and one "=" in each web href; mailto has one "&" between subject and body
    for (const href of [wa, li, fb, bs]) {
      expect(href.split("?").length - 1).toBe(1);
      expect(href.split("=").length - 1).toBe(1);
      expect(href).not.toContain("&");
    }
    expect(wa).toContain(enc(title));
    expect(mail.split("&").length - 1).toBe(1);
    expect(mail.split("?").length - 1).toBe(1);
    expect(mail.split("=").length - 1).toBe(2);
    expect(mail).toContain(enc(title));
  });

  it("opens the four social links safely and leaves Email alone", () => {
    const links = hrefsFor();
    for (const a of links.slice(0, 4)) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(links[4]).not.toHaveAttribute("target");
    expect(links[4]).not.toHaveAttribute("rel");
  });

  it("names each link and gives each icon empty alt", () => {
    const links = hrefsFor();
    const keys = ["whatsapp", "linkedin", "facebook", "bluesky", "email"];
    links.forEach((a, i) => {
      expect(a).toHaveAccessibleName(labels[keys[i] as keyof ShareLabels]);
      const img = a.querySelector("img")!;
      expect(img).toHaveAttribute("alt", "");
      expect(img).toHaveAttribute("src", `/icons/${keys[i]}-sig.png`);
    });
  });

  it("loads nothing third-party", () => {
    const { container } = renderShare();
    expect(container.querySelector("script, iframe, form")).toBeNull();
    const hosts = ["wa.me", "www.linkedin.com", "www.facebook.com", "bsky.app"];
    for (const a of container.querySelectorAll("a")) {
      const href = a.getAttribute("href")!;
      if (href.startsWith("mailto:")) continue;
      expect(hosts).toContain(new URL(href).host);
    }
  });
});
