/// What a `currency` field shows for the typed `text`, as the crate's `TextField::grouped`: its digits grouped in threes (`12,500.5`), a leading `-` and the first `.` kept as typed.
export function grouped(text: string): string {
  const minus = text.trimStart().startsWith("-") ? "-" : "";
  const kept = text.replace(/[^\d.]/g, "");
  const at = kept.indexOf(".");
  const whole = (at < 0 ? kept : kept.slice(0, at)).replace(/^0+/, "") || (/^[0.]/.test(kept) ? "0" : "");
  const part = at < 0 ? "" : `.${kept.slice(at + 1).replace(/\./g, "")}`;
  return minus + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + part;
}

/// The number a `currency` field sends for its shown text, null when it holds none.
export function ungrouped(shown: string): number | null {
  const raw = shown.replace(/,/g, "").trim();
  const n = Number(raw);
  return raw && raw !== "-" && raw !== "." && Number.isFinite(n) ? n : null;
}

/// How many digits and points sit before `at` in `typed`: what `caret` keeps the caret after once it is grouped.
export const kept = (typed: string, at: number): number => typed.slice(0, at).replace(/[^\d.]/g, "").length;

/// Where the caret goes in `shown` to sit after the same `count` of digits and points it sat after while typing.
export function caret(shown: string, count: number): number {
  let seen = 0;
  for (let i = 0; i < shown.length; i++) {
    if (seen === count) return i;
    if (/[\d.]/.test(shown.charAt(i))) seen++;
  }
  return shown.length;
}
