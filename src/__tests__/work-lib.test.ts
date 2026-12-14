import { describe, it, expect } from "vitest";
import {
  brusselsToday,
  dateParts,
  formatActivityDate,
  visibleActivities,
  type Activity,
} from "@/lib/work";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    slug: "a",
    title: "Title",
    date: "2026-12-01",
    category: "Event",
    impact: null,
    summary: null,
    campaign: null,
    ...overrides,
  };
}

describe("formatActivityDate", () => {
  it.each([
    ["2026-12-05", "5 December 2026"],
    ["2026-09-28", "28 September 2026"],
    ["2026-01-01", "1 January 2026"],
  ])("formats %s as %s", (input, expected) => {
    expect(formatActivityDate(input)).toBe(expected);
  });

  it("returns an unparseable date unchanged without throwing", () => {
    expect(formatActivityDate("not-a-date")).toBe("not-a-date");
  });
});

describe("dateParts", () => {
  it("splits a date into day, long month and year", () => {
    expect(dateParts("2026-09-28")).toEqual({
      day: "28",
      month: "September",
      year: "2026",
    });
  });

  it("has no leading zero on the day", () => {
    expect(dateParts("2026-03-08")?.day).toBe("8");
  });

  it("returns null for garbage", () => {
    expect(dateParts("garbage")).toBeNull();
  });

  it("uses the long English month name for all twelve months", () => {
    const names = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    names.forEach((name, i) => {
      const mm = String(i + 1).padStart(2, "0");
      expect(dateParts(`2026-${mm}-15`)?.month).toBe(name);
    });
  });
});

describe("brusselsToday", () => {
  it.each([
    ["2026-12-06T23:30:00Z", "2026-12-07"],
    ["2026-06-30T22:30:00Z", "2026-07-01"],
    ["2026-12-31T23:30:00Z", "2027-01-01"],
    ["2026-03-29T00:30:00Z", "2026-03-29"],
  ])("%s is %s in Brussels", (instant, expected) => {
    expect(brusselsToday(new Date(instant))).toBe(expected);
  });

  it("works with no argument", () => {
    expect(brusselsToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("visibleActivities", () => {
  it("keeps today and hides tomorrow", () => {
    const today = makeActivity({ slug: "t", date: "2026-12-14" });
    const tomorrow = makeActivity({ slug: "n", date: "2026-12-15" });
    expect(visibleActivities([tomorrow, today], "2026-12-14")).toEqual([today]);
  });

  it("sorts newest first and keeps input order for equal dates", () => {
    const a = makeActivity({ slug: "a", date: "2026-10-01" });
    const b = makeActivity({ slug: "b", date: "2026-11-01" });
    const c = makeActivity({ slug: "c", date: "2026-10-01" });
    const d = makeActivity({ slug: "d", date: "2026-10-01" });
    const e = makeActivity({ slug: "e", date: "2026-12-01" });
    const out = visibleActivities([a, b, c, d, e], "2026-12-14");
    expect(out.map((x) => x.slug)).toEqual(["e", "b", "a", "c", "d"]);
  });

  it("does not mutate input and returns identical row objects", () => {
    const cyr = makeActivity({ slug: "u", title: "Допомога \u{1F499}", date: "2026-01-01" });
    const later = makeActivity({ slug: "l", date: "2026-02-01" });
    const input = [cyr, later];
    const out = visibleActivities(input, "2026-12-14");
    expect(input).toEqual([cyr, later]);
    expect(input[0]).toBe(cyr);
    expect(out).not.toBe(input);
    expect(out[0]).toBe(later);
    expect(out[1]).toBe(cyr);
  });

  it("handles empty, single and rows without a usable date", () => {
    expect(visibleActivities([], "2026-12-14")).toEqual([]);
    const one = makeActivity();
    expect(visibleActivities([one], "2026-12-14")).toEqual([one]);
    const bad = [
      {} as Activity,
      { ...one, date: null } as unknown as Activity,
      { ...one, date: 20261201 } as unknown as Activity,
    ];
    expect(visibleActivities(bad, "2026-12-14")).toEqual([]);
  });
});
