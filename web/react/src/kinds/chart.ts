import { createElement, type KeyboardEvent, type PointerEvent as Down, type ReactNode, useContext, useRef, useState } from "react";
import type { Chart, Named, PointMove, Series, Tone } from "../../../src/core/index.ts";
import { at, axis, chart as rules, guides, H, isEmpty, isLine, label, pickOf, type PointGrab, readout, rects, shown, type Slice, slices, stepOf, th, tint, toggled, trace, value, yTicks } from "../../../src/core/kind/chart.ts";
import { type Driven, gestured, type Held, held } from "../../../src/gesture.ts";
import { Cx } from "../act.ts";
import { sends, type V } from "../draw.ts";
import { h } from "../h.ts";
import { boxplot } from "./boxplot.ts";
import { heat } from "./heat.ts";
import { plot } from "./plot.ts";

type Drag = { si: number; i: number; m: PointMove };

const num = (x: number) => String(Math.round(x * 100) / 100 + 0);
const pc = (x: number) => `${num(x)}%`;

/// A series' colour as the HTML renderer's `colour`, as a style.
export const colour = (tone: Tone | null | undefined, i: number) => ({ "--k": tint(tone, i) });

const top = (v: number, lo: number, hi: number) => (1 - (v - lo) / (hi - lo)) * 100;
const pct = (share: number) => `${Math.round(share).toFixed(0)}%`;
const isMove = (v: unknown): v is PointMove => typeof v === "object" && v !== null && "y" in v && typeof v.y === "number";
const withY = (c: Named, si: number, i: number, y: number): Named => ({ ...c, series: c.series.map((o, k) => (k === si ? { ...o, values: o.values.map((v, j) => (j === i ? y : v)) } : o)) });

function svg(c: Named, lo: number, hi: number) {
  const n = c.x.length, w = num(n * 10);
  const { grid, base } = guides(lo, hi);
  const line = (cls: string, at: number) => h("line", cls, { x1: "0", x2: w, y1: num(at), y2: num(at) });
  const bars = rects(c, lo, hi).map((r) => h("rect", "s", { x: num(r.x), width: num(r.width), y: num(r.y), height: num(r.height), style: colour(r.tone, r.si) }));
  const paths = c.series.flatMap((s, si) => (isLine(c, s) ? [h("path", `s${s.dash === true ? " dash" : ""}`, { d: trace(c, s, lo, hi), style: colour(s.tone, si) })] : []));
  return h("svg", "", { viewBox: `0 0 ${w} ${num(H)}`, preserveAspectRatio: "none", "aria-hidden": "true" }, ...grid.map((y) => line("grid", y)), ...bars, line("base", base), ...paths);
}

const key = (c: Named, s: Series, si: number) => h("i", `chk${isLine(c, s) ? " chkl" : ""}${s.dash === true ? " chkd" : ""}`, { style: colour(s.tone, si) });

function legend(c: Named, i: number | null, drag: { si: number; b: string; em: string | null } | null) {
  const x = i === null ? undefined : c.x[i];
  const item = (s: Series, si: number) => {
    const own = drag?.si === si ? drag : null;
    const b = i !== null ? h("b", "", null, own ? own.b : value(at(s, i), c)) : null;
    return h("span", "", null, key(c, s, si), s.name, b, own?.em ? h("em", "chq-d", null, own.em) : null);
  };
  return h("div", "chl", null, x !== undefined ? h("span", "chx", null, label(c, x, true)) : null, ...c.series.map(item));
}

function float(c: Named, i: number) {
  const x = c.x[i], n = c.x.length, before = i < n / 2;
  if (x === undefined || c.series.length < 2) return null;
  const rows = c.series.map((s, si) => h("span", "", null, key(c, s, si), s.name, h("b", "", null, value(at(s, i), c))));
  return h("div", "chtip", { "aria-hidden": "true", style: before ? { left: pc(((i + 1) / n) * 100) } : { right: pc(((n - i) / n) * 100) } }, h("b", "", null, label(c, x, true)), ...rows);
}

