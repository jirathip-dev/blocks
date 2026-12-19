import type { Cell, Column, FilterClause, Table, TableDensity, TableRow, TableSort } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { emptyNode } from "../chrome.ts";
import { at, cellBadge, cellSub, cellValue, isAct, total, unit } from "../../core/table.ts";
import { word } from "../../core/text.ts";
import { along, atEnd as end, cellRole as role, densityOf, fillScope, grid as rules, itemsOf, laid, type Layout, named, pinEdges, roles, tone } from "../../core/kind/table.ts";
import { legacyFacets, liveTableRow, projectTableRows, saveTableFilters, syncTableFilters } from "../../core/kind/filter.ts";
import { bands, colgroup, columnsPanel, densityPanel, keep, kept, resizeHandle } from "../columns.ts";
import { tableFilterUi, wireTableSearch } from "../filter-bar.ts";
import { tableFrame } from "../../fade.ts";
import { details, opener } from "../table-detail.ts";
import { densityLabel, observePins, pin, type PinEdges } from "../../pin.ts";
import { Heights, type Span, viewHeight } from "../../virtual.ts";
import { frame, reveal, spanOf, windowPort, windowRows } from "../table+window.ts";
import { applyFill, edited, type Fill, gestured, held, ticked, tryFillKey } from "../../gesture.ts";
import { options } from "../menu.ts";
import { paged } from "../more.ts";
import { actBtn, activeResize, attachFill, box, cell, fillBar, fillButton, groupHead, isEdit, isIds, kids, pk, type Pos, press, restoreTableFocus, sheetVal, shown, slide, sync, syncTableBox, withTone, wrapCell } from "../table-cell.ts";

type St = { sort: TableSort | null; q: string; hidden: Set<string>; order: string[]; density?: TableDensity | undefined; widths: Record<string, number>; filters: FilterClause[]; fSeen: string; qTimer?: ReturnType<typeof setTimeout>; sel: Set<string>; menu: string; seen: Map<string, string>; changed: Set<string>; fresh: Set<string>; cur: Pos | null; typed: (Pos & { value: Cell }) | null; fill: Fill | null; no: string; sheet: string; top: number; view: number; hs: Heights };
const FORMAT: Record<string, string> = { csv: "CSV", xlsx: "Excel" };
const states = new Map<string, St>();
export type View = { b: Table; c: Ctx; st: St; q: HTMLInputElement; box: HTMLElement; stopPins?: (() => void) | undefined; draw: () => void; win: Span | null; d: Shown | null };
export type Shown = { cols: Column[]; edges: PinEdges; role: string[]; rows: TableRow[]; items: TableRow[]; pick: boolean; sel: number; all: boolean; handles: boolean; ed: boolean };
const w = (v: View, k: string, vars?: Record<string, string | number>) => word(v.c.locale?.lang, k, vars);
const send = (v: View, action: string, values: unknown) => void v.c.act({ action, block: v.b.id, values });
const go = <E extends HTMLElement>(v: View, e: E, f: () => void): E => press(e, () => (f(), v.draw()));
const sent = (v: View, row: string, col: string) => {
  const c = held(v.c, { block: v.b, rules, grab: { row, column: col }, item: pk({ row, col }) });
  return isEdit(c) ? c.value : undefined;
};
const waits = (v: View, r: TableRow) => v.b.columns.some((x) => sent(v, r.id, x.id) !== undefined);
const sort = (v: View) => v.b.columns.find((x) => x.id === v.st.sort?.by);
const layout = (st: St): Layout => ({ hidden: [...st.hidden], order: st.order, ...(st.density ? { density: st.density } : {}), ...(Object.keys(st.widths).length ? { widths: st.widths } : {}) });
const saveLayout = (v: View, l: Layout) => ((v.st.hidden = new Set(l.hidden)), (v.st.order = l.order), (v.st.density = l.density), (v.st.widths = { ...l.widths }), keep(v.b, v.c, l), v.draw());
const setWidth = (v: View, id: string, px: number | null) => {
  const next = { ...v.st.widths };
  if (px === null) delete next[id];
  else next[id] = px;
  const { widths: _, ...base } = layout(v.st);
  saveLayout(v, Object.keys(next).length ? { ...base, widths: next } : base);
};
const narrowed = (st: St) => !!st.q || st.filters.length > 0;
const applyFilters = (v: View, next: FilterClause[]) => ((v.st.filters = next), saveTableFilters(v.b, v.c.store, v.c.screen, next), v.draw(), v.b.filters?.action && send(v, v.b.filters.action, { query: v.st.q, filters: next }));
const unfilter = (v: View) => (clearTimeout(v.st.qTimer), (v.st.q = v.q.value = ""), (v.st.filters = []), saveTableFilters(v.b, v.c.store, v.c.screen, []), v.b.filters?.action && send(v, v.b.filters.action, { query: "", filters: [] }));

