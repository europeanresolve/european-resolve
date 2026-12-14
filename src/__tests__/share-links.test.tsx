import { describe, it, expect, afterEach, vi } from "vitest";
import {
  render,
  cleanup,
  screen,
  within,
  fireEvent,
  act,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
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

describe("ShareLinks Copy link", () => {
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const stubClipboard = (writeText: (s: string) => Promise<void>) =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

  afterEach(() => {
    vi.useRealTimers();
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else delete (navigator as unknown as Record<string, unknown>).clipboard;
  });

  const click = async (button: HTMLElement) => {
    await act(async () => {
      fireEvent.click(button);
    });
  };

  it("renders five links and no status without the Clipboard API", () => {
    renderShare();
    expect(screen.getAllByRole("link")).toHaveLength(5);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("adds a Copy link button after Email and an empty status when it can copy", () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    renderShare();
    const group = screen.getByRole("group", { name: "Share" });
    const items = within(group).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(
      within(items[5]).getByRole("button", { name: "Copy link" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("writes the canonical url, shows Link copied, clears after 3000 ms", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    renderShare();
    await click(screen.getByRole("button", { name: "Copy link" }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(URL_);
    expect(screen.getByRole("status")).toHaveTextContent("Link copied");
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows the failure message when the write rejects", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    renderShare();
    await click(screen.getByRole("button", { name: "Copy link" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Couldn't copy the link",
    );
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("keeps focus on the button", async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    renderShare();
    const button = screen.getByRole("button", { name: "Copy link" });
    button.focus();
    await click(button);
    expect(document.activeElement).toBe(button);
  });

  it("restarts the 3000 ms window on a second click", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    renderShare();
    const button = screen.getByRole("button", { name: "Copy link" });
    await click(button);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    await click(button);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Link copied");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("leaves no pending timer and no warning when unmounted early", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    const { unmount } = renderShare();
    await click(screen.getByRole("button", { name: "Copy link" }));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("renders no Copy link button in the first (server) render", () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    const html = renderToString(
      <ShareLinks title={TITLE} url={URL_} labels={labels} />,
    );
    expect(html).not.toContain("<button");
    expect(html).not.toContain('role="status"');
  });
});

describe("ShareLinks styles and icon", () => {
  const css = readFileSync(
    path.join(process.cwd(), "src/components/ui/ShareLinks.module.css"),
    "utf8",
  );

  it.each([
    "2.75rem",
    "1.5rem",
    "gap: 0",
    "1px solid var(--color-border-subtle)",
    "margin-top: var(--space-12)",
    "padding-top: var(--space-6)",
    "var(--color-black-05)",
    "var(--color-black-10)",
    "outline: var(--focus-ring)",
    "outline-offset: var(--focus-offset)",
    "prefers-reduced-motion",
  ])("module css contains %s", (needle) => {
    expect(css).toContain(needle);
  });

  it("does not use mix-blend-mode", () => {
    expect(css).not.toContain("mix-blend-mode");
  });

  it("whatsapp-sig.png is 56x56, opaque, on Paper", async () => {
    const file = path.join(process.cwd(), "public/icons/whatsapp-sig.png");
    const meta = await sharp(file).metadata();
    expect(meta.width).toBe(56);
    expect(meta.height).toBe(56);
    expect(meta.hasAlpha).toBe(false);
    const raw = await sharp(file).raw().toBuffer();
    [245, 242, 235].forEach((v, i) =>
      expect(Math.abs(raw[i] - v)).toBeLessThanOrEqual(3),
    );
  });
});
