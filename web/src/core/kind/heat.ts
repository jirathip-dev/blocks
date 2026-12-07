import type { Heat, HeatCell } from "../../gen/types.ts";

export const num = (x: number) => String(Math.round(x * 100) / 100 + 0);
export const th = (b: Heat) => b.lang === "th";
const noData = (b: Heat) => (th(b) ? "ไม่มีข้อมูล" : "no data");
export const peakWord = (b: Heat) => (th(b) ? "สูงสุด" : "Peak");
export const NONE: HeatCell = {};
export const TONES = ["ok", "warn", "bad", "accent", "mute"];

export function unit(b: Heat): string {
  const u = b.scale?.unit ?? "";
  return u === "%" || !u ? u : ` ${u}`;
}

function nice(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw));
  return Math.ceil(raw / p) * p;
}

export function values(b: Heat): number[] {
  return b.grid.flatMap((r) => r.cells.flatMap((c) => (c.value == null ? [] : [c.value])));
}

export function range(b: Heat): [number, number] {
  const vs = values(b);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const min = b.scale?.min ?? (lo < 0 ? lo : 0);
  const raw = (hi - min) / 5;
  return [min, b.scale?.max ?? (vs.length && raw > 0 ? min + 5 * nice(raw) : min + 1)];
}

export function step(v: number, [min, max]: [number, number]): number {
  if (max <= min) return 3;
  const at = ((v - min) / (max - min)) * 5;
  return [1, 2, 3, 4].reduce((s, k) => (at >= k ? k + 1 : s), 1);
}

export function said(b: Heat, row: string, col: string, c: HeatCell): string {
  const v = c.value == null ? noData(b) : num(c.value) + unit(b);
  return `${row}, ${col}: ${v}${c.label ? `, ${c.label}` : ""}`;
}

export function peak(b: Heat): [number, number] | null {
  let out: [number, number, number] | null = null;
  b.grid.forEach((r, ri) => r.cells.forEach((c, ci) => {
    if (c.value != null && (!out || c.value > out[2])) out = [ri, ci, c.value];
  }));
  return out ? [out[0], out[1]] : null;
}

export function picked(b: Heat): [number, number] | null {
  const ri = b.grid.findIndex((r) => r.name === b.selected?.row), ci = b.columns.indexOf(b.selected?.column ?? "");
  return ri < 0 || ci < 0 ? null : [ri, ci];
}
