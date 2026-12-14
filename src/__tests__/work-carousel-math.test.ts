import { describe, expect, it } from "vitest";
import { nearestIndex, stepTarget } from "@/lib/carousel";

const snaps = [0, 376, 752, 1128, 1504];

describe("nearestIndex", () => {
  it("returns the index of the closest snap", () => {
    expect(nearestIndex(760, snaps)).toBe(2);
    expect(nearestIndex(0, snaps)).toBe(0);
    expect(nearestIndex(1504, snaps)).toBe(4);
  });

  it("goes to the lower index on an exact tie", () => {
    expect(nearestIndex(188, snaps)).toBe(0);
  });

  it("clamps below and past the ends", () => {
    expect(nearestIndex(-5, snaps)).toBe(0);
    expect(nearestIndex(2000, snaps)).toBe(4);
  });

  it("returns 0 for an empty or single snap list", () => {
    expect(nearestIndex(10, [])).toBe(0);
    expect(nearestIndex(10, [0])).toBe(0);
  });
});

describe("stepTarget", () => {
  it("returns the snap one card away", () => {
    expect(stepTarget(0, 1, snaps)).toBe(376);
    expect(stepTarget(2, -1, snaps)).toBe(376);
  });

  it("clamps at both ends", () => {
    expect(stepTarget(4, 1, snaps)).toBe(1504);
    expect(stepTarget(0, -1, snaps)).toBe(0);
  });

  it("returns 0 for an empty list", () => {
    expect(stepTarget(0, 1, [])).toBe(0);
  });
});
