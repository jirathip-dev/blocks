import type { ReactNode } from "react";
import type { Column, Table } from "../../src/core/index.ts";
import { arranged, banded, facets, type Layout, moved } from "../../src/core/kind/table.ts";
import { h } from "./h.ts";

const pinClass = { start: " pin-s", end: " pin-e" } as const;
/// A pinned column's class: ` pin-s` at the start, ` pin-e` at the end, else none.
export const pin = (c: Column) => (c.pin ? pinClass[c.pin] : "");

/// The header band row over `cols`, after the grip and tick columns when drawn; none without bands.
export function bands(b: Table, cols: Column[], handles: boolean, pick: boolean): ReactNode {
  const runs = banded(b, cols);
  if (!runs.length) return null;
  let at = 0;
  const ths = runs.map(([label, span], i) => {
    const run = cols.slice(at, (at += span));
    const cls = `${label === null ? "" : "band"}${run[0] && run.every((c) => c.pin === run[0]?.pin) ? pin(run[0]) : ""}`;
    return h("th", cls, { key: i, scope: "colgroup", colSpan: span }, label ?? "");
  });
  return h("tr", "tbbd", null, handles ? h("th", "tbg", null) : null, pick ? h("th", "tbc", null) : null, ...ths);
}

type Tick = (on: boolean, label: string, set: (on: boolean) => void, off?: boolean) => ReactNode;
type Press = (t: string, label: string, go: () => void, off: boolean) => ReactNode;

/// The columns panel: a tick to show each column and buttons to move it, in `l`'s order; `set` gets the new layout.
export function columnsPanel(b: Table, l: Layout, tick: Tick, press: Press, set: (l: Layout) => void): ReactNode {
  const all = arranged(b, l);
  const rows = all.map((x, i) => {
    const show = (on: boolean) => set({ ...l, hidden: on ? l.hidden.filter((id) => id !== x.id) : [...l.hidden, x.id] });
    const step = (by: number, t: string, said: string) => press(t, `Move ${x.label} ${said}`, () => set(moved(b, l, x.id, by)), i === 0 || i + by < 1 || i + by >= all.length);
    return h("div", "tbmr", { key: x.id }, h("label", "", null, tick(i === 0 || !l.hidden.includes(x.id), `Show ${x.label}`, show, i === 0), x.label), step(-1, "↑", "earlier"), step(1, "↓", "later"));
  });
  return h("div", "tbm", { role: "group", "aria-label": "Columns" }, ...rows);
}

/// A facet column's panel: a tick per value changing `on`, then `clear`.
export function facetPanel(b: Table, x: Column, on: Set<string>, tick: Tick, clear: ReactNode): ReactNode {
  const ticks = facets(b, x).map((value) => h("label", "", { key: value }, tick(on.has(value), `${x.label} ${value}`, (want) => void (want ? on.add(value) : on.delete(value))), value));
  return h("div", "tbm", { role: "group", "aria-label": `Filter ${x.label}` }, ...ticks, clear);
}
