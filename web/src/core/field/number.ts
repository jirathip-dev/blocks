import type { NumberField } from "../../gen/types.ts";

const PLACES = 6;

/// One press or arrow key, as the crate's `NumberField::stride`: `step` when above zero, else 1.
export const numStride = (x: NumberField): number => (x.step != null && x.step > 0 ? x.step : 1);

/// `n` held between `min` and `max` and rounded to `precision` places, as the crate's `NumberField::clamp`.
export function numClamp(x: NumberField, n: number): number {
  const lo = x.min ?? -Infinity;
  const held = Math.min(Math.max(n, lo), Math.max(x.max ?? Infinity, lo));
  if (x.precision == null) return held;
  const k = 10 ** Math.min(x.precision, PLACES);
  return Math.round(held * k) / k;
}

/// `n` stepped `times` strides, then clamped.
export const numStepped = (x: NumberField, n: number, times: number): number => numClamp(x, n + numStride(x) * times);

/// `n` as the box shows it: `precision` places, else only the places it needs.
export const numShown = (x: NumberField, n: number): string => (x.precision == null ? String(Number(n.toFixed(PLACES))) : n.toFixed(Math.min(x.precision, PLACES)));

/// Whether the − (`up` false) or + button can still move `n`.
export const numCan = (x: NumberField, n: number, up: boolean): boolean => !x.disabled && !x.read_only && (up ? x.max == null || n < x.max : x.min == null || n > x.min);

/// The number typed text gives once committed: null for blank, the last good `was` for text that is no number, else clamped.
export function numCommitted(x: NumberField, text: string, was: number | null): number | null {
  const t = text.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? numClamp(x, n) : was;
}

/// The number a key steps to from `n`: arrows one stride (Shift ten), Home and End the bounds; null for any other key.
export function numKeyed(x: NumberField, key: string, shift: boolean, n: number): number | null {
  const times = shift ? 10 : 1;
  if (key === "ArrowUp") return numStepped(x, n, times);
  if (key === "ArrowDown") return numStepped(x, n, -times);
  if (key === "Home") return x.min ?? null;
  if (key === "End") return x.max ?? null;
  return null;
}
