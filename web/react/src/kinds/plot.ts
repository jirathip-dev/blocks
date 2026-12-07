import type { Plot } from "../../../src/core/index.ts";
import { axisLabel, drawn, edgeOf, empty, type Frame, frame, path, type PlotDrawn, px } from "../../../src/core/kind/plot.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";
import { colour } from "./chart.ts";

const num = (x: number) => String(Math.floor(x * 100 + 0.5) / 100 + 0);
const pc = (f: number) => `${num(f * 100)}%`;
const across = (cls: string, y: string) => h("line", cls, { x1: "0", x2: "10000", y1: y, y2: y });

function grid(d: PlotDrawn, f: Frame) {
  const ys = d.yTicks.map((t) => across(Math.abs(t.at - d.y[0]) < 1e-9 ? "base" : "grid", px(f.yf(t.at))));
  const xs = d.xTicks
    .map((t) => f.xf(t.at))
    .filter((at) => at > 0.001 && at < 0.999)
    .map((at) => h("line", "grid", { x1: px(at), x2: px(at), y1: "0", y2: "10000" }));
  return [...ys, ...xs];
}

function marks(p: Plot, f: Frame) {
  const t = p.target;
  const [top, bottom] = t ? [f.yf(t.max), f.yf(t.min)] : [0, 0];
  const band = t ? [h("rect", "plb", { x: "0", width: "10000", y: px(top), height: px(Math.max(0, bottom - top)) }), across("plbe", px(top)), across("plbe", px(bottom))] : [];
  return [...band, p.peak ? across("peak", px(f.yf(p.peak.y))) : null];
}

const dots = (p: Plot, f: Frame) =>
  p.series.flatMap((s, i) => {
    const [x, y] = [s.x[s.x.length - 1], s.y[s.y.length - 1]];
    if (x === undefined || y === undefined || f.xf(x) < 0 || f.xf(x) > 1.0001) return [];
    return [h("i", "pld", { style: { left: pc(f.xf(x)), top: pc(f.yf(y)), ...colour(s.tone, i) } })];
  });

export function plot({ b, hooks }: V<Plot>) {
  const d = drawn(b);
  const f = frame(d);
  const key = (s: Plot["series"][number], i: number) => h("span", "", null, h("i", "plk", { style: colour(s.tone, i) }), s.name, d.last[i] ? h("b", "", null, d.last[i]) : null);
  const band = d.band !== null ? h("span", "", null, h("i", "plk band", null), "Target", h("b", "", null, d.band)) : null;
  const peak = b.peak ? h("span", "", null, h("i", "plk peak", null), h("b", "", null, b.peak.label)) : null;
  const ys = d.yTicks.map((t) => h("span", "", { style: { top: pc(f.yf(t.at)) } }, t.text));
  const xs = d.xTicks.map((t) => {
    const at = f.xf(t.at);
    return h("span", [edgeOf(at), t.odd ? "odd" : ""].filter(Boolean).join(" "), { style: { left: pc(at) } }, t.text);
  });
  const paths = b.series.map((s, i) => h("path", "s", { d: path(b, d, f, i), style: colour(s.tone, i) }));
  const svg = h("svg", "", { viewBox: "0 0 10000 10000", preserveAspectRatio: "none", "aria-hidden": "true" }, h("g", "plgr", null, ...grid(d, f)), ...marks(b, f), ...paths);
  const none = empty(b) ? h("div", "ple", null, h("span", "", null, b.empty ?? "No data yet")) : null;
  const xl = axisLabel(b.x);
  const g = h(
    "div",
    "plg",
    null,
    h("div", "plu", null, h("span", "", null, axisLabel(b.y))),
    h("div", "ply", null, ...ys),
    h("div", "plp", null, svg, ...dots(b, f), none),
    h("div", "plx", null, ...xs),
    xl ? h("div", "plu x", null, h("span", "", null, xl)) : null,
  );
  return h("div", "card plot as-surface", hooks, h("div", "plt", null, b.title), h("div", "pll", null, ...b.series.map(key), band, peak), g);
}
