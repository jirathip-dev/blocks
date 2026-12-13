import type { Named, PointMove, Series, Tone } from "../../gen/types.ts";
import type { Nudge, Rules } from "../gesture.ts";
import { SIGN } from "../table.ts";
import { toneVar } from "../text.ts";

/// What a chart's move grabs, as the crate's `PointGrab`: one point, by its series' name and its x.
export type PointGrab = { series: string; at: string };
/// A reach in whole steps of the grabbed series, as the crate's `PointReach`; up is more.
export type PointReach = { steps: number };

const round = (v: number) => Math.floor(v + 0.5);

export function nice(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return p * ([1, 2, 2.5, 5].find((m) => v / p <= m) ?? 10);
}

export function decimals(x: number): number {
  for (let d = 0; d < 6; d++) {
    const v = x * Math.pow(10, d);
    if (Math.abs(v - round(v)) < 1e-6) return d;
  }
  return 6;
}

export function fixed(v: number, d: number): string {
  const p = Math.pow(10, d);
  const n = round(v * p);
  const whole = Math.floor(n / p);
  const out = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return d > 0 ? `${out}.${String(n - whole * p).padStart(d, "0")}` : out;
}

/// Whether a series is drawn as a line, as the crate's `Named::is_line`.
export const isLine = (c: Named, s: Series) => c.chart === "line" || (c.chart === "combo" && s.as === "line");

function lineAxis(c: Named): [number, number] {
  const all = c.series.flatMap((s) => s.values);
  if (!all.length) return [0, 1];
  const lo = Math.min(...all), hi = Math.max(...all);
  const step = nice(hi > lo ? (hi - lo) / 2 : Math.max(Math.abs(hi), 1) / 2);
  const low = Math.floor(lo / step) * step;
  let top = Math.max(Math.ceil(hi / step) * step, low + step);
  if (Math.round((top - low) / step) % 2 === 1) top += step;
  return [low, top];
}

/// The value axis, bottom and top, as the crate's `Named::axis`: a line's spans its values, the others include zero and any negative values.
export function axis(c: Named): [number, number] {
  if (c.chart === "line") return lineAxis(c);
  let min = 0, max = 0;
  for (let i = 0; i < c.x.length; i++) {
    const at = (line: boolean) => c.series.filter((s) => isLine(c, s) === line).flatMap((s) => (s.values[i] === undefined ? [] : [s.values[i] ?? 0]));
    const bars = at(false), lines = at(true);
    const bMax = c.chart !== "bar" ? bars.filter((v) => v > 0).reduce((a, v) => a + v, 0) : Math.max(0, ...bars);
    const bMin = c.chart !== "bar" ? bars.filter((v) => v < 0).reduce((a, v) => a + v, 0) : Math.min(0, ...bars);
    max = Math.max(max, bMax, ...lines);
    min = Math.min(min, bMin, ...lines);
  }
  if (min >= 0) return [0, nice(max * 1.04)];
  const loRaw = min * 1.04, hiRaw = max * 1.04;
  const step = nice((hiRaw - loRaw) / 4);
  let lo = Math.floor(loRaw / step) * step;
  let hi = Math.ceil(hiRaw / step) * step;
  if (Math.round((hi - lo) / step) % 2 === 1) {
    if (max > 0) hi += step;
    else lo -= step;
  }
  return [lo, hi];
}

/// The y-axis ticks as `[fraction, value]` pairs from bottom to top, including zero when the axis crosses it.
export function yTicks(lo: number, hi: number): [number, number][] {
  const rawMid = (lo + hi) / 2;
  const mid = Math.abs(rawMid) < 1e-12 ? 0 : rawMid;
  const out: [number, number][] = [[0, lo], [0.5, mid], [1, hi]];
  if (lo < 0 && hi > 0) {
    const z = -lo / (hi - lo);
    if (Math.abs(z - 0.5) > 0.05) {
      out.push([z, 0]);
      out.sort((a, b) => a[0] - b[0]);
    }
  }
  return out;
}

/// The step a series' point moves by, as the crate's `Named::step`: its `step`, else what the format shows.
export function stepOf(c: Named, s: Series): number {
  if (s.step != null && s.step > 0) return s.step;
  if (c.format === "money") return 1e5;
  return c.format === "percent" ? 0.1 : 1;
}

const money = (c: Named) => (c.currency ? (SIGN[c.currency] ?? `${c.currency} `) : "");