function table(c: Named, head: string[], rows: string[][]) {
  const tr = (r: string[], t: string) => h("tr", "", null, ...r.map((x) => h(t, "", null, x)));
  return h("details", "", null, h("summary", "", null, th(c) ? "ตาราง" : "Table"), h("div", "tw", null, h("table", "", null, h("tbody", "", null, tr(head, "th"), ...rows.map((r) => tr(r, "td"))))));
}


type Draw = { c: Named; over: number | null; hover: (i: number | null) => void; drag: Drag | null; tap: (cls: string, attrs: Record<string, unknown>, x: string, i: number, ...kids: ReactNode[]) => ReactNode; point: (si: number, i: number) => Record<string, unknown> };

function donut({ c, over, hover, tap }: Draw) {
  const parts = slices(c);
  const total = parts.reduce((a, p) => a + p.v, 0);
  const share = (v: number) => (total > 0 ? (v / total) * 100 : 0);
  const sel = parts.find((p) => p.name === c.selected);
  let off = 0;
  const arcs = parts.map((p, i) => {
    const len = share(p.v);
    const arc = h("circle", [sel === p ? "sel" : "", sel !== p && over === i ? "on" : ""].join(""), { onMouseEnter: () => hover(i), onMouseLeave: () => hover(null), cx: "50", cy: "50", r: "40", pathLength: "100", strokeDasharray: `${num(Math.max(0, len - 0.8))} ${num(100 - len + 0.8)}`, strokeDashoffset: num(-off), style: colour(p.tone, i) });
    off += len;
    return arc;
  });
  const sum = th(c) ? "รวม" : "Total";
  const shown = (over === null ? undefined : parts[over]) ?? sel;
  const mid = h("div", "mid", null, h("b", "", null, value(shown ? shown.v : total, c)), h("span", "", null, shown ? shown.name : sum));
  const ring = h("div", "ring", null, h("svg", "", { viewBox: "0 0 100 100", "aria-hidden": "true" }, ...arcs), mid);
  const row = (p: Slice, i: number) =>
    tap(sel === p ? "chr sel" : "chr", { "aria-label": `${p.name}: ${value(p.v, c)}, ${pct(share(p.v))}` }, p.name, i, h("i", "chk", { style: colour(p.tone, i) }), h("span", "nm", null, p.name), h("b", "", null, value(p.v, c)), h("i", "pc", null, pct(share(p.v))));
  const rows = parts.map((p) => [p.name, value(p.v, c), pct(share(p.v))]);
  return [h("div", "chn", null, ring, h("div", "rows", null, ...parts.map(row))), table(c, ["", c.series[0]?.name ?? "", "%"], rows)];
}