function flip(v: View, p: Pos) {
  const { b, c, st } = v;
  const r = b.rows.find((r) => r.id === p.row);
  if (!b.edit || !r || sent(v, p.row, p.col) !== undefined) return;
  const show = (at: string) => (at === "refused" && (st.no = pk(p)), refresh(v));
  st.no = "";
  ticked(cellAt(v, p), c, { block: b, gesture: b.edit, rules, grab: { row: p.row, column: p.col }, item: pk(p), show }, String(cellValue(r.cells[p.col]) !== true));
  refresh(v);
}

function picker(v: View, p: Pos, into: HTMLElement, button = into) {
  const { b, c, st } = v;
  const x = b.columns.find((x) => x.id === p.col);
  const r = b.rows.find((r) => r.id === p.row);
  const g = b.edit;
  if (!g || !x || !r) return;
  const show = (at: string) => (at === "refused" && (st.no = pk(p)), refresh(v));
  const pick = (value: string) => ((st.no = ""), ticked(into, c, { block: b, gesture: g, rules, grab: { row: p.row, column: p.col }, item: pk(p), show }, value), refresh(v));
  options(`${b.id ?? ""}-${p.row}-${p.col}`, `${x.label}, ${named(b, r)}`, x.options ?? [], cellValue(r.cells[p.col]), pick, c, into, button);
}

function tick(v: View, on: boolean, label: string, set: (on: boolean) => void, mixed = false, cls = "") {
  const i = Object.assign(el("input"), { type: "checkbox", checked: on, indeterminate: mixed });
  i.setAttribute("aria-label", label);
  i.onclick = (e) => (e.stopPropagation(), set(i.checked), v.draw());
  return Object.assign(h("label", cls ? `tbtk ${cls}` : "tbtk", i), { onclick: (e: MouseEvent) => e.stopPropagation() });
}

const every = (v: View, d: Shown, cls = "") => tick(v, d.all, "Select all shown rows", (on) => (v.st.sel = new Set(on ? d.items.map((r) => r.id) : [])), d.sel > 0 && !d.all, cls);

function menu(v: View, name: string, label: string) {
  const m = go(v, btn(label), () => (v.st.menu = v.st.menu === name ? "" : name));
  return (m.setAttribute("aria-expanded", String(v.st.menu === name)), m);
}

function exporter(v: View, d: Shown, f: string) {
  const label = v.b.export?.length === 1 ? `${w(v, "export")} ${(FORMAT[f] ?? f).toLowerCase()}` : (FORMAT[f] ?? f);
  const values = () => ({ format: f, columns: d.cols.map((x) => x.id), sort: v.st.sort, q: v.st.q, facets: legacyFacets(v.st.filters), filters: v.st.filters, rows: [...v.st.sel] });
  return press(btn(label, "", undefined, "export"), () => send(v, "export", values()));
}

function sorter(v: View, d: Shown) {
  const s = el("select", "tbs");
  s.setAttribute("aria-label", w(v, "sortLabel"));
  const now = v.st.sort ? `${v.st.sort.by}:${v.st.sort.dir}` : "";
  const opt = (value: string, t: string) => s.append(Object.assign(el("option"), { value, textContent: t, selected: value === now }));
  opt("", w(v, "sortSent"));
  for (const x of d.cols) if (x.sort !== false) for (const dir of ["asc", "desc"]) opt(`${x.id}:${dir}`, w(v, "sortBy", { col: x.label.toLowerCase(), dir: dir === "asc" ? "↑" : "↓" }));
  s.onchange = () => {
    const [by, dir] = s.value.split(":");
    v.st.sort = by && (dir === "asc" || dir === "desc") ? { by, dir } : null;
    v.draw();
  };
  return s;
}

function count(v: View, d: Shown, n: number): string {
  if (!v.b.more) return narrowed(v.st) ? w(v, "rowsOf", { n: d.items.length, m: n }) : w(v, n === 1 ? "row1" : "rowsN", { n });
  return narrowed(v.st) ? `${d.items.length} of ${n} loaded` : `${n} loaded, more below${v.st.sort ? " · sorted among these" : ""}`;
}