/// A value at its series' step precision, as the crate's `Named::shown`: ฿1.35M for a 50K step.
export function shown(c: Named, s: Series, v: number): string {
  const sign = v < 0 ? "-" : "", a = Math.abs(v), st = stepOf(c, s);
  const m = money(c);
  if (c.format === "money" && a >= 1e6) return `${sign}${m}${fixed(a / 1e6, Math.max(1, decimals(st / 1e6)))}M`;
  if (c.format === "money" && a >= 1e3) return `${sign}${m}${fixed(a / 1e3, decimals(st / 1e3))}K`;
  if (c.format === "money") return `${sign}${m}${fixed(a, decimals(st))}`;
  return `${sign}${fixed(a, decimals(st))}${c.format === "percent" ? "%" : ""}`;
}

const point = (c: Named, g: PointGrab): [Series, number] | null => {
  const i = c.x.indexOf(g.at);
  const s = c.series.find((x) => x.name === g.series);
  const v = s?.values[i];
  return s && i >= 0 && v !== undefined ? [s, v] : null;
};

function moved(c: Named, g: PointGrab, from: number, by: number): PointMove | null {
  const p = point(c, g);
  if (!p) return null;
  const st = stepOf(c, p[0]), [lo, hi] = axis(c), k = 10 ** decimals(st);
  const n = Math.min(Math.floor(hi / st + 1e-9), Math.max(Math.ceil(lo / st - 1e-9), round(from / st) + by));
  return { series: g.series, at: g.at, y: round(n * st * k) / k };
}

/// A chart's rules, as the crate's `impl Rules for Named`: a grab is a point, a reach whole steps of its series.
export const chart: Rules<Named, PointGrab, PointReach, PointMove> = {
  word: (c, g) => {
    const p = point(c, g);
    return p && c.move != null && p[0].fixed !== true && (c.chart === "line" || c.chart === "bar" || c.chart === "combo") ? "move" : null;
  },
  start: (c, g) => {
    const p = point(c, g);
    return p && chart.word(c, g) ? { series: g.series, at: g.at, y: p[1] } : null;
  },
  candidate: (c, g, r) => {
    const s = chart.start(c, g);
    return s && r.steps !== 0 ? moved(c, g, s.y, r.steps) : s;
  },
  nudge: (c, g, from, n: Nudge) => {
    if (!chart.word(c, g) || n.dir === "left" || n.dir === "right") return null;
    const next = moved(c, g, from.y, (n.dir === "up" ? 1 : -1) * (n.big ? 10 : 1));
    return next && next.y !== from.y ? next : null;
  },
  steps: (c, g) => {
    const s = chart.start(c, g);
    const all: [string, Nudge][] = [["Raise", { dir: "up" }], ["Lower", { dir: "down" }]];
    return s ? all.filter(([, n]) => chart.nudge(c, g, s, n) !== null) : [];
  },
  says: (c, g, m) => {
    const p = point(c, g);
    return p ? `${p[0].name}: ${shown(c, p[0], m.y)}` : String(m.y);
  },
};

const ORDER = ["--l", "--c", "--a", "--p", "--g"];
const EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TONES: Record<string, string> = { ok: "--g", warn: "--a", bad: "--r", info: "--c", accent: "--p", mute: "--mute" };

/// A donut's slice: an x, its value and, for the folded rest, its tone.
export type Slice = { name: string; v: number; tone?: Tone };

export const th = (c: Named) => c.lang === "th";

function group(v: number, tenths: boolean): string {
  const scaled = Math.round(v * (tenths ? 10 : 1));
  const whole = tenths ? Math.trunc(scaled / 10) : scaled;
  const tenth = scaled - whole * 10;
  return whole.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (tenths && tenth > 0 ? `.${tenth}` : "");
}

/// A value as a chart's axis, legend and table write it: in its format, money grouped to K or M.
export function value(v: number | undefined, c: Named): string {
  if (v === undefined) return "—";
  const a = Math.abs(v), f = c.format, m = money(c);
  const sign = v < 0 ? "-" : "";
  if (f === "percent") return `${sign}${group(a, true)}%`;
  if (f !== "money") return sign + group(a, false);
  if (a >= 1e6) return `${sign}${m}${group(a / 1e6, true)}M`;
  if (a >= 1e3) return `${sign}${m}${group(a / 1e3, false)}K`;
  return `${sign}${m}${group(a, false)}`;
}

/// An x as a chart writes it: a `yyyy-mm` as its month and year, long or short, in the chart's language and era.
export function label(c: Named, x: string, long: boolean): string {
  const m = /^(\d{4})-(\d{2})$/.exec(x);
  const name = m ? (th(c) ? TH : EN)[Number(m[2]) - 1] : undefined;
  if (!m || name === undefined) return x;
  const y = Number(m[1]) + (c.era === "be" ? 543 : 0);
  return `${name} ${long ? y : String(y % 100).padStart(2, "0")}`;
}