function bars({ c, over, drag, tap, point }: Draw) {
  const n = c.x.length, empty = isEmpty(c), picked = pickOf(c);
  const [lo, hi] = axis(c);
  const s = drag ? c.series[drag.si] : undefined;
  const start = drag && s ? at(s, drag.i) : undefined;
  const moving = drag && s && start !== undefined && drag.m.y !== start ? { ...drag, s, start } : null;
  const shownC = drag ? withY(c, drag.si, drag.i, drag.m.y) : c;
  const delta = moving ? `${moving.m.y - moving.start > 0 ? "+" : "−"}${shown(c, moving.s, Math.abs(moving.m.y - moving.start))} from ${shown(c, moving.s, moving.start)}` : null;
  const lg = legend(shownC, drag ? drag.i : readout(c, over), moving ? { si: moving.si, b: shown(c, moving.s, moving.m.y), em: delta } : null);
  const ys = yTicks(lo, hi).map(([t, v]) => h("span", "", { style: { top: pc(100 - t * 100) } }, empty ? "" : value(v, c)));
  const tip = moving ? h("span", "chq-t", { style: { top: pc(top(moving.m.y, lo, hi)) } }, shown(c, moving.s, moving.m.y)) : null;
  const band = (i: number) => ({ left: pc((i / n) * 100), width: pc(100 / n) });
  const dots = c.series.flatMap((s, si) => {
    const v = picked === null || !isLine(c, s) ? undefined : at(s, picked);
    if (picked === null || v === undefined) return [];
    return [h("i", "chd", { style: { left: pc(((picked + 0.5) / n) * 100), top: pc(((H - ((v - lo) / (hi - lo)) * H) / H) * 100), ...colour(s.tone, si) } })];
  });
  const cols = empty
    ? [h("div", "che", null, c.empty ?? "No data yet")]
    : c.x.map((x, i) => {
        const name = `${label(c, x, true)}: ${c.series.map((s) => `${s.name} ${value(at(s, i), c)}`).join(", ")}`;
        return tap("chc", { style: band(i), "aria-label": name, "aria-pressed": picked === i ? "true" : undefined }, x, i);
      });
  const points = c.series.flatMap((s, si) =>
    s.values.flatMap((v, i) => {
      const x = c.x[i];
      if (x === undefined || !rules.word(c, { series: s.name, at: x })) return [];
      const y = drag?.si === si && drag.i === i ? drag.m.y : v;
      const guide = moving?.si === si && moving.i === i ? h("i", "chq-g", { style: { left: pc(((i + 0.5) / n) * 100), top: pc(top(moving.start, lo, hi)) } }) : null;
      const name = `${s.name}, ${label(c, x, true)}: ${shown(c, s, v)}`;
      const q = h("span", "chq", { role: "button", "data-si": si, "data-i": i, "aria-roledescription": "editable point", "aria-label": name, tabIndex: -1, style: { ...band(i), top: pc(top(y, lo, hi)), ...colour(s.tone, si) }, ...point(si, i) });
      return [h("span", "chqw", { key: `${si}:${i}:${v}` }, guide, q)];
    }),
  );
  const wide = Math.max(1, Math.ceil(n / 12)), phone = Math.max(1, Math.ceil(n / 6));
  const xs = c.x.map((x, i) => h("span", [i % wide === 0 ? "w" : "", i % phone === 0 ? "p" : "", picked === i ? "sel" : ""].filter(Boolean).join(" "), { style: { left: pc(((i + 0.5) / n) * 100) } }, label(c, x, false)));
  const plot = h("div", "chp", null, picked !== null ? h("i", "chb", { style: band(picked) }) : null, svg(shownC, lo, hi), ...dots, ...cols, ...points, over !== null && !drag ? float(c, over) : null);
  const rows = c.x.map((x, i) => [label(c, x, true), ...c.series.map((s) => value(at(s, i), c))]);
  return [lg, h("div", "chg", null, h("div", "chy", null, ...ys, tip), plot, h("div", "chx2", null, ...xs)), table(c, ["", ...c.series.map((s) => s.name)], rows)];
}