function bar(v: View, d: Shown): HTMLElement[] {
  const { b, st } = v, n = b.rows.filter((r) => !r.group).length, dens = densityOf(b, st);
  if (!n && !b.title && !d.sel && !st.filters.length && !b.filters) return [];
  const ui = tableFilterUi(b, v.c, v.box, st.filters, st.q, d.sel, n, (next) => applyFilters(v, next), () => (unfilter(v), v.draw()));
  const out = el("div", "tbh");
  if (d.pick) out.append(every(v, d, "tbk"));
  if (d.sel) {
    out.append(h("b", "tbt", w(v, "selected", { n: d.sel })));
    for (const a of b.select?.actions ?? []) out.append(press(btn(a.label, a.bad ? "bad" : "", undefined, a.action), () => send(v, a.action, { rows: [...st.sel] })));
    out.append(h("span", "tbn", b.more ? `of ${n} loaded` : ""));
  } else out.append(...(b.title ? [h("b", "tbt", b.title)] : []), ...(b.hide?.includes("count") ? [] : [h("span", "tbn", count(v, d, n))]));
  if (b.reorder && !d.sel && (st.sort || narrowed(st))) out.append(h("span", "tbn", `${st.sort ? "sorted" : "filtered"}, so rows stay put`), go(v, btn(w(v, "asSent")), () => ((st.sort = null), unfilter(v))));
  if (n && !d.sel) {
    if (b.filter !== false) out.append(v.q);
    if (ui.inline) out.append(ui.inline);
    out.append(sorter(v, d));
    if (b.columns.length > 2 && !b.hide?.includes("columns")) out.append(menu(v, "columns", st.hidden.size ? w(v, "colsHidden", { n: st.hidden.size }) : w(v, "columns")));
    if (!b.hide?.includes("density")) out.append(menu(v, "density", densityLabel(dens, v.c.locale?.lang)));
  }
  const formats = n ? (b.export ?? []) : [];
  const [only] = formats;
  if (formats.length === 1 && only) out.append(exporter(v, d, only));
  else if (formats.length) out.append(menu(v, "export", w(v, "export")));
  if (d.sel) out.append(go(v, btn(w(v, "clear")), () => st.sel.clear()));
  const menus: HTMLElement[] = [];
  if (st.menu === "columns" && !d.sel && n && !b.hide?.includes("columns")) menus.push(columnsPanel(b, layout(st), (l: Layout) => saveLayout(v, l)));
  if (st.menu === "density" && !d.sel && n && !b.hide?.includes("density")) {
    const pick = (val: TableDensity) => ((st.menu = ""), saveLayout(v, { ...layout(st), density: val }));
    const close = () => ((st.menu = ""), v.draw(), Array.from(v.box.querySelectorAll<HTMLButtonElement>(".tbh button")).find((e) => e.textContent?.startsWith(w(v, "density")))?.focus());
    menus.push(densityPanel(dens, pick, close, v.c.locale?.lang));
  }
  const note = d.sel ? w(v, "exportSel", { n: d.sel }) : w(v, "exportAll", { n: d.items.length });
  if (st.menu === "export" && formats.length > 1) menus.push(h("div", "tbm", ...formats.map((f) => exporter(v, d, f)), h("p", "note", note)));
  return [out, ...(ui.strip ? [ui.strip] : []), ...menus];
}

function head(v: View, d: Shown): HTMLElement {
  const out = h("tr", "", ...(d.handles ? [el("th", "tbg")] : []), ...(d.pick ? [h("th", "tbc", every(v, d))] : []));
  for (const x of d.cols) {
    const on = v.st.sort?.by === x.id ? v.st.sort.dir : null;
    const u = unit(x);
    const label = [h("span", "", x.label), ...(u ? [h("span", "tbu", u)] : []), h("i", "", on === "asc" ? "↑" : on === "desc" ? "↓" : "")];
    const cycle = () => (v.st.sort = on === "desc" ? null : { by: x.id, dir: on === "asc" ? "desc" : "asc" });
    const inner = x.sort === false ? label : [go(v, Object.assign(h("button", "tsh", ...label), { type: "button" }), cycle)];
    const th = cell("th", x, "meta", [...inner, resizeHandle(x, v.st.widths[x.id], (px) => setWidth(v, x.id, px))], false, d.edges, v.st.widths[x.id]);
    th.scope = "col";
    if (on) th.setAttribute("aria-sort", on === "asc" ? "ascending" : "descending");
    const fs = v.b.edit ? fillScope(v.b, x) : null;
    if (fs) th.dataset["fill"] = fs;
    out.append(th);
  }
  return h("thead", "", ...bands(v.b, d.cols, [...(d.handles ? ["tbg"] : []), ...(d.pick ? ["tbc"] : [])]), out);
}

