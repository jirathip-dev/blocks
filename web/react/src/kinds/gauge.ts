import type { Gauge, GaugeMark, GaugeSide } from "../../../src/core/index.ts";
import { dialAttrs, gaugeEmpty, gaugeFraction, gaugeMark, gaugeNumber, gaugeReading, sideFigure, sideReading } from "../../../src/core/kind/gauge.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";

const dial = (tag: string, name: string, value: number | null | undefined, says: string, face: string, ...kids: ReturnType<typeof h>[]) => {
  const f = gaugeFraction(value);
  return h(tag, "gd", { ...(f === null ? {} : { style: { "--fraction": f } }), ...dialAttrs(name, value, says) }, h("i", face, null), ...kids);
};

const side = (s: GaugeSide) =>
  h("li", "", null, dial("span", s.label, s.value, sideReading(s), "gf as-gauge"), h("span", "gn", null, s.label), h("b", "", null, sideFigure(s)), s.sub ? h("span", "m", null, s.sub) : null);

export function gauge({ b, hooks }: V<Gauge>) {
  const on = gaugeMark(b);
  const marks = b.marks ?? [];
  const mark = (m: GaugeMark) => h("li", m === on ? "on" : "", { "aria-current": m === on ? "true" : undefined }, m.label);
  const markList = marks.length ? h("ol", "gk", null, ...marks.map(mark)) : null;
  const below = b.value == null ? h("div", "ge", null, gaugeEmpty(b)) : markList;
  const main = h("div", "gm", null, dial("div", b.title, b.value, gaugeReading(b) ?? gaugeEmpty(b), "gf as-gauge primary", h("b", "b-gauge__value", null, gaugeNumber(b))), below);
  const sides = b.sides?.length ? h("ul", "gs", null, ...b.sides.map(side)) : null;
  return h("div", "gg as-surface", hooks, h("div", "gt b-gauge__title as-title-label", null, b.title), h("div", "gb", null, main, sides));
}
