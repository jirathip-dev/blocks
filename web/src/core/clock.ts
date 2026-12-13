/// The time renderers draw at, in ms since the epoch: the one wall-clock read, which a snapshot fixes and moves.
export const now = (): number => Date.now();
/// Whole seconds from `since` to now, never below 0.
export const secs = (since: string): number => Math.max(0, Math.floor((now() - Date.parse(since)) / 1000));
/// Seconds as a running clock: `42s`, `1m 5s`.
export const clock = (s: number): string => `${s >= 60 ? `${Math.floor(s / 60)}m ` : ""}${s % 60}s`;
/// The device's calendar day as an ISO day (`YYYY-MM-DD`).
export const today = (): string => {
  const d = new Date(now());
  return `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