function grip(v: View, r: TableRow): HTMLElement {
  const td = el("td", "tbg"), g = v.b.reorder;
  if (!g || !rules.word(v.b, r.id)) return td;
  const hd = Object.assign(el("button", "b-hd"), { type: "button", textContent: "≡" });
  hd.setAttribute("aria-label", `Move ${named(v.b, r)}`);
  hd.dataset["act"] = g.action;
  td.append(hd);
  const reach = (_: number, dy: number) => Math.round(dy / (td.offsetHeight || 1));
  gestured(hd, v.c, { block: v.b, gesture: g, rules, grab: r.id, item: r.id, reach, show: (o) => slide(v.b, v.box, isIds(o) ? o : null, r.id) });
  return td;
}

function fold(v: View, r: TableRow): HTMLElement[] {
  const open = r.fold?.open;
  if (open === undefined) return [];
  const f = btn(open ? "▾" : "▸", "tbfd", undefined, "fold");
  f.setAttribute("aria-label", `${open ? "Collapse" : "Expand"} ${named(v.b, r)}`);
  f.setAttribute("aria-expanded", String(open));
  f.onclick = (e) => (e.stopPropagation(), void v.c.act({ action: "fold", block: v.b.id, values: { row: r.id, open: !open } }, f));
  return [f];
}

function group(v: View, d: Shown, i: number): HTMLElement {
  const r = d.rows[i] ?? { id: "", cells: {} }, items = itemsOf(d.rows, i);
  const tr = withTone(h("tr", `grp ${tone(r)}`.trim(), ...(d.handles ? [grip(v, r)] : []), ...(d.pick ? [el("td", "tbc")] : [])), "--t", r.tone);
  tr.dataset["id"] = r.id;
  if (r.head) return tr.append(groupHead(r.head, fold(v, r), items.length, d.cols.length)), tr;
  d.cols.forEach((x, j) => {
    if (j === 0 || r.cells[x.id] !== undefined) {
      const td = own(v, d, r, x, j, waits(v, r), j > 0);
      if (j === 0) td.prepend(...fold(v, r)), td.append(h("span", "tbgn", String(items.length)));
      return void tr.append(td);
    }
    const sub = x.total && x.total !== "count" ? total(x, items) : null;
    const td = cell("td", x, d.role[j] ?? "meta", sub ? [sub[1]] : [], !sub, d.edges, v.st.widths[x.id]);
    if (sub && role(v.b, x) === "app" && items.some((it) => waits(v, it))) td.classList.add("wait");
    tr.append(td);
  });
  return tr;
}

function sendFill(v: View, col: string, value: Cell, ids: string[]) {
  v.st.no = "";
  applyFill(v.b, v.c, col, value, ids, (p, at) => (at === "refused" && (v.st.no = pk(p)), refresh(v)), (p) => cellAt(v, p));
  refresh(v);
}

function own(v: View, d: Shown, r: TableRow, x: Column, i: number, wait: boolean, wrap = true): HTMLElement {
  const { b, st } = v;
  const c = at(r, x.id), t = shown(x, c), k = role(b, x), p = { row: r.id, col: x.id };
  const typed = k === "ed" && !r.fixed, kid = kids(b, r, x, typed, v.c), field = typed && x.kind !== "check", badge = cellBadge(c);
  const td = cell("td", x, d.role[i] ?? "meta", wrapCell(kid, field, badge, cellSub(c)), c === undefined && !typed, d.edges, st.widths[x.id], wrap && !field && !badge);
  if (x.width && c !== undefined) td.title = t;
  if (d.ed) (td.dataset["c"] = x.id), (td.tabIndex = st.cur && pk(st.cur) === pk(p) ? 0 : -1), td.setAttribute("aria-label", [x.label, named(b, r), ...(t ? [t] : [])].join(", "));
  if (typed && b.edit) td.dataset["act"] = b.edit.action;
  attachFill(td, d.ed && !r.group && typed, d.rows, { box: () => v.box, rows: () => shows(v).rows, b: () => v.b, row: r.id, col: x.id, show: (f) => ((st.fill = f), refresh(v)), send: (val, ids) => sendFill(v, x.id, val, ids) });
  if (k === "fx") td.setAttribute("aria-readonly", "true"), td.setAttribute("aria-description", "worked out");
  marks(v, td, r, x, k === "app" && wait);
  opener(b, r, x, i === 0, td, v.c);
  return td;
}

function marks(v: View, td: HTMLElement, r: TableRow, x: Column, wait: boolean): void {
  const out = sent(v, r.id, x.id) !== undefined, f = v.st.fill;
  if (out) td.setAttribute("aria-busy", "true");
  td.classList.toggle("sent", out);
  td.classList.toggle("wait", wait);
  td.classList.toggle("no", v.st.no === pk({ row: r.id, col: x.id }));
  td.classList.toggle("est", r.estimated?.includes(x.id) === true);
  td.classList.toggle("fill-src", f?.row === r.id && f.col === x.id);
  td.classList.toggle("fill", f?.col === x.id && f.rows.includes(r.id));
}

