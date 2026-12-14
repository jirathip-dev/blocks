import type { Steps, StepsTick } from "../../../gen/types.ts";

/// What a segment's hint and readout say: its label, then ` · meta` when set.
export const ticksReading = (i: StepsTick): string => (i.meta ? `${i.label} · ${i.meta}` : i.label);

/// Whether any segment has a tap: then each segment is a button or link, else the strip is one group read by arrow keys and scrub.
export const ticksTappable = (t: Steps): boolean => (t.items ?? []).some((i) => i.tap != null);

/// The strip's accessible name: its title, else "Status tracker".
export const ticksName = (t: Steps): string => (t.title?.trim() ? t.title : "Status tracker");

/// The segment a strip shows first: the last current one, else the last.
export function ticksShown(t: Pick<Steps, "items">): number {
  const items = t.items ?? [];
  for (let i = items.length - 1; i >= 0; i--) if (items[i]?.current === true) return i;
  return items.length - 1;
}

/// The text a tracker with no segments shows.
export const ticksEmpty = (t: Steps): string => (t.empty?.trim() ? t.empty : "No status history");

/// The segment index a key moves to from `at` in a strip of `n`, or null for a key that does not move it.
export function ticksKey(key: string, at: number, n: number): number | null {
  if (key === "ArrowLeft") return Math.max(0, at - 1);
  if (key === "ArrowRight") return Math.min(n - 1, at + 1);
  if (key === "Home") return 0;
  return key === "End" ? n - 1 : null;
}
