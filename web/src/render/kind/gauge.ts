import { dialAttrs, gaugeEmpty, gaugeFraction, gaugeMark, gaugeNumber, gaugeReading, sideFigure, sideReading } from "../../core/kind/gauge.ts";
import type { Gauge, GaugeSide } from "../../gen/types.ts";
import { h } from "../dom.ts";

function dial<K extends "div" | "span">(tag: K, name: string, value: number | null | undefined, says: string, face: string): HTMLElementTagNameMap[K] {
  const d = h(tag, "gd", h("i", face));
  const f = gaugeFraction(value);
  if (f !== null) d.setAttribute("style", `--fraction:${f}`);
  for (const [k, v] of Object.entries(dialAttrs(name, value, says))) d.setAttribute(k, v);
  return d;
}

function side(s: GaugeSide): HTMLElement {
  const li = h("li", "", dial("span", s.label, s.value, sideReading(s), "gf as-gauge"), h("span", "gn", s.label), h("b", "", sideFigure(s)));
  if (s.sub) li.append(h("span", "m", s.sub));
  return li;
}

export function gauge(b: Gauge): HTMLElement {
  const main = dial("div", b.title, b.value, gaugeReading(b) ?? gaugeEmpty(b), "gf as-gauge primary");
  main.append(h("b", "b-gauge__value", gaugeNumber(b)));
  const m = h("div", "gm", main);
  const on = gaugeMark(b);
  const marks = b.marks ?? [];
  if (b.value == null) m.append(h("div", "ge", gaugeEmpty(b)));
  else if (marks.length) {
    const li = (x: (typeof marks)[number]) => {
      if (x !== on) return h("li", "", x.label);
      const e = h("li", "on", x.label);
      e.setAttribute("aria-current", "true");
      return e;
    };
    m.append(h("ol", "gk", ...marks.map(li)));
  }
  const body = h("div", "gb", m);
  if (b.sides?.length) body.append(h("ul", "gs", ...b.sides.map(side)));
  return h("div", "gg as-surface", h("div", "gt b-gauge__title as-title-label", b.title), body);
}
