import { arranged, banded, DENSITIES, facets, type Layout, layoutOf, moved, pinEdges, readLayout } from "../core/kind/table.ts";
import { word } from "../core/text.ts";
import type { Ctx } from "./ctx.ts";
import type { Column, Table, TableDensity } from "../gen/types.ts";
import { autoFitResize, bandPin, colWidthValue, keyResize, RESIZE_BOUNDS, startResize } from "../pin.ts";
import { btn, el, h } from "./dom.ts";

const tick = (on: boolean, label: string, set: (on: boolean) => void, off = false) => {
  const i = Object.assign(el("input"), { type: "checkbox", checked: on, disabled: off });
  i.setAttribute("aria-label", label);
  i.onclick = (e) => (e.stopPropagation(), set(i.checked));
  return i;
};

/// The `<colgroup>` matching `lead` utility columns and `cols` widths.
export function colgroup(cols: Column[], lead: number, widths: Record<string, number>): HTMLElement {
  const cg = el("colgroup");
  for (let i = 0; i < lead; i += 1) cg.append(el("col"));
  for (const x of cols) {
    const col = el("col");
    const px = widths[x.id];
    if (px !== undefined) col.style.width = `${px}px`;
    else if (x.width) col.style.width = `${x.width}ch`;
    cg.append(col);
  }
  return cg;
}

/// An interactive column resize handle for header `x`.
export function resizeHandle(x: Column, currentPx: number | undefined, commit: (px: number | null) => void): HTMLElement {
  const val = colWidthValue(x, currentPx);
  const d = el("div", "tbrs");
  d.setAttribute("role", "separator");
  d.setAttribute("aria-orientation", "vertical");
  d.tabIndex = 0;
  d.setAttribute("aria-label", `Resize ${x.label} column`);
  d.setAttribute("aria-valuemin", RESIZE_BOUNDS.min);
  d.setAttribute("aria-valuemax", RESIZE_BOUNDS.max);
  d.setAttribute("aria-valuenow", String(val));
  d.setAttribute("aria-valuetext", `${val} px`);
  d.onclick = (e) => e.stopPropagation();
  d.onpointerdown = (e) => startResize(e, d, currentPx ?? null, x.width ?? undefined, commit);
  d.ondblclick = (e) => {
    e.stopPropagation();
    const th = d.closest("th");
    const t = th?.closest("table");
    if (th instanceof HTMLTableCellElement && t instanceof HTMLTableElement) autoFitResize(t, th, currentPx ?? null, commit);
  };
  d.onkeydown = (e) => keyResize(e, d, currentPx ?? null, commit);
  return d;
}

/// The header band row over `cols` after `lead` empty cells (`tbg`, `tbc`); none without bands.
export function bands(b: Table, cols: Column[], lead: string[]): HTMLElement[] {
  const runs = banded(b, cols);
  if (!runs.length) return [];
  const edges = pinEdges(cols);
  const out = h("tr", "tbbd", ...lead.map((c) => el("th", c)));
  let at = 0;
  for (const [label, span] of runs) {
    const run = cols.slice(at, (at += span));
    const th = h("th", `${label === null ? "" : "band"}${bandPin(run, edges)}`, label ?? "");
    th.scope = "colgroup";
    th.colSpan = span;
    out.append(th);
  }
  return [out];
}

/// The columns panel: a tick to show each column, move buttons, and reset widths when resized.
export function columnsPanel(b: Table, l: Layout, set: (l: Layout) => void): HTMLElement {
  const m = el("div", "tbm");
  m.setAttribute("role", "group");
  m.setAttribute("aria-label", "Columns");
  const all = arranged(b, l);
  all.forEach((x, i) => {
    const k = tick(i === 0 || !l.hidden.includes(x.id), `Show ${x.label}`, (on) => set({ ...l, hidden: on ? l.hidden.filter((id) => id !== x.id) : [...l.hidden, x.id] }), i === 0);
    const step = (by: number, t: string, said: string) => {
      const e = Object.assign(h("button", "", t), { type: "button", disabled: i === 0 || i + by < 1 || i + by >= all.length });
      e.setAttribute("aria-label", `Move ${x.label} ${said}`);
      e.onclick = () => set(moved(b, l, x.id, by));
      return e;
    };
    m.append(h("div", "tbmr", h("label", "", k, x.label), step(-1, "↑", "earlier"), step(1, "↓", "later")));
  });
  if (l.widths && Object.keys(l.widths).length) {
    const reset = btn("reset widths");
    reset.onclick = () => {
      const { widths: _, ...rest } = l;
      set(rest);
    };
    m.append(reset);
  }
  return m;
}

/// The row density panel: three radio choices (`Compact`, `Default`, `Comfortable`) with Escape to close.
export function densityPanel(now: TableDensity, pick: (d: TableDensity) => void, close: () => void): HTMLElement {
  const m = el("div", "tbm");
  m.setAttribute("role", "radiogroup");
  m.setAttribute("aria-label", "Row density");
  m.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };
  for (const [value, label] of DENSITIES) {
    const b = Object.assign(h("button", "tbmd", label), { type: "button" });
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(value === now));
    b.onclick = () => pick(value);
    m.append(b);
  }
  return m;
}

/// A facet column's panel: a tick per value changing `on`, and clear once one is ticked; `done` redraws.
export function facetPanel(b: Table, x: Column, on: Set<string>, done: () => void, lang?: string | null): HTMLElement {
  const m = el("div", "tbm");
  m.setAttribute("role", "group");
  m.setAttribute("aria-label", `Filter ${x.label}`);
  for (const value of facets(b, x)) m.append(h("label", "", tick(on.has(value), `${x.label} ${value}`, (want) => (want ? on.add(value) : on.delete(value), done())), value));
  if (on.size) m.append(Object.assign(h("button", "", h("span", "", word(lang, "clear"))), { type: "button", onclick: () => (on.clear(), done()) }));
  return m;
}

const keyOf = (b: Table, c: Ctx) => `b:table:${c.screen}:${b.id}`;

/// The column layout kept in `c.store` for `b`, else `b`'s own.
export const kept = (b: Table, c: Ctx): Layout => (b.id ? readLayout(c.store.get(keyOf(b, c))) : null) ?? layoutOf(b);

/// Keeps `l` in `c.store` for `b`; a table with no id keeps nothing.
export const keep = (b: Table, c: Ctx, l: Layout) => void (b.id && c.store.put(keyOf(b, c), JSON.stringify(l)));
