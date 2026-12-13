import { arranged, banded, facets, type Layout, layoutOf, moved, readLayout } from "../core/kind/table.ts";
import { word } from "../core/text.ts";
import type { Ctx } from "./ctx.ts";
import type { Column, Table } from "../gen/types.ts";
import { el, h } from "./dom.ts";

const pinClass = { start: " pin-s", end: " pin-e" } as const;
/// A pinned column's class: ` pin-s` at the start, ` pin-e` at the end, else none.
export const pin = (c: Column) => (c.pin ? pinClass[c.pin] : "");

const tick = (on: boolean, label: string, set: (on: boolean) => void, off = false) => {
  const i = Object.assign(el("input"), { type: "checkbox", checked: on, disabled: off });
  i.setAttribute("aria-label", label);
  i.onclick = (e) => (e.stopPropagation(), set(i.checked));
  return i;
};

/// The header band row over `cols` after `lead` empty cells (`tbg`, `tbc`); none without bands.
export function bands(b: Table, cols: Column[], lead: string[]): HTMLElement[] {
  const runs = banded(b, cols);
  if (!runs.length) return [];
  const out = h("tr", "tbbd", ...lead.map((c) => el("th", c)));
  let at = 0;
  for (const [label, span] of runs) {
    const run = cols.slice(at, (at += span));
    const th = h("th", `${label === null ? "" : "band"}${run[0] && run.every((c) => c.pin === run[0]?.pin) ? pin(run[0]) : ""}`, label ?? "");
    th.scope = "colgroup";
    th.colSpan = span;
    out.append(th);
  }
  return [out];
}

/// The columns panel: a tick to show each column and buttons to move it, in `l`'s order; `set` gets the new layout.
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