function named({ b, hooks }: V<Named>) {
  const cx = useContext(Cx);
  const [mine, setMine] = useState<{ b: Named; selected: string | null; over: number | null; drag: Drag | null }>({ b, selected: b.selected ?? null, over: null, drag: null });
  const st = mine.b === b ? mine : { b, selected: b.selected ?? null, over: null, drag: null };
  const set = (o: Partial<typeof st>) => setMine((m) => ({ ...(m.b === b ? m : { b, selected: b.selected ?? null, over: null, drag: null }), ...o }));
  const root = useRef<HTMLDivElement | null>(null);
  const keep = useRef(new Map<string, Held>());
  const wired = useRef(new WeakSet<Element>());
  const dragged = useRef(false);
  const c: Named = { ...b, selected: st.selected };
  const driven: Driven = { act: (a) => cx.act(a), held: keep.current };
  const item = (s: Series, x: string) => `${s.name}\n${x}`;
  const kept = c.series.flatMap((s, si) => c.x.flatMap((x, i) => {
    const out = held(driven, { block: b, rules, grab: { series: s.name, at: x }, item: item(s, x) });
    return isMove(out) ? [{ si, i, m: out }] : [];
  }))[0];
  const drag = st.drag ?? kept ?? null;
  const tap = (cls: string, attrs: Record<string, unknown>, x: string, i: number, ...kids: ReactNode[]) => {
    const go = () => {
      const selected = toggled(c, x);
      set({ selected });
      const a = sends(b.tap);
      if (a && selected !== null) void cx.act({ action: a, block: b.id, values: { ...b.tap?.values, x } });
    };
    const on = () => set({ over: i }), off = () => set({ over: null });
    return h("button", cls, { ...attrs, type: "button", "data-action": sends(b.tap), onClick: go, onMouseEnter: on, onMouseLeave: off, onFocus: on, onBlur: off }, ...kids);
  };
  const point = (si: number, i: number) => {
    const s = c.series[si], x = c.x[i], move = b.move;
    if (!s || x === undefined || !move) return {};
    const grab: PointGrab = { series: s.name, at: x };
    const [lo, hi] = axis(c);
    const first = c.series[si]?.values.findIndex((_, j) => c.x[j] !== undefined && rules.word(c, { series: s.name, at: c.x[j] ?? "" })) === i;
    const px = () => ((root.current?.querySelector<HTMLElement>(".chp")?.offsetHeight ?? H) * stepOf(c, s)) / (hi - lo);
    const show = (m: PointMove | null) => {
      dragged.current ||= m !== null;
      set({ drag: m ? { si, i, m } : null });
    };
    const ref = (e: HTMLElement | null) => {
      if (!e || wired.current.has(e)) return;
      wired.current.add(e);
      gestured(e, driven, { block: b, gesture: move, rules, grab, item: item(s, x), reach: (_, dy) => ({ steps: Math.round(-dy / px()) }), show });
    };
    const click = () => {
      if (!dragged.current) root.current?.querySelectorAll<HTMLElement>(".chc")[i]?.click();
    };
    return { ref, tabIndex: first ? 0 : -1, onPointerDown: () => (dragged.current = false), onClick: click };
  };
  const d: Draw = { c, over: st.over, hover: (over) => set({ over }), drag, tap, point };
  const body = c.chart === "donut" ? donut(d) : bars(d);
  return h("div", "card chart as-surface", { ...hooks, ref: root, onPointerDownCapture: rove, onKeyDown: roam }, h("div", "cht", null, c.title), ...body);
}

const chq = (t: EventTarget | null) => (t instanceof HTMLElement && t.classList.contains("chq") ? t : null);
const centre = (q: Element) => {
  const r = q.getBoundingClientRect();
  return r.top + r.height / 2;
};

function rove(e: Down<HTMLDivElement>) {
  const q = chq(e.target);
  const near = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(`.chq[data-i="${q?.dataset["i"] ?? ""}"]`)).sort((a, b) => Math.abs(centre(a) - e.clientY) - Math.abs(centre(b) - e.clientY))[0];
  if (!q || !near || near === q || !e.isTrusted) return;
  e.stopPropagation();
  near.dispatchEvent(new PointerEvent("pointerdown", e.nativeEvent));
}

const steps = new Map([
  ["ArrowLeft", -1],
  ["ArrowRight", 1],
]);

function roam(e: KeyboardEvent<HTMLDivElement>) {
  const by = steps.get(e.key);
  const q = chq(e.target);
  if (!q || by === undefined || e.defaultPrevented) return;
  const all = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(`.chq[data-si="${q.dataset["si"] ?? ""}"]`));
  const next = all[all.indexOf(q) + by];
  if (!next) return;
  all.forEach((x) => (x.tabIndex = x === next ? 0 : -1));
  next.focus();
  e.preventDefault();
}

export function chart({ b, hooks }: V<Chart>) {
  if (b.chart === "plot") return createElement(plot, { b, hooks });
  if (b.chart === "box") return createElement(boxplot, { b, hooks });
  return b.chart === "heat" ? createElement(heat, { b, hooks }) : createElement(named, { b, hooks });
}
