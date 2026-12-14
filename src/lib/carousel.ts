// Pure snap math for the homepage carousel: no DOM, no React.

// Strict less-than keeps the first (lowest) index on an exact tie.
export function nearestIndex(scrollLeft: number, snaps: number[]): number {
  let best = 0;
  for (let i = 1; i < snaps.length; i++) {
    if (Math.abs(snaps[i] - scrollLeft) < Math.abs(snaps[best] - scrollLeft)) {
      best = i;
    }
  }
  return best;
}

export function stepTarget(
  index: number,
  dir: 1 | -1,
  snaps: number[],
): number {
  if (snaps.length === 0) return 0;
  return snaps[Math.min(Math.max(index + dir, 0), snaps.length - 1)];
}
