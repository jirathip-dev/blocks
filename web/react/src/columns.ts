import type { KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from "react";
import type { Column, Table, TableDensity } from "../../src/core/index.ts";
import { arranged, banded, DENSITIES, facets, type Layout, moved, pinEdges } from "../../src/core/kind/table.ts";
import { autoFitResize, bandPin, colWidthCss, colWidthValue, keyResize, RESIZE_BOUNDS, startResize } from "../../src/pin.ts";
import { btn } from "./draw.ts";
import { h } from "./h.ts";

/// The `<colgroup>` matching `lead` utility columns and `cols` widths.
export function colgroup(cols: Column[], lead: number, widths: Record<string, number>): ReactNode {
  const pre = Array.from({ length: lead }, (_, i) => h("col", "", { key: `p${i}` }));
  const items = cols.map((x) => {
    const width = colWidthCss(widths[x.id], x.width);
    return h("col", "", { key: x.id, style: width ? { width } : undefined });
  });
  return h("colgroup", "", null, ...pre, ...items);
}

/// An interactive column resize handle for header `x`.
export function resizeHandle(x: Column, currentPx: number | undefined, commit: (px: number | null) => void): ReactNode {
  const val = colWidthValue(x, currentPx);
  return h("div", "tbrs", {
    key: "rs",
    role: "separator",
    "aria-orientation": "vertical",
    tabIndex: 0,
    "aria-label": `Resize ${x.label} column`,
    "aria-valuemin": RESIZE_BOUNDS.min,
    "aria-valuemax": RESIZE_BOUNDS.max,
    "aria-valuenow": String(val),
    "aria-valuetext": `${val} px`,
    onClick: (e: MouseEvent) => e.stopPropagation(),
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => startResize(e.nativeEvent, e.currentTarget, currentPx ?? null, x.width ?? undefined, commit),
    onDoubleClick: (e: MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      const th = e.currentTarget.closest("th");
      const t = th?.closest("table");
      if (th instanceof HTMLTableCellElement && t instanceof HTMLTableElement) autoFitResize(t, th, currentPx ?? null, commit);
    },
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => keyResize(e.nativeEvent, e.currentTarget, currentPx ?? null, commit),
  });
}

/// The header band row over `cols`, after the grip and tick columns when drawn; none without bands.
export function bands(b: Table, cols: Column[], handles: boolean, pick: boolean): ReactNode {
  const runs = banded(b, cols);
  if (!runs.length) return null;
  const edges = pinEdges(cols);
  let at = 0;
  const ths = runs.map(([label, span], i) => {
    const run = cols.slice(at, (at += span));
    const cls = `${label === null ? "" : "band"}${bandPin(run, edges)}`;
    return h("th", cls, { key: i, scope: "colgroup", colSpan: span }, label ?? "");
  });
  return h("tr", "tbbd", null, handles ? h("th", "tbg", null) : null, pick ? h("th", "tbc", null) : null, ...ths);
}

type Tick = (on: boolean, label: string, set: (on: boolean) => void, off?: boolean) => ReactNode;
type Press = (t: string, label: string, go: () => void, off: boolean) => ReactNode;

/// The columns panel: a tick to show each column, move buttons, and reset widths when resized.
export function columnsPanel(b: Table, l: Layout, tick: Tick, press: Press, set: (l: Layout) => void): ReactNode {
  const all = arranged(b, l);
  const rows = all.map((x, i) => {
    const show = (on: boolean) => set({ ...l, hidden: on ? l.hidden.filter((id) => id !== x.id) : [...l.hidden, x.id] });
    const step = (by: number, t: string, said: string) => press(t, `Move ${x.label} ${said}`, () => set(moved(b, l, x.id, by)), i === 0 || i + by < 1 || i + by >= all.length);
    return h("div", "tbmr", { key: x.id }, h("label", "", null, tick(i === 0 || !l.hidden.includes(x.id), `Show ${x.label}`, show, i === 0), x.label), step(-1, "↑", "earlier"), step(1, "↓", "later"));
  });
  const reset =
    l.widths && Object.keys(l.widths).length
      ? btn("reset widths", "", undefined, undefined, {
          key: "rw",
          onClick: () => {
            const { widths: _, ...rest } = l;
            set(rest);
          },
        })
      : null;
  return h("div", "tbm", { role: "group", "aria-label": "Columns" }, ...rows, reset);
}

/// The row density panel: three radio choices (`Compact`, `Default`, `Comfortable`) with Escape to close.
export function densityPanel(now: TableDensity, pick: (d: TableDensity) => void, close: () => void): ReactNode {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };
  const items = DENSITIES.map(([value, label]) =>
    h("button", "tbmd", { key: value, type: "button", role: "radio", "aria-checked": String(value === now), onClick: () => pick(value) }, label),
  );
  return h("div", "tbm", { role: "radiogroup", "aria-label": "Row density", onKeyDown }, ...items);
}

/// A facet column's panel: a tick per value changing `on`, then `clear`.
export function facetPanel(b: Table, x: Column, on: Set<string>, tick: Tick, clear: ReactNode): ReactNode {
  const ticks = facets(b, x).map((value) => h("label", "", { key: value }, tick(on.has(value), `${x.label} ${value}`, (want) => void (want ? on.add(value) : on.delete(value))), value));
  return h("div", "tbm", { role: "group", "aria-label": `Filter ${x.label}` }, ...ticks, clear);
}