function item(v: View, d: Shown, r: TableRow): HTMLElement {
  const { b, st } = v;
  const tr = withTone(h("tr", [r.tap && !d.ed ? "tap" : "", st.changed.has(r.id) ? "chg" : "", st.fresh.has(r.id) ? "b-late" : "", st.sel.has(r.id) ? "sel" : "", tone(r)].filter(Boolean).join(" ")), "--t", r.tone);
  tr.dataset["id"] = r.id;
  if (r.tap && !d.ed) press(tr, () => v.c.tap(r.tap));
  if (d.handles) tr.append(grip(v, r));
  if (d.pick) tr.append(h("td", "tbc", tick(v, st.sel.has(r.id), `Select ${r.id}`, (on) => (on ? st.sel.add(r.id) : st.sel.delete(r.id)))));
  const wait = waits(v, r);
  d.cols.forEach((x, i) => tr.append(own(v, d, r, x, i, wait)));
  if (!d.ed) return tr;
  const more = go(v, Object.assign(h("button", "", "›"), { type: "button" }), () => (st.sheet = r.id));
  more.setAttribute("aria-label", `Edit ${named(b, r)}`);
  tr.append(h("td", "tbo", more));
  return tr;
}

export function body(v: View, d: Shown): HTMLElement {
  const { b, st } = v;
  const out = el("tbody");
  windowRows(v, d, out, (i, r) => (r.group ? [group(v, d, i)] : [item(v, d, r), ...details(r, spanOf(d), v.c)]));
  if (!d.items.length) {
    const p = b.rows.length
      ? h("p", "empty", st.q ? `${w(v, "nomatch", { q: st.q })} ` : "No rows match the filters. ", go(v, btn(w(v, "clear")), () => (unfilter(v), v.box.dispatchEvent(new Event("unseek")))))
      : emptyNode(b.empty ?? "No rows yet.", v.c, b.id);
    const td = h("td", "", p);
    td.colSpan = d.cols.length + (d.pick ? 1 : 0) + (d.handles ? 1 : 0);
    out.append(h("tr", "", td));
  }
  return out;
}

function foot(v: View, d: Shown): HTMLElement[] {
  if (!d.items.length || !d.cols.some((x) => x.total)) return [];
  const lead = [...(d.handles ? [el("td", "tbg")] : []), ...(d.pick ? [el("td", "tbc")] : [])];
  const n = v.b.rows.filter((r) => !r.group).length;
  const of = v.b.more ? [h("span", "tbml", narrowed(v.st) ? `of ${d.items.length} shown` : `of ${n} loaded`)] : [];
  const firstPin = d.cols[0] ? pin(d.cols[0], d.edges) : "";
  const out = h("tr", "", ...lead, Object.assign(h("th", `p-title${firstPin}`, w(v, "total"), ...of), { scope: "row" }));
  const wait = d.items.some((r) => waits(v, r));
  d.cols.forEach((x, i) => {
    const t = total(x, d.items);
    if (i === 0) return;
    const td = cell("td", x, d.role[i] === "title" ? "meta" : (d.role[i] ?? "meta"), t ? [...(t[0] ? [h("span", "agg", t[0]), " "] : []), t[1]] : [], !t, d.edges, v.st.widths[x.id]);
    if (t && wait && role(v.b, x) === "app") td.classList.add("wait");
    out.append(td);
  });
  return [h("tfoot", "", out)];
}

const live = (v: View, r: TableRow): TableRow => liveTableRow(v.b, r, (row, col) => sent(v, row, col), v.st.typed, v.st.fill);

function shows(v: View): Shown {
  const { b, st } = v;
  const cols = laid(b, layout(st));
  const out = b.rows.map((r) => held(v.c, { block: b, rules, grab: r.id, item: r.id })).find(isIds);
  const all = (out ? out.flatMap((id) => b.rows.find((r) => r.id === id) ?? []) : b.rows).map((r) => live(v, r));
  const { rows, items, sel } = projectTableRows(b, cols, all, st.filters, st.q, sort(v), st.sort?.dir, st.sel, shown);
  const handles = !!b.reorder && !st.sort && !narrowed(st);
  return { cols, edges: pinEdges(cols), role: roles(cols), rows, items, pick: !!b.select && b.rows.length > 0, sel, all: sel > 0 && sel === items.length, handles, ed: !!b.edit };
}

