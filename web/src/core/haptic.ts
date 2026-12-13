const PATTERNS = new Map<string, number[]>([
  ["light", [10]],
  ["success", [10, 60, 10]],
  ["warning", [30, 60, 30]],
  ["heavy", [40]],
]);

/// Plays the haptic `h` on the device's vibration where it has one; anything else does nothing and never moves the layout.
export function haptic(h: unknown): void {
  const p = typeof h === "string" ? PATTERNS.get(h) : undefined;
  if (p && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(p);
}
