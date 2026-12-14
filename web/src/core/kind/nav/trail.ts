import type { Nav } from "../../../gen/types.ts";

/// What a breadcrumb draws on a wide screen: the shown levels by index, null where the … menu of the folded levels sits.
export type CrumbTrail = { shown: (number | null)[]; folded: number[] };

/// The most levels drawn before the middle ones fold: `max_visible`, else 4, at least 2.
export const crumbMost = (b: Nav): number => Math.max(2, b.max_visible ?? 4);

/// The levels drawn and folded: the root, a … menu, then the last two (one when `max_visible` is 2).
export function crumbTrail(b: Nav): CrumbTrail {
  const n = (b.items ?? []).length;
  const most = crumbMost(b);
  const run = (a: number, z: number) => Array.from({ length: Math.max(0, z - a) }, (_, i) => a + i);
  if (n <= most) return { shown: run(0, n), folded: [] };
  const tail = most > 2 ? 2 : 1;
  return { shown: [0, null, ...run(n - tail, n)], folded: run(1, n - tail) };
}

const STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/// The menu item a key moves focus to from `at` among `n`, wrapping, or -1 for a key that does not move it.
export function crumbStep(key: string, at: number, n: number): number {
  const d = STEP[key];
  return d == null || n === 0 ? -1 : (at + d + n) % n;
}