function state(b: Table, c: Ctx): St {
  const id = String(b.id ?? "");
  const l = kept(b, c);
  const f = syncTableFilters(b, c.store, c.screen);
  const st: St = states.get(id) ?? { sort: b.sort ?? null, q: f.q, hidden: new Set(l.hidden), order: l.order, ...(l.density ? { density: l.density } : {}), widths: { ...l.widths }, filters: f.filters, fSeen: f.fSeen, sel: new Set(), menu: "", seen: new Map(), changed: new Set(), fresh: new Set(), cur: null, typed: null, fill: null, no: "", sheet: "", top: 0, view: 0, hs: new Heights(44) };
  states.set(id, st);
  syncTableFilters(b, c.store, c.screen, st);
  const now = new Map(b.rows.map((r) => [r.id, JSON.stringify(r)]));
  if (st.seen.size && JSON.stringify([...now]) !== JSON.stringify([...st.seen])) {
    st.changed = new Set(b.rows.filter((r) => st.seen.get(r.id) !== now.get(r.id)).map((r) => r.id));
    st.fresh = new Set([...st.changed].filter((r) => !st.seen.has(r)));
    st.no = "";
  }
  st.seen = now;
  return st;
}

function refresh(v: View) {
  const t = v.box.querySelector("table"), d = shows(v);
  v.d = d;
  const now = Array.from(h("table", "", body(v, d), ...foot(v, d)).querySelectorAll("tbody>tr, tfoot>tr"));
  const old = Array.from(t?.querySelectorAll("tbody>tr:not(.tbmo), tfoot>tr") ?? []);
  if (!t || old.length !== now.length || old.some((r, i) => r.getAttribute("data-id") !== now[i]?.getAttribute("data-id"))) return v.draw();
  const busy = ".tbi, .tbfh[data-phase=pressed], .tbfh[data-phase=dragging], .tbfh[data-phase=previewing]";
  old.forEach((r, i) => Array.from(r.children).forEach((c, j) => {
    const nxt = now[i]?.children[j];
    if (!nxt) return;
    if (c.querySelector(busy)) c.classList.toggle("fill-src", nxt.classList.contains("fill-src"));
    else sync(c, nxt);
  }));
  v.box.querySelector(".tbfs")?.remove();
  const barEl = fillBar(v.b, v.st.fill)[0];
  if (barEl) v.box.querySelector(".tbw")?.after(barEl);
  const fields = Array.from(sheet(v, d)[0]?.querySelectorAll(".shf") ?? []);
  v.box.querySelectorAll(".tbsh .shf").forEach((f, i) => !f.querySelector(".tbi") && fields[i] && sync(f, fields[i]));
}

const cellOf = (v: View, e: Event) => {
  const td = e.target instanceof Element ? e.target.closest<HTMLElement>("td[data-c]") : null;
  return td?.closest(".tbl") === v.box ? td : null;
};
export const cellAt = (v: View, p: Pos) => Array.from(v.box.querySelectorAll<HTMLElement>("tbody td[data-c]")).find((td) => td.dataset["c"] === p.col && td.parentElement?.dataset["id"] === p.row);

function cursor(v: View, p: Pos, focus = true) {
  v.st.cur = p;
  if (focus) reveal(v, p.row);
  v.box.querySelectorAll<HTMLElement>("tbody td[data-c]").forEach((td) => (td.tabIndex = -1));
  const td = cellAt(v, p);
  if (td) ((td.tabIndex = 0), focus && td.focus());
}

type Open = { typed?: string | null; into?: HTMLElement; field?: boolean };

function chosen(v: View, p: Pos, x: Column, into: HTMLElement, typed: string | null | undefined): boolean {
  if (typed !== undefined) return x.kind === "check";
  if (x.kind === "check") flip(v, p);
  else if (x.kind === "pick") picker(v, p, into);
  else return false;
  return true;
}