/// A series' colour token: its tone's, else the next in the order.
export const tint = (tone: Tone | null | undefined, i: number) => {
  const fb = `var(${ORDER[i % ORDER.length]})`;
  return TONES[tone ?? ""] ? `var(${TONES[tone ?? ""]})` : (toneVar(tone, fb) ?? fb);
};

export const at = (s: Series, i: number): number | undefined => s.values[i];
export const isEmpty = (c: Named) => c.x.length === 0 || c.series.every((s) => !s.values.length);
export const pickOf = (c: Named) => (isEmpty(c) || c.x.indexOf(c.selected ?? "") < 0 ? null : c.x.indexOf(c.selected ?? ""));
/// The x the legend reads: the hovered one, else the selected, else the last.
export const readout = (c: Named, hover: number | null) => (isEmpty(c) ? null : (hover ?? pickOf(c) ?? Math.max(0, c.x.length - 1)));
/// What a tap on `x` leaves selected: `x`, or nothing when `x` was already the selection.
export const toggled = (c: Named, x: string): string | null => (c.selected === x ? null : x);

/// A donut's slices, biggest first, the rest past four folded into one.
export function slices(c: Named): Slice[] {
  const s = c.series[0];
  const parts: Slice[] = c.x.map((name, i) => ({ name, v: (s && at(s, i)) ?? 0 }));
  parts.sort((a, b) => b.v - a.v);
  if (parts.length <= 5) return parts;
  const rest = parts.slice(4);
  return [...parts.slice(0, 4), { name: `${th(c) ? "อื่นๆ" : "Other"} (${rest.length})`, v: rest.reduce((a, p) => a + p.v, 0), tone: "mute" }];
}

/// The height of a chart's SVG box; each x is 10 wide.
export const H = 180;

/// A bar as the SVG draws it: its box and the series it is of.
export type Bar = { x: number; width: number; y: number; height: number; tone: Tone | null | undefined; si: number };

const num = (x: number) => String(Math.round(x * 100) / 100 + 0);
const tall = (v: number, lo: number, hi: number) => H - ((v - lo) / (hi - lo)) * H;

/// The horizontal guide y-positions and baseline y-position in the SVG box, putting the baseline at zero when the axis crosses it.
export function guides(lo: number, hi: number): { grid: number[]; base: number } {
  const hasZero = lo < 0 && hi >= 0;
  const base = hasZero ? tall(0, lo, hi) : H;
  const grid = (hasZero ? [0, 0.5, 1] : [0.5, 1]).map((t) => H - t * H).filter((y) => Math.abs(y - base) > 0.01);
  return { grid, base };
}

/// The bars of the chart between `lo` and `hi`: side by side for `bar`, stacked for the others.
export function rects(c: Named, lo: number, hi: number): Bar[] {
  const n = c.x.length, gap = n > 16 ? 1.5 : 2.5, out: Bar[] = [];
  const bars = c.series.map((s, i) => [s, i] as const).filter(([s]) => !isLine(c, s));
  const rect = (x: number, width: number, top: number, bottom: number, s: Series, si: number) => out.push({ x, width, y: top, height: Math.max(0, bottom - top), tone: s.tone, si });
  const zero = tall(Math.max(0, lo), lo, hi);
  for (let i = 0; i < n; i++) {
    const left = i * 10 + gap;
    if (c.chart === "bar") {
      const each = (10 - 2 * gap) / Math.max(1, bars.length), thin = bars.length > 1 ? 0.4 : 0;
      bars.forEach(([s, si], j) => {
        const v = at(s, i);
        if (v === undefined) return;
        const atV = tall(Math.min(Math.max(v, lo), hi), lo, hi);
        rect(left + j * each, Math.max(0.2, each - thin), Math.min(atV, zero), Math.max(atV, zero), s, si);
      });
      continue;
    }
    let pos = 0, neg = 0;
    for (const [s, si] of bars) {
      const v = at(s, i);
      if (v === undefined) continue;
      if (v > 0) {
        rect(left, 10 - 2 * gap, tall(pos + v, lo, hi), tall(pos, lo, hi) - (pos > 0 ? 2 : 0), s, si);
        pos += v;
      } else if (v < 0) {
        rect(left, 10 - 2 * gap, tall(neg, lo, hi) + (neg < 0 ? 2 : 0), tall(neg + v, lo, hi), s, si);
        neg += v;
      }
    }
  }
  return out;
}

/// A line series as an SVG path through its values, a point at each x's middle.
export function trace(c: Named, s: Series, lo: number, hi: number): string {
  const pts = c.x.flatMap((_, i) => {
    const v = at(s, i);
    return v === undefined ? [] : [`${num(i * 10 + 5)} ${num(tall(v, lo, hi))}`];
  });
  return `M${pts.join("L")}`;
}
