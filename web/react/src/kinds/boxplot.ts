import { useContext, useState } from "react";
import type { Boxplot, PlotBox } from "../../../src/core/index.ts";
import { axis, colour, decimals, grid, readings, says, ticks } from "../../../src/core/kind/boxplot.ts";
import { Cx } from "../act.ts";
import { sends, type V } from "../draw.ts";
import { h } from "../h.ts";

const num = (x: number) => String(Math.round(x * 100) / 100 + 0);
const mark = (cls: string, style: Record<string, string> | null) => h("i", cls, style ? { style } : null);

function readout(p: Boxplot, x: PlotBox | undefined) {
  if (!x) {
    const key = (cls: string, t: string) => h("span", "", null, mark(`bxk ${cls}`, null), t);
    return h("div", "chl bxl", null, key("kr", "min to max"), key("kb", "Q1 to Q3"), key("km", "median"), key("ko", "outlier"));
  }
  return h("div", "chl bxl", null, h("span", "chx", null, mark("chk", { "--k": colour(x.tone) }), x.name), ...readings(p, x).map(([k, v]) => h("span", "", null, k, h("b", "", null, v))));
}

function plot(p: Boxplot, at: number, ax: [number, number, number], pick: (i: number) => void) {
  const [lo, hi, step] = ax, ts = ticks(ax);
  const n = p.boxes.length, top = (v: number) => `${num(((hi - v) / (hi - lo)) * 100)}%`, up = (v: number) => `${num(((v - lo) / (hi - lo)) * 100)}%`;
  const td = decimals(step), mid = (i: number) => `${num(((i + 0.5) / n) * 100)}%`;
  const ya = h("div", "chy", null, ...ts.map((v) => h("span", "", { style: { top: top(v) } }, v.toFixed(td))));
  const box = (x: PlotBox, i: number) =>
    h(
      "div",
      "bx",
      { style: { left: mid(i), "--k": colour(x.tone) }, "aria-hidden": "true" },
      mark("w", { top: top(x.max), bottom: up(x.min) }),
      mark("q", { top: top(x.q3), bottom: up(x.q1) }),
      mark("m", { top: top(x.median) }),
      x.max !== x.q3 ? mark("cap", { top: top(x.max) }) : null,
      x.min !== x.q1 ? mark("cap", { top: top(x.min) }) : null,
      ...(x.outliers ?? []).map((o) => mark("o", { top: top(o) })),
    );
  const a = sends(p.tap);
  const tap = (x: PlotBox, i: number) =>
    h("button", "chc", { type: "button", style: { left: `${num((i / n) * 100)}%`, width: `${num(100 / n)}%` }, "aria-label": says(p, x), "aria-pressed": i === at ? "true" : undefined, "data-action": a, onClick: () => pick(i) });
  const pl = h("div", "chp", null, ...ts.map((v, i) => mark(i === 0 ? "bxg base" : "bxg", { top: top(v) })), at >= 0 ? mark("chb bxb", { left: mid(at) }) : null, ...p.boxes.map(box), ...p.boxes.map(tap));
  const wide = Math.max(1, Math.ceil(n / 12)), phone = Math.max(1, Math.ceil(n / 8));
  const cls = (i: number) => [i % wide === 0 ? "w" : "", i % phone === 0 ? "p" : "", i === at ? "sel" : ""].filter(Boolean).join(" ");
  const xa = h("div", "chx2 bxx", null, ...p.boxes.map((x, i) => h("span", cls(i), { style: { left: mid(i) } }, x.name)));
  return [ya, pl, xa];
}

function table(p: Boxplot) {
  const [head = [], ...rows] = grid(p);
  const row = (t: "th" | "td", cells: string[]) => h("tr", "", null, ...cells.map((c) => h(t, "", null, c)));
  return h("details", "", null, h("summary", "", null, "Table"), h("div", "tw", null, h("table", "", null, h("tbody", "", null, row("th", head), ...rows.map((r) => row("td", r))))));
}

export function boxplot({ b, hooks }: V<Boxplot>) {
  const cx = useContext(Cx);
  const [mine, setMine] = useState({ b, selected: b.selected });
  const selected = mine.b === b ? mine.selected : b.selected;
  const n = b.boxes.length;
  const at = b.boxes.findIndex((x) => x.name === selected);
  const pick = (i: number) => {
    const x = b.boxes[i]?.name ?? "";
    setMine({ b, selected: x });
    const a = sends(b.tap);
    if (a) void cx.act({ action: a, block: b.id, values: { ...b.tap?.values, x } });
  };
  const ax = axis(b);
  const style = { "--n": Math.max(n, 1), "--sw": Math.max(1, Math.ceil(n / 12)), "--sp": Math.max(1, Math.ceil(n / 8)) };
  const body = ax ? plot(b, at, ax, pick) : [h("div", "chy", null), h("div", "chp", null, h("div", "che", null, b.empty ?? "No data yet")), h("div", "chx2 bxx", null)];
  const g = h("div", "chg", { style }, h("div", "bxa", null, b.axis + (b.unit ? ` (${b.unit})` : "")), ...body);
  return h("div", "card chart bxp as-surface", hooks, h("div", "cht", null, b.title), readout(b, b.boxes[at]), g, table(b));
}