function open(v: View, p: Pos, o: Open = {}) {
  const { b, c, st } = v;
  const x = b.columns.find((x) => x.id === p.col), r = b.rows.find((r) => r.id === p.row), td = o.into ?? cellAt(v, p);
  const off = !td || td.getAttribute("aria-disabled") === "true" || td.querySelector(".tbi") || sent(v, p.row, p.col) !== undefined;
  if (!b.edit || !x || !r || !td || off || !rules.word(b, { row: p.row, column: p.col }) || chosen(v, p, x, td, o.typed)) return;
  const into = td.querySelector<HTMLElement>(":scope > .tbv > .tbe") ?? td, was = cellValue(r.cells[x.id]);
  const input = Object.assign(el("input", "tbi"), { value: o.typed ?? (typeof was === "number" ? String(was) : typeof was === "string" ? was : "") });
  input.setAttribute("aria-label", `${x.label}, ${named(b, r)}`);
  into.classList.add("ing");
  into.append(input);
  if (!o.field && input.offsetParent === null) return (input.remove(), into.classList.remove("ing"));
  const bad = (on: boolean) => {
    into.classList.toggle("bad", on);
    input.setAttribute("aria-invalid", String(on));
    into.querySelector(".tbx")?.remove();
    if (on) into.append(h("span", "tbx", x.kind === "date" ? "not a date (2026-01-31)" : x.kind === "pick" ? "not an option" : "not a number"));
  };
  const left = (how: string) => {
    input.remove();
    into.classList.remove("ing", "bad");
    into.querySelector(".tbx")?.remove();
    if (o.field) return how === "blur" ? (refresh(v), open(v, p, o)) : v.draw();
    refresh(v);
    const d = shows(v), ids = along(d.rows, p.col), cols = d.cols.map((i) => i.id);
    const [dr, dc] = ({ down: [1, 0], right: [0, 1], left: [0, -1] } satisfies Record<string, [number, number]>)[how] ?? [0, 0];
    const to = { row: ids[Math.min(ids.length - 1, ids.indexOf(p.row) + dr)] ?? p.row, col: cols[Math.max(0, Math.min(cols.length - 1, cols.indexOf(p.col) + dc))] ?? p.col };
    if (how !== "blur") cursor(v, to);
  };
  const show = (at: string, ch: unknown) => {
    if (at === "previewing" && isEdit(ch)) st.typed = { ...p, value: ch.value };
    if (at === "refused") st.no = pk(p);
    if (at !== "previewing" && at !== "dragging") st.typed = null;
    if (input.isConnected) bad(at === "dragging");
    if (at !== "pressed") refresh(v);
  };
  edited(input, c, { block: b, gesture: b.edit, rules, grab: { row: p.row, column: p.col }, item: pk(p), show, left });
  if (!o.field) (st.no = ""), input.focus();
}

function keys(v: View, tb: HTMLElement) {
  const page = () => Math.max(1, Math.floor(viewHeight(v.st.view) / 44));
  const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-page(), 0], PageDown: [page(), 0], Home: [-Infinity, 0], End: [Infinity, 0] };
  tb.addEventListener("keydown", (e) => {
    const td = cellOf(v, e);
    const row = td?.parentElement?.dataset["id"], col = td?.dataset["c"];
    if (!td || !row || !col) return;
    const p = { row, col }, d = shows(v);
    if (tryFillKey(e, v.b, d.rows, p, (val, ids) => (sendFill(v, col, val, ids), cursor(v, p)))) return;
    if (e.target !== td) return;
    const m = moves[e.key], ids = along(d.rows, col), cols = d.cols.map((i) => i.id);
    if (m) cursor(v, { row: ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(row) + m[0]))] ?? row, col: cols[Math.max(0, Math.min(cols.length - 1, cols.indexOf(col) + m[1]))] ?? col });
    else if (e.key === "Enter" || (e.key === " " && v.b.columns.some((x) => x.id === col && x.kind === "check"))) open(v, p);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== " ") open(v, p, { typed: e.key });
    else return;
    e.preventDefault();
  });
  tb.addEventListener("click", (e) => {
    const td = cellOf(v, e);
    const row = td?.parentElement?.dataset["id"];
    if (!td || !row || !td.dataset["c"] || td.querySelector(".tbi, .mnu") || (e.target instanceof Element && e.target.closest(".mnu, .tbfh, .tba"))) return;
    cursor(v, { row, col: td.dataset["c"] }, false);
    open(v, { row, col: td.dataset["c"] });
  });
}

function sheetInner(v: View, r: TableRow, x: Column, raw: Cell | undefined, typed: boolean, choose: HTMLElement): (Node | string)[] {
  const val = cellValue(raw);
  if (typed && x.kind === "check") return [box(v.b, r, x, val === true, true)];
  if (typed && x.kind === "pick") return [choose];
  if (typed) return [];
  if (x.kind === "act" && isAct(val)) return [actBtn(val, v.b.id, v.c)];
  return [shown(x, raw)];
}

