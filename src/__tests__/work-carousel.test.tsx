import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  ActivityCarousel,
  type CarouselLabels,
} from "@/components/ui/ActivityCarousel";
import type { Activity } from "@/lib/work";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    slug: "a",
    title: "Activity",
    date: "2026-12-05",
    category: "event",
    impact: null,
    summary: null,
    campaign: null,
    ...overrides,
  };
}

const five: Activity[] = [
  makeActivity({ slug: "one", title: "Title one", date: "2026-12-10" }),
  makeActivity({ slug: "two", title: "Title two", date: "2026-12-05" }),
  makeActivity({ slug: "three", title: "Title three", date: "2026-11-20" }),
  makeActivity({ slug: "four", title: "Title four", date: "2026-10-15" }),
  makeActivity({ slug: "five", title: "Title five", date: "2026-09-28" }),
];

const labels: CarouselLabels = {
  heading: "Our work",
  intro:
    "From closed-door advocacy to public campaigns, check out our latest activities:",
  allActivities: "All activities",
  previous: "Previous activity",
  next: "Next activity",
  progress: "{current} / {total}",
};

function stubFetch(body: unknown) {
  const fn = vi.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => body }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

// jsdom has no layout: give each li the offsetLeft a real track would have.
function defineSnaps(track: HTMLElement) {
  Array.from(track.children).forEach((li, k) => {
    Object.defineProperty(li, "offsetLeft", {
      configurable: true,
      value: 144 + 376 * k,
    });
  });
}

const scrollTo = () =>
  Element.prototype.scrollTo as unknown as ReturnType<typeof vi.fn>;

function setup(initial: Activity[] = five) {
  render(<ActivityCarousel initial={initial} labels={labels} />);
  const track = screen.getByRole("list");
  defineSnaps(track);
  return track;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
  stubFetch({ activities: five });
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  // @ts-expect-error jsdom defines neither
  delete Element.prototype.scrollTo;
  // @ts-expect-error jsdom defines neither
  delete Element.prototype.scrollIntoView;
});

describe("ActivityCarousel render", () => {
  it("renders heading, intro, all-activities link, five cards and 1 / 5", () => {
    setup();
    const section = screen.getByRole("region", { name: "Our work" });
    expect(section.tagName).toBe("SECTION");
    expect(
      screen.getByRole("heading", { level: 2, name: "Our work" }),
    ).toBeInTheDocument();
    expect(screen.getByText(labels.intro)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "All activities" });
    expect(link).toHaveAttribute("href", "/work");
    const list = screen.getByRole("list");
    expect(list.querySelectorAll(":scope > li")).toHaveLength(5);
    const titles = screen
      .getAllByRole("article")
      .map((a) => a.querySelector("h3")?.textContent);
    expect(titles).toEqual([
      "Title one",
      "Title two",
      "Title three",
      "Title four",
      "Title five",
    ]);
    expect(screen.getByText("1 / 5")).toBeInTheDocument();
  });
});

describe("ActivityCarousel scroll and Next", () => {
  it("updates the counter from the nearest snap", () => {
    const track = setup();
    fireEvent.scroll(track, { target: { scrollLeft: 760 } });
    expect(screen.getByText("3 / 5")).toBeInTheDocument();
  });

  it("scrolls one card per Next click with no behavior key", () => {
    const track = setup();
    fireEvent.click(screen.getByRole("button", { name: "Next activity" }));
    expect(scrollTo()).toHaveBeenLastCalledWith({ left: 376 });
    fireEvent.scroll(track, { target: { scrollLeft: 760 } });
    fireEvent.click(screen.getByRole("button", { name: "Next activity" }));
    expect(scrollTo()).toHaveBeenLastCalledWith({ left: 1128 });
  });
});

const lastSnap = 1504;

describe("ActivityCarousel boundaries", () => {
  it("disables Previous at the first card and Next at the last", () => {
    const track = setup();
    const prev = screen.getByRole("button", { name: "Previous activity" });
    const next = screen.getByRole("button", { name: "Next activity" });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.scroll(track, { target: { scrollLeft: lastSnap } });
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(prev).not.toHaveAttribute("aria-disabled", "true");
  });

  it("does not scroll when a disabled button is clicked", () => {
    const track = setup();
    fireEvent.click(screen.getByRole("button", { name: "Previous activity" }));
    fireEvent.scroll(track, { target: { scrollLeft: lastSnap } });
    fireEvent.click(screen.getByRole("button", { name: "Next activity" }));
    expect(scrollTo()).not.toHaveBeenCalled();
  });
});

