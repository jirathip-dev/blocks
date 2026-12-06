import type { Fallback, Gauge, GaugeMark, GaugeSide } from "../../gen/types.ts";

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
const has = (v: number | null | undefined): v is number => typeof v === "number";

export const gaugeEmpty = (g: Gauge) => g.empty || "No data yet";
export const gaugeNumber = (g: Gauge) => (has(g.value) ? String(clamp(g.value)) : "–");
export const gaugeFraction = (v: number | null | undefined) => (has(v) ? clamp(v) / 100 : null);

export function gaugeMark(g: Gauge): GaugeMark | null {
  const v = g.value;
  if (!has(v)) return null;
  return (g.marks ?? []).reduce<GaugeMark | null>((on, m) => (m.at <= v && (!on || m.at > on.at) ? m : on), null);
}

export function gaugeReading(g: Gauge): string | null {
  if (!has(g.value)) return null;
  const m = gaugeMark(g);
  return m ? `${gaugeNumber(g)}, ${m.label}` : gaugeNumber(g);
}

export const sideFigure = (s: GaugeSide) => s.text ?? (has(s.value) ? String(clamp(s.value)) : "–");
export const sideReading = (s: GaugeSide) => (s.sub ? `${sideFigure(s)}, ${s.sub}` : sideFigure(s));

export function gaugeFallback(g: Gauge): Fallback {
  const sides = (g.sides ?? []).map((s) => `${s.label} ${sideReading(s)}`);
  return { title: g.title, subtitle: [gaugeReading(g) ?? gaugeEmpty(g), ...sides].join(" · ") };
}

export function dialAttrs(name: string, value: number | null | undefined, says: string): Record<string, string> {
  const f = gaugeFraction(value);
  if (f === null) return { role: "img", "aria-label": `${name}, ${says}` };
  return { role: "meter", "aria-label": name, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(clamp(value ?? 0)), "aria-valuetext": says };
}