function sheetField(v: View, d: Shown, r: TableRow, x: Column): HTMLElement {
  const { b } = v, k = role(b, x), u = unit(x), raw = at(r, x.id);
  const f = h("label", `fd shf ${end(x) ? "end" : "start"}`, h("span", "fk", x.label, ...(u ? [h("span", "tbu", u)] : [])));
  const typed = k === "ed" && !r.fixed, tickable = typed && x.kind === "check", pickable = typed && x.kind === "pick", choose = btn(shown(x, raw));
  const [into, slot] = sheetVal(sheetInner(v, r, x, raw, typed, choose), typed && !tickable && !pickable, cellBadge(raw));
  f.append(into);
  if (tickable) into.onclick = () => flip(v, { row: r.id, col: x.id });
  else if (pickable) choose.onclick = () => picker(v, { row: r.id, col: x.id }, into, choose);
  else if (typed) open(v, { row: r.id, col: x.id }, { into: slot, field: true });
  if (typed && fillScope(b, x)) f.append(...fillButton(b, d.rows, r, x, into, () => shows(v).rows.find((i) => i.id === r.id), (val, ids) => sendFill(v, x.id, val, ids)));
  if (sent(v, r.id, x.id) !== undefined) f.classList.add("sent");
  if (k === "app" && waits(v, r)) f.classList.add("wait");
  return f;
}

function sheet(v: View, d: Shown): HTMLElement[] {
  const { b, st } = v;
  const r = d.items.find((i) => i.id === st.sheet);
  if (!r) return [];
  const g = [...d.rows].reverse().find((x, i, all) => x.group && all.indexOf(r) < i);
  const mine = g ? itemsOf(d.rows, d.rows.indexOf(g)) : [];
  const where = g ? [h("span", "shp", `${named(b, g)} · ${mine.indexOf(r) + 1} of ${mine.length}`)] : [];
  const card = h("div", "b-sheet__card", h("div", "b-sheet__head", h("b", "b-sheet__title", named(b, r), ...where), ...(r.tap ? [press(btn("open"), () => v.c.tap(r.tap))] : []), go(v, btn("done"), () => (st.sheet = ""))));
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", `Edit ${named(b, r)}`);
  for (const x of b.columns) card.append(sheetField(v, d, r, x));
  return [h("div", "tbsh", card)];
}

export function table(b: Table, c: Ctx): HTMLElement {
  const box = el("div", "tbl as-surface"), st = state(b, c);
  const q = Object.assign(el("input", "tbq"), { type: "search", placeholder: word(c.locale?.lang, "filter"), value: st.q });
  q.setAttribute("aria-label", `Filter ${b.title ?? "rows"}`);
  let stopFade: (() => void) | null = null;
  const v: View = { b, c, st, q, box, draw: () => {}, win: null, d: null };
  v.draw = () => {
    stopFade?.();
    const focused = document.activeElement === q, inside = document.activeElement?.tagName === "TD" && box.contains(document.activeElement);
    const rs = activeResize(box);
    const d = shows(v);
    v.d = d;
    frame(v, d);
    syncTableBox(box, b, d.items.length, d.sel, densityOf(b, st));
    const tb = body(v, d);
    const lead = (d.handles ? 1 : 0) + (d.pick ? 1 : 0);
    const t = h("table", "", h("caption", "", b.title ?? "Table"), colgroup(d.cols, lead, st.widths), head(v, d), tb, ...foot(v, d));
    const span = lead + d.cols.length + (d.ed ? 1 : 0);
    const wrap = (kids: (Node | string)[], no: boolean) => h("tr", no ? "tbmo no" : "tbmo", Object.assign(h("td", "", ...kids), { colSpan: span }));
    const lifted = () => !!box.querySelector(".tbi, :is(.b-hd,.tbfh):is([data-phase=pressed],[data-phase=previewing],[data-phase=dragging])");
    const mo = paged(c, { id: String(b.id ?? ""), page: b.more, n: b.rows.filter((r) => !r.group).length, root: t, held: lifted, wrap });
    if (mo) tb.append(mo);
    if (d.ed) {
      t.setAttribute("role", "grid");
      keys(v, t);
      const first = tb.querySelector<HTMLElement>("td[data-c]");
      if (!tb.querySelector("td[tabindex='0']") && first) first.tabIndex = 0;
    }
    v.stopPins?.();
    const port = h("div", "tbw", t), { frame: framed, stop } = tableFrame(port, t);
    stopFade = stop;
    box.replaceChildren(...bar(v, d), framed, ...fillBar(b, st.fill), ...sheet(v, d));
    v.stopPins = d.cols.some((x) => x.pin) ? observePins(port, t) : undefined;
    windowPort(v, d, port, t);
    restoreTableFocus(box, q, focused, rs, () => { if (inside && st.cur) cursor(v, st.cur); });
  };
  wireTableSearch(q, b, st, v.draw, (a, vals) => send(v, a, vals));
  box.addEventListener("seek", () => ((st.q = q.value = box.dataset["seek"] ?? ""), v.draw()));
  return (v.draw(), box);
}
