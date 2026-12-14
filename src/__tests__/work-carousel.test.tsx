import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

const scrollTo = () => Element.prototype.scrollTo as unknown as ReturnType<typeof vi.fn>;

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
