import type { DateField, DatePreset, Locale } from "../../gen/types.ts";
import { dated } from "../kind/table.ts";

/// The day a date field starts on, as the crate's `DateField::start`: `value`, else with `today` the locale's today.
export const dayStart = (x: DateField, locale: Locale): string => x.value ?? (x.today === true ? (locale.today ?? "") : "");

/// A day as a date field draws it, as the crate's `DateField::shown`: `9 Dec 2026` in the locale's era and language.
export const dayShown = (day: string, locale: Locale): string => dated(day, locale.era === "be", locale.lang === "th");

const civil = (z0: number): [number, number, number] => {
  const z = z0 + 719_468;
  const era = Math.floor(z / 146_097);
  const doe = z - era * 146_097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36_524) - Math.floor(doe / 146_096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, doy - Math.floor((153 * mp + 2) / 5) + 1];
};
const first = (y0: number, m0: number): number => {
  const at = y0 * 12 + m0 - 1;
  const ym = Math.floor(at / 12);
  const m = at - ym * 12 + 1;
  const y = m <= 2 ? ym - 1 : ym;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5);
  return era * 146_097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719_468;
};
const pad = (n: number, w: number): string => String(n).padStart(w, "0");
const iso = (n: number): string => {
  const [y, m, d] = civil(n);
  return `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`;
};
const num = (day: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const n = first(Number(m[1]), Number(m[2])) + Number(m[3]) - 1;
  return iso(n) === day ? n : null;
};

const TOKENS: Record<string, [string, (t: number, y: number, m: number) => [number, number]]> = {
  today: ["dpToday", (t) => [t, t]],
  yesterday: ["dpYesterday", (t) => [t - 1, t - 1]],
  "last-7-days": ["dpLast7", (t) => [t - 6, t]],
  "last-30-days": ["dpLast30", (t) => [t - 29, t]],
  "this-month": ["dpThisMonth", (t, y, m) => [first(y, m), t]],
  "last-month": ["dpLastMonth", (_, y, m) => [first(y, m - 1), first(y, m) - 1]],
  "this-quarter": ["dpThisQuarter", (t, y, m) => [first(y, Math.floor((m - 1) / 3) * 3 + 1), t]],
};

/// The first and last day a preset picks held inside `min..=max`, as the crate's `DatePreset::resolve`: a built-in one counted from `today`, an app's own as written; null when wholly outside or unread.
export function presetSpan(p: DatePreset, today: string | null | undefined, min?: string | null, max?: string | null): [string, string] | null {
  let span: [number, number] | null;
  if (typeof p === "string") {
    const t = today == null ? null : num(today);
    const rule = TOKENS[p];
    if (t == null || !rule) return null;
    const [y, m] = civil(t);
    span = rule[1](t, y, m);
  } else {
    const [a = "", b = a] = p.value.split("/");
    const [x, y] = [num(a), num(b)];
    span = x == null || y == null ? null : [x, y];
  }
  if (!span) return null;
  const lo = Math.max(span[0], (min ? num(min) : null) ?? -Infinity);
  const hi = Math.min(span[1], (max ? num(max) : null) ?? Infinity);
  return lo <= hi ? [iso(lo), iso(hi)] : null;
}

/// A preset's label: the built-in token's word, else the app's own.
export const presetLabel = (p: DatePreset, word: (k: string) => string): string => (typeof p === "string" ? word(TOKENS[p]?.[0] ?? "") : p.label);

/// The ISO first day of the month holding `day`, moved `by` months, as the crate's `DateField::month`.
export function monthOf(day: string, by: number): string | null {
  const n = num(day);
  if (n == null) return null;
  const [y, m] = civil(n);
  return iso(first(y, m + by));
}

/// The month starting on `first` as ISO days after one null per weekday before it, Sunday first, as the crate's `DateField::grid`.
export function dayGrid(start: string): (string | null)[] {
  const n = num(start);
  if (n == null) return [];
  const lead = (((n + 4) % 7) + 7) % 7;
  const m = start.slice(5, 7);
  const out: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = n; iso(d).slice(5, 7) === m; d++) out.push(iso(d));
  return out;
}

/// The days from `a` to `b`, both counted.
export const daySpan = (a: string, b: string): number => {
  const [x, y] = [num(a), num(b)];
  return x == null || y == null ? 0 : y - x + 1;
};

/// The heading of the month starting on `first`: `Dec 2026` in the locale's date style.
export const monthHeading = (start: string, locale: Locale): string => dayShown(start, locale).replace(/^\d+ /, "");

/// The interval a day click gives: the first click holds `pending`, the second sends both days in order.
export const dayClicked = (pending: string | null, day: string): { pending: string | null; range: string | null } =>
  pending == null ? { pending: day, range: null } : { pending: null, range: pending <= day ? `${pending}/${day}` : `${day}/${pending}` };