describe("ActivityCarousel one, two and zero items", () => {
  it("hides buttons, bars and counter for a single activity", () => {
    const { container } = render(
      <ActivityCarousel initial={[five[0]]} labels={labels} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(
      container.querySelector("[aria-hidden='true'][class*='progress']"),
    ).toBeNull();
    expect(screen.queryByText(/\//)).toBeNull();
    expect(screen.getByText("Title one")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "All activities" }),
    ).toBeInTheDocument();
  });

  it("shows two bars and 1 / 2 for two activities", () => {
    const { container } = render(
      <ActivityCarousel initial={five.slice(0, 2)} labels={labels} />,
    );
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    const progress = screen.getByText("1 / 2").parentElement as HTMLElement;
    expect(progress.querySelectorAll("span:not(:last-child)")).toHaveLength(2);
    expect(container).toBeTruthy();
  });

  it("renders nothing for zero activities and does not throw", () => {
    const { container } = render(
      <ActivityCarousel initial={[]} labels={labels} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("ActivityCarousel keyboard focus", () => {
  it("scrolls the focused card's li to the start edge", () => {
    setup();
    const link = screen.getByRole("link", { name: "Title five" });
    fireEvent.focus(link);
    const spy = Element.prototype.scrollIntoView as unknown as ReturnType<
      typeof vi.fn
    >;
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({ inline: "start", block: "nearest" });
    expect(spy.mock.contexts[0]).toBe(link.closest("li"));
  });
});

describe("ActivityCarousel semantics", () => {
  it("has aria-hidden progress, labelled section, no ARIA carousel roles", () => {
    const { container } = render(
      <ActivityCarousel initial={five} labels={labels} />,
    );
    const counter = screen.getByText("1 / 5");
    expect(counter.parentElement).toHaveAttribute("aria-hidden", "true");
    const section = container.querySelector("section") as HTMLElement;
    const h2 = screen.getByRole("heading", { level: 2 });
    expect(section.getAttribute("aria-labelledby")).toBe(h2.id);
    const list = screen.getByRole("list");
    for (const b of screen.getAllByRole("button")) {
      expect(b).toHaveAttribute("type", "button");
      expect(b).toHaveAttribute("aria-controls", list.id);
    }
    expect(
      container.querySelector(
        "[role='region'], [role='group'], [aria-roledescription]",
      ),
    ).toBeNull();
  });
});

describe("ActivityCarousel refresh", () => {
  const fresh = makeActivity({
    slug: "fresh",
    title: "Title fresh",
    date: "2026-12-12",
  });
  const titles = () =>
    screen
      .getAllByRole("article")
      .map((a) => a.querySelector("h3")?.textContent);

  it("replaces the cards with the five newest after the filter", async () => {
    stubFetch({ activities: [fresh, ...five] });
    render(<ActivityCarousel initial={five} labels={labels} />);
    await waitFor(() => expect(titles()[0]).toBe("Title fresh"));
    expect(titles()).toEqual([
      "Title fresh",
      "Title one",
      "Title two",
      "Title three",
      "Title four",
    ]);
  });

  it.each([
    [
      "a rejecting fetch",
      () =>
        vi.stubGlobal(
          "fetch",
          vi.fn(() => Promise.reject(new Error("x"))),
        ),
    ],
    [
      "a 503",
      () =>
        vi.stubGlobal(
          "fetch",
          vi.fn(() =>
            Promise.resolve({ ok: false, status: 503, json: async () => ({}) }),
          ),
        ),
    ],
    ["a malformed body", () => stubFetch({ nope: 1 })],
    ["an empty list", () => stubFetch({ activities: [] })],
    [
      "an all-future list",
      () =>
        stubFetch({
          activities: [makeActivity({ slug: "f", date: "2027-01-01" })],
        }),
    ],
  ])("keeps the original five on %s", async (_name, arrange) => {
    arrange();
    render(<ActivityCarousel initial={five} labels={labels} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(titles()).toHaveLength(5);
    expect(titles()[0]).toBe("Title one");
  });

  it("clamps the counter and bars when the list shrinks below the index", async () => {
    stubFetch({ activities: five.slice(0, 3) });
    const { container } = render(
      <ActivityCarousel initial={five} labels={labels} />,
    );
    const track = screen.getByRole("list");
    defineSnaps(track);
    fireEvent.scroll(track, { target: { scrollLeft: lastSnap } });
    expect(screen.getByText("5 / 5")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("3 / 3")).toBeInTheDocument());
    const progress = screen.getByText("3 / 3").parentElement as HTMLElement;
    expect(progress.children).toHaveLength(4);
    expect(container).toBeTruthy();
  });
});

describe("ActivityCarousel content rules", () => {
  it("treats a campaign update as an ordinary card without a campaign tag or impact", () => {
    const withCampaign = [
      makeActivity({
        slug: "c",
        title: "Campaign update",
        campaign: "chargers",
        impact: "Impact line text",
      }),
      ...five.slice(1),
    ];
    render(<ActivityCarousel initial={withCampaign} labels={labels} />);
    expect(screen.getAllByRole("article")).toHaveLength(5);
    expect(screen.queryByText(/chargers/i)).toBeNull();
    expect(screen.queryByText("Impact line text")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });

  it("shows no loading, error or empty state while pending or after failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("x"))),
    );
    render(<ActivityCarousel initial={five} labels={labels} />);
    const check = () => {
      expect(screen.queryByRole("status")).toBeNull();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByRole("progressbar")).toBeNull();
      expect(document.body.textContent).not.toMatch(
        /loading|error|no activities/i,
      );
    };
    check();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    check();
  });

  it("imports no locale module and no matchMedia", () => {
    const src = readFileSync(
      join(process.cwd(), "src/components/ui/ActivityCarousel.tsx"),
      "utf8",
    );
    expect(src).not.toContain("@/locales");
    expect(src).not.toContain("matchMedia");
  });
});

const css = readFileSync(
  join(process.cwd(), "src/components/ui/ActivityCarousel.module.css"),
  "utf8",
);

// Text between the opening brace after `header` and its matching close.
const blockAfter = (source: string, header: string): string => {
  const start = source.indexOf(header);
  if (start === -1) return "";
  const open = source.indexOf("{", start) + 1;
  let depth = 1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(open, i);
  }
  return "";
};

describe("ActivityCarousel CSS contract", () => {
  it("pins the scroll-snap geometry and the end padding", () => {
    for (const decl of [
      "container-type: inline-size",
      "overflow-x: auto",
      "scroll-snap-type: x mandatory",
      "scrollbar-width: none",
      "::-webkit-scrollbar",
      "scroll-padding-inline-start: var(--inset)",
      "padding-inline-start: var(--inset)",
      "padding-inline-end: max(0px, calc(100cqw - var(--card) - var(--inset)))",
      "--card: min(22rem, 80cqw)",
      "flex: 0 0 var(--card)",
      "scroll-snap-align: start",
    ]) {
      expect(css, decl).toContain(decl);
    }
  });

  it("uses smooth scrolling only under no-preference and no viewport width", () => {
    const smooth = css.indexOf("scroll-behavior: smooth");
    expect(smooth).toBeGreaterThan(-1);
    expect(
      css.indexOf("prefers-reduced-motion: no-preference"),
    ).toBeGreaterThan(-1);
    expect(smooth).toBeGreaterThan(
      css.indexOf("prefers-reduced-motion: no-preference"),
    );
    expect(css.match(/scroll-behavior/g)).toHaveLength(1);
    expect(css).not.toContain("behavior: auto");
    expect(css).not.toContain("100vw");
  });

  it("styles the buttons as 2.75rem circles, hidden below 48rem", () => {
    const button = blockAfter(css, ".button {");
    expect(button).toContain("width: 2.75rem");
    expect(button).toContain("height: 2.75rem");
    expect(button).toContain("border: 1px solid var(--color-black-20)");
    const buttons = blockAfter(css, ".buttons {");
    expect(buttons).toContain("display: none");
    expect(buttons).toContain("@media (min-width: 48rem)");
    expect(buttons).toContain("display: flex");
    const disabled = blockAfter(css, '.button[aria-disabled="true"]');
    expect(disabled).toContain("var(--color-black-40)");
    expect(disabled).toContain("var(--color-black-10)");
  });

  it("colours the bars amber and black 20", () => {
    expect(blockAfter(css, ".barCurrent {")).toContain(
      "background-color: var(--color-amber)",
    );
    const bar = blockAfter(css, ".bar {");
    expect(bar).toContain("background-color: var(--color-black-20)");
    expect(bar).toContain("width: var(--space-10)");
    expect(bar).toContain("height: 3px");
  });

  it("keeps the all-activities hover off link-hover and underlines the heading", () => {
    expect(blockAfter(css, ".allLink:hover {")).not.toContain(
      "--color-link-hover",
    );
    expect(blockAfter(css, ".heading {")).toContain(
      "font-size: var(--text-display-m)",
    );
    const after = blockAfter(css, ".heading::after {");
    expect(after).toContain("width: 3.5rem");
    expect(after).toContain("height: 3px");
    expect(after).toContain("var(--color-amber)");
  });

  it("uses no --font-semibold token", () => {
    expect(css).not.toContain("--font-semibold");
  });
});
