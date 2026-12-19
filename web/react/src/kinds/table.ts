import { type ChangeEvent, type MouseEvent, type KeyboardEvent, type ReactNode, type RefObject, useContext, useLayoutEffect, useReducer, useRef } from "react";
import { type Act, actionOf, type Cell, type Column, type FilterClause, haptic, type Tap, type Table, type TableDensity, type TableRow, type TableSort, toneVar, word } from "../../../src/core/index.ts";
import { along, atEnd, cellRole as role, densityOf, drawn, fillScope, fillTargets, grid as rules, itemsOf, laid, type Layout, layoutOf, named, pinEdges, readLayout, roles, sparkPoints, tone } from "../../../src/core/kind/table.ts";
import { legacyFacets, liveTableRow, projectTableRows, saveTableFilters, syncTableFilters } from "../../../src/core/kind/filter.ts";
import { at, cellBadge, cellSub, cellValue, isAct, total, unit } from "../../../src/core/table.ts";
import { applyTableSearch, submitTableSearchOnEnter } from "../../../src/filter-picker.ts";
import { applyFill, type Driven, edited, type Fill, gestured, type Held, held, ticked, tryFillKey } from "../../../src/gesture.ts";
import { type Ctx, Cx } from "../act.ts";
import { bands, colgroup, columnsPanel, densityPanel, resizeHandle } from "../columns.ts";
import { tableFilterUi } from "../filter-bar.ts";
import { cell, fillBar, fillButton, fillHandle, groupHead, isEdit, isIds, pk, type Pos, sheetNode, shown, slide, wrapCell } from "../table-cell.ts";
import { frameFades } from "../../../src/fade.ts";
import { densityLabel, pin, type PinEdges } from "../../../src/pin.ts";
import { Heights, type Span, viewHeight } from "../../../src/virtual.ts";
import { reveal, useWindow, windowRows } from "../table+window.ts";
import { options } from "../menu.ts";
import { btn, emptyView, sends, urlOf, type V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";
import { details, opener } from "../table-detail.ts";

type St = { b: Table | null; gen: number; sort: TableSort | null; q: string; hidden: Set<string>; order: string[]; density?: TableDensity | undefined; widths: Record<string, number>; filters: FilterClause[]; fSeen: string; qTimer?: ReturnType<typeof setTimeout>; sel: Set<string>; menu: string; seen: Map<string, string>; changed: Set<string>; fresh: Set<string>; cur: Pos | null; focus: boolean; typed: (Pos & { value: Cell }) | null; fill: Fill | null; no: string; sheet: string; open: (Pos & { typed: string | null }) | null; pick: string; bad: Set<string>; fields: Map<string, number>; top: number; view: number; hs: Heights; jump: boolean };
export type View = { b: Table; lang: string | null | undefined; cx: Ctx; c: Driven; tap: (t: Tap) => void; unseek: () => void; keep: () => void; st: St; box: RefObject<HTMLDivElement | null>; wired: WeakSet<Element>; draw: () => void; win: Span | null; lines: number[] };
export type Shown = { cols: Column[]; edges: PinEdges; role: string[]; rows: TableRow[]; items: TableRow[]; pick: boolean; sel: number; all: boolean; handles: boolean; ed: boolean; tab: string };

const FORMAT: Record<string, string> = { csv: "CSV", xlsx: "Excel" };
const w = (v: View, k: string, vars?: Record<string, string | number>) => word(v.lang, k, vars);

const send = (v: View, action: string, values: Record<string, unknown>) => void v.c.act({ action, block: v.b.id, values });
const go = (v: View, f: () => void) => ({ onClick: () => (f(), v.draw()) });
const sent = (v: View, row: string, col: string) => {
  const c = held(v.c, { block: v.b, rules, grab: { row, column: col }, item: pk({ row, col }) });
  return isEdit(c) ? c.value : undefined;
};
const waits = (v: View, r: TableRow) => v.b.columns.some((x) => sent(v, r.id, x.id) !== undefined);
const sort = (v: View) => v.b.columns.find((x) => x.id === v.st.sort?.by);
const layout = (st: St): Layout => ({ hidden: [...st.hidden], order: st.order, ...(st.density ? { density: st.density } : {}), ...(Object.keys(st.widths).length ? { widths: st.widths } : {}) });
const saveLayout = (v: View, l: Layout) => ((v.st.hidden = new Set(l.hidden)), (v.st.order = l.order), (v.st.density = l.density), (v.st.widths = { ...l.widths }), v.keep(), v.draw());
const setWidth = (v: View, id: string, px: number | null) => {
  const next = { ...v.st.widths };
  if (px === null) delete next[id];
  else next[id] = px;
  const { widths: _, ...base } = layout(v.st);
  saveLayout(v, Object.keys(next).length ? { ...base, widths: next } : base);
};
const narrowed = (st: St) => !!st.q || st.filters.length > 0;
const applyFilters = (v: View, next: FilterClause[]) => ((v.st.filters = next), saveTableFilters(v.b, v.cx.store, v.cx.screen, next), v.draw(), v.b.filters?.action && send(v, v.b.filters.action, { query: v.st.q, filters: next }));
const unfilter = (v: View) => (clearTimeout(v.st.qTimer), (v.st.q = ""), (v.st.filters = []), saveTableFilters(v.b, v.cx.store, v.cx.screen, []), v.b.filters?.action && send(v, v.b.filters.action, { query: "", filters: [] }));
const cellAt = (v: View, p: Pos) => Array.from(v.box.current?.querySelectorAll<HTMLElement>("tbody td[data-c]") ?? []).find((td) => td.dataset["c"] === p.col && td.parentElement?.dataset["id"] === p.row);
const fit = (ids: string[], i: string, by: number) => ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(i) + by))] ?? i;

function tick(v: View, on: boolean, label: string, set: (on: boolean) => void, mixed = false, cls = "", off = false) {
  const ref = (e: HTMLInputElement | null) => {
    if (e) e.indeterminate = mixed;
  };
  const change = (e: ChangeEvent<HTMLInputElement>) => (set(e.target.checked), v.draw());
  return h("input", cls, { type: "checkbox", checked: on, disabled: off || undefined, "aria-label": label, ref, onClick: (e: MouseEvent) => e.stopPropagation(), onChange: change });
}

const box = (v: View, r: TableRow, x: Column, on: boolean, live: boolean) =>
  h("input", "tbck", { type: "checkbox", checked: on, readOnly: true, disabled: !live || undefined, tabIndex: -1, "aria-label": `${x.label}, ${named(v.b, r)}`, onClick: (e: MouseEvent) => e.preventDefault() });

function flip(v: View, p: Pos) {
  const { b, st } = v;
  const r = b.rows.find((r) => r.id === p.row);
  if (!b.edit || !r || sent(v, p.row, p.col) !== undefined) return;
  const show = (at: string) => (at === "refused" && (st.no = pk(p)), v.draw());
  st.no = "";
  ticked(cellAt(v, p), v.c, { block: b, gesture: b.edit, rules, grab: { row: p.row, column: p.col }, item: pk(p), show }, String(cellValue(r.cells[p.col]) !== true));
}

function picker(v: View, r: TableRow, x: Column, field: boolean): ReactNode {
  const { b, st } = v;
  const p = { row: r.id, col: x.id };
  const k = `${field ? "f" : "c"}\n${pk(p)}`;
  const g = b.edit;
  if (st.pick !== k || !g) return null;
  const pick = (value: string) => {
    const show = (at: string) => (at === "refused" && (st.no = pk(p)), v.draw());
    st.no = st.pick = "";
    ticked(cellAt(v, p), v.c, { block: b, gesture: g, rules, grab: { row: r.id, column: x.id }, item: pk(p), show }, value);
    v.draw();
  };
  const closed = () => st.pick === k && ((st.pick = ""), v.draw());
  return options(`${b.id ?? ""}-${k}`, `${x.label}, ${named(b, r)}`, x.options ?? [], cellValue(r.cells[x.id]), pick, closed, field);
}

const pickTick = (v: View, on: boolean, label: string, set: (on: boolean) => void, mixed = false, cls = "") =>
  h("label", cls ? `tbtk ${cls}` : "tbtk", { onClick: (e: MouseEvent) => e.stopPropagation() }, tick(v, on, label, set, mixed));
const every = (v: View, d: Shown, cls = "") => pickTick(v, d.all, "Select all shown rows", (on) => (v.st.sel = new Set(on ? d.items.map((r) => r.id) : [])), d.sel > 0 && !d.all, cls);
const menu = (v: View, name: string, label: string) => btn(label, "", undefined, undefined, { "aria-expanded": String(v.st.menu === name), ...go(v, () => (v.st.menu = v.st.menu === name ? "" : name)) });

function exporter(v: View, d: Shown, f: string) {
  const label = v.b.export?.length === 1 ? `${w(v, "export")} ${(FORMAT[f] ?? f).toLowerCase()}` : (FORMAT[f] ?? f);
  const values = () => ({ format: f, columns: d.cols.map((x) => x.id), sort: v.st.sort, q: v.st.q, facets: legacyFacets(v.st.filters), filters: v.st.filters, rows: [...v.st.sel] });
  return btn(label, "", undefined, "export", { onClick: () => send(v, "export", values()) });
}

function sorter(v: View, d: Shown) {
  const opts = [h("option", "", { value: "" }, w(v, "sortSent"))];
  for (const x of d.cols) if (x.sort !== false) for (const dir of ["asc", "desc"]) opts.push(h("option", "", { value: `${x.id}:${dir}` }, w(v, "sortBy", { col: x.label.toLowerCase(), dir: dir === "asc" ? "↑" : "↓" })));
  const change = (e: ChangeEvent<HTMLSelectElement>) => {
    const [by, dir] = e.target.value.split(":");
    v.st.sort = by && (dir === "asc" || dir === "desc") ? { by, dir } : null;
    v.draw();
  };
  return h("select", "tbs", { "aria-label": w(v, "sortLabel"), value: v.st.sort ? `${v.st.sort.by}:${v.st.sort.dir}` : "", onChange: change }, ...opts);
}

function bar(v: View, d: Shown): ReactNode[] {
  const { b, st } = v, n = b.rows.filter((r) => !r.group).length, dens = densityOf(b, st);
  if (!n && !b.title && !d.sel && !st.filters.length && !b.filters) return [];
  const ui = tableFilterUi(b, v.cx, v.box, st.filters, st.q, d.sel, n, (next) => applyFilters(v, next), () => (unfilter(v), v.draw()));
  const emit = (act: string, vals: Record<string, unknown>) => send(v, act, vals);
  const onQ = (e: ChangeEvent<HTMLInputElement>) => applyTableSearch(b, st, e.target.value, v.draw, emit);
  const onQKey = (e: KeyboardEvent<HTMLInputElement>) => submitTableSearchOnEnter(e.key, b, st, emit);
  const q = h("input", "tbq", { key: "q", type: "search", placeholder: w(v, "filter"), value: st.q, "aria-label": `Filter ${b.title ?? "rows"}`, onChange: onQ, onKeyDown: onQKey });
  const out: ReactNode[] = [];
  if (d.pick) out.push(every(v, d, "tbk"));
  if (d.sel) {
    out.push(h("b", "tbt", null, w(v, "selected", { n: d.sel })));
    for (const a of b.select?.actions ?? []) out.push(btn(a.label, a.bad ? "bad" : "", undefined, a.action, { onClick: () => send(v, a.action, { rows: [...st.sel] }) }));
    out.push(h("span", "tbn", null));
  } else out.push(b.title ? h("b", "tbt", null, b.title) : null, b.hide?.includes("count") ? null : h("span", "tbn", null, narrowed(st) ? w(v, "rowsOf", { n: d.items.length, m: n }) : w(v, n === 1 ? "row1" : "rowsN", { n })));
  if (b.reorder && !d.sel && (st.sort || narrowed(st))) out.push(h("span", "tbn", null, `${st.sort ? "sorted" : "filtered"}, so rows stay put`), btn(w(v, "asSent"), "", undefined, undefined, go(v, () => ((st.sort = null), unfilter(v)))));
  if (n && !d.sel) {
    if (b.filter !== false) out.push(q);
    if (ui.inline) out.push(ui.inline);
    out.push(sorter(v, d));
    if (b.columns.length > 2 && !b.hide?.includes("columns")) out.push(menu(v, "columns", st.hidden.size ? w(v, "colsHidden", { n: st.hidden.size }) : w(v, "columns")));
    if (!b.hide?.includes("density")) out.push(menu(v, "density", densityLabel(dens, v.lang)));
  }
  const formats = n ? (b.export ?? []) : [];
  if (formats.length === 1 && formats[0]) out.push(exporter(v, d, formats[0]));
  else if (formats.length) out.push(menu(v, "export", w(v, "export")));
  if (d.sel) out.push(btn(w(v, "clear"), "", undefined, undefined, go(v, () => st.sel.clear())));
  const menus: ReactNode[] = [];
  const tk = (on: boolean, label: string, set: (on: boolean) => void, off = false) => tick(v, on, label, set, false, "", off);
  const press = (t: string, label: string, f: () => void, off: boolean) => btn(t, "", undefined, undefined, { "aria-label": label, ...go(v, f) }, off);
  if (st.menu === "columns" && !d.sel && n && !b.hide?.includes("columns")) menus.push(columnsPanel(b, layout(st), tk, press, (l) => saveLayout(v, l)));
  if (st.menu === "density" && !d.sel && n && !b.hide?.includes("density"))
    menus.push(
      densityPanel(
        dens,
        (val) => ((st.menu = ""), saveLayout(v, { ...layout(st), density: val })),
        () => ((st.menu = ""), v.draw(), Array.from(v.box.current?.querySelectorAll<HTMLButtonElement>(".tbh button") ?? []).find((e) => e.textContent?.startsWith(w(v, "density")))?.focus()),
        v.lang,
      ),
    );
  const note = d.sel ? w(v, "exportSel", { n: d.sel }) : w(v, "exportAll", { n: d.items.length });
  if (st.menu === "export" && formats.length > 1) menus.push(h("div", "tbm", null, ...formats.map((f) => exporter(v, d, f)), h("p", "note", null, note)));
  return [h("div", "tbh", { key: "tbh" }, ...out), ...(ui.strip ? [ui.strip] : []), ...menus];
}

function head(v: View, d: Shown): ReactNode {
  const ths = d.cols.map((x) => {
    const on = v.st.sort?.by === x.id ? v.st.sort.dir : null;
    const u = unit(x);
    const label = [h("span", "", null, x.label), u ? h("span", "tbu", null, u) : null, h("i", "", null, on === "asc" ? "↑" : on === "desc" ? "↓" : "")];
    const cycle = () => (v.st.sort = on === "desc" ? null : { by: x.id, dir: on === "asc" ? "desc" : "asc" });
    const inner = x.sort === false ? label : [h("button", "tsh", { type: "button", ...go(v, cycle) }, ...label)];
    const kids = [...inner, resizeHandle(x, v.st.widths[x.id], (px) => setWidth(v, x.id, px))];
    const fs = v.b.edit ? fillScope(v.b, x) : null;
    return cell("th", x, "meta", kids, false, { key: x.id, scope: "col", "aria-sort": on === "asc" ? "ascending" : on === "desc" ? "descending" : undefined, "data-fill": fs ?? undefined }, d.edges, v.st.widths[x.id]);
  });
  return h("thead", "", null, bands(v.b, d.cols, d.handles, d.pick), h("tr", "", null, d.handles ? h("th", "tbg", null) : null, d.pick ? h("th", "tbc", null, every(v, d)) : null, ...ths));
}

function sendFill(v: View, col: string, value: Cell, ids: string[]) {
  v.st.no = "";
  applyFill(v.b, v.c, col, value, ids, (p, at) => (at === "refused" && (v.st.no = pk(p)), v.draw()), (p) => cellAt(v, p));
  v.draw();
}

function grip(v: View, r: TableRow): ReactNode {
  const g = v.b.reorder;
  if (!g || !rules.word(v.b, r.id)) return h("td", "tbg", null);
  const wire = (hd: HTMLButtonElement | null) => {
    const td = hd?.parentElement;
    if (!hd || !td || v.wired.has(hd)) return;
    v.wired.add(hd);
    const reach = (_: number, dy: number) => Math.round(dy / (td.offsetHeight || 1));
    gestured(hd, v.c, { block: v.b, gesture: g, rules, grab: r.id, item: r.id, reach, show: (o) => slide(v.b, v.box.current, isIds(o) ? o : null, r.id) });
  };
  return h("td", "tbg", null, h("button", "b-hd", { type: "button", "aria-label": `Move ${named(v.b, r)}`, "data-act": g.action, ref: wire }, "≡"));
}

function input(v: View, r: TableRow, x: Column, field: boolean): ReactNode[] {
  const { b, st } = v;
  const p = { row: r.id, col: x.id };
  const ik = `${field ? "f" : "c"}\n${pk(p)}`;
  const was = cellValue(r.cells[x.id]);
  const typed = field ? null : (st.open?.typed ?? null);
  const gesture = b.edit;
  const wire = (e: HTMLInputElement | null) => {
    if (!e || !gesture || v.wired.has(e)) return;
    v.wired.add(e);
    if (!field && e.offsetParent === null) return ((st.open = null), v.draw());
    const show = (now: string, ch: unknown) => {
      if (now === "previewing" && isEdit(ch)) st.typed = { ...p, value: ch.value };
      if (now === "refused") st.no = pk(p);
      if (now !== "previewing" && now !== "dragging") st.typed = null;
      if (now === "dragging") st.bad.add(ik);
      else st.bad.delete(ik);
      if (now !== "pressed") v.draw();
    };
    const left = (how: string) => {
      st.bad.delete(ik);
      if (field) return (st.fields.set(x.id, (st.fields.get(x.id) ?? 0) + 1), v.draw());
      st.open = null;
      const d = shows(v),
        ids = along(d.rows, p.col),
        cols = d.cols.map((i) => i.id);
      const [dr, dc] = ({ down: [1, 0], right: [0, 1], left: [0, -1] } satisfies Record<string, [number, number]>)[how] ?? [0, 0];
      if (how !== "blur") (st.cur = { row: fit(ids, p.row, dr), col: fit(cols, p.col, dc) }), (st.focus = true);
      v.draw();
    };
    edited(e, v.c, { block: b, gesture, rules, grab: { row: p.row, column: p.col }, item: pk(p), show, left });
    if (!field) (st.no = ""), e.focus();
  };
  const value = typed ?? (typeof was === "number" ? String(was) : typeof was === "string" ? was : "");
  const box = h("input", "tbi", { key: `${ik}\n${st.fields.get(x.id) ?? 0}`, defaultValue: value, "aria-label": `${x.label}, ${named(b, r)}`, "aria-invalid": st.bad.has(ik) ? "true" : undefined, ref: wire });
  return [box, st.bad.has(ik) ? h("span", "tbx", null, x.kind === "date" ? "not a date (2026-01-31)" : x.kind === "pick" ? "not an option" : "not a number") : null];
}

function fold(v: View, r: TableRow): ReactNode {
  const open = r.fold?.open;
  if (open === undefined) return null;
  const go = (e: MouseEvent) => (e.stopPropagation(), send(v, "fold", { row: r.id, open: !open }));
  return btn(open ? "▾" : "▸", "tbfd", undefined, "fold", { key: "fold", "aria-label": `${open ? "Collapse" : "Expand"} ${named(v.b, r)}`, "aria-expanded": String(open), onClick: go });
}

function group(v: View, d: Shown, i: number): ReactNode {
  const r = d.rows[i] ?? { id: "", cells: {} };
  const items = itemsOf(d.rows, i);
  const tds = r.head ? [groupHead(r.head, fold(v, r), items.length, d.cols.length)] : d.cols.map((x, j) => {
    if (j === 0) return own(v, d, r, x, j, waits(v, r), [fold(v, r)], [h("span", "tbgn", null, String(items.length))], false);
    if (r.cells[x.id] !== undefined) return own(v, d, r, x, j, waits(v, r));
    const sub = x.total && x.total !== "count" ? total(x, items) : null;
    const wait = sub && role(v.b, x) === "app" && items.some((it) => waits(v, it));
    return cell("td", x, d.role[j] ?? "meta", sub ? [sub[1]] : [], !sub, { key: x.id, className: wait ? "wait" : undefined }, d.edges, v.st.widths[x.id]);
  });
  const rtv = toneVar(r.tone);
  return h("tr", `grp ${tone(r)}`.trim(), { key: r.id, "data-id": r.id, style: rtv ? { "--t": rtv } : undefined }, d.handles ? grip(v, r) : null, d.pick ? h("td", "tbc", null) : null, ...tds);
}

function actBtn(a: Act, block: string | null | undefined, cx: Ctx): ReactNode {
  const url = urlOf(a.tap);
  const cls = ["tba", a.style ?? "", a.tone ?? ""].filter(Boolean).join(" ");
  const k = actionOf(a), tv = toneVar(a.tone);
  const onClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (!url) {
      if (a.tap) (haptic(a.haptic), cx.tap(a.tap));
      else void cx.act({ action: a.action ?? "", block, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
    }
  };
  return btn(a.label, cls, url, sends(a.tap, a.action), { "data-act": k || undefined, style: tv ? { "--tc": tv } : undefined, onClick }, k !== undefined && cx.v.acts.has(k));
}

function content(v: View, r: TableRow, x: Column, typed: boolean): ReactNode[] {
  const raw = at(r, x.id),
    c = cellValue(raw),
    t = shown(x, raw);
  if (x.kind === "check" && (typeof c === "boolean" || typed)) return [box(v, r, x, c === true, typed)];
  if (c === undefined) return [];
  if (x.kind === "act" && isAct(c)) return [actBtn(c, v.b.id, v.cx)];
  if (Array.isArray(c)) {
    const tv = toneVar(x.tone);
    return x.kind === "spark" && c.length ? [h("svg", `tbsp ${x.tone ?? ""}`, { viewBox: "0 0 100 24", preserveAspectRatio: "none", role: "img", "aria-label": t, style: tv ? { "--tc": tv } : undefined }, h("polyline", "", { points: sparkPoints(c) }))] : [t];
  }
  if (typeof c === "object" && "text" in c) {
    const tv = toneVar(c.tone);
    return [h("span", `tag ${c.tone ?? ""}`, tv ? { style: { "--tc": tv } } : null, t)];
  }
  if (x.kind !== "bar") return [t];
  const max = x.max ?? Math.max(1, ...v.b.rows.map((r) => cellValue(at(r, x.id))).filter((n) => typeof n === "number"));
  const tv = toneVar(x.tone);
  return [h("span", `tbb ${x.tone ?? ""}`, tv ? { style: { "--tc": tv } } : null, h("i", "", { style: { width: `${Math.min(1, Math.max(0, Number(c) / max)) * 100}%` } })), t];
}

function marks(v: View, r: TableRow, x: Column, wait: boolean, out: boolean, ing: boolean): string {
  const p = pk({ row: r.id, col: x.id }), f = v.st.fill;
  return [out ? "sent" : "", wait ? "wait" : "", v.st.no === p ? "no" : "", ing ? "ing" : "", ing && v.st.bad.has(`c\n${p}`) ? "bad" : "", r.estimated?.includes(x.id) ? "est" : "", f?.row === r.id && f.col === x.id ? "fill-src" : "", f?.col === x.id && f.rows.includes(r.id) ? "fill" : ""].filter(Boolean).join(" ");
}

function aria(v: View, d: Shown, r: TableRow, x: Column, typed: boolean, out: boolean, fs: string | null) {
  const { b } = v;
  const c = at(r, x.id),
    t = shown(x, c),
    k = role(b, x),
    p = { row: r.id, col: x.id };
  return {
    title: x.width && c !== undefined ? t : undefined,
    ...(d.ed ? { "data-c": x.id, tabIndex: d.tab === pk(p) ? 0 : -1, "aria-label": [x.label, named(b, r), ...(t ? [t] : [])].join(", ") } : {}),
    "data-act": typed && b.edit ? b.edit.action : undefined,
    ...(fs ? { "data-fill": fs, "aria-keyshortcuts": "Control+D Meta+D Alt+ArrowDown" } : {}),
    ...(k === "fx" ? { "aria-readonly": "true", "aria-description": "worked out" } : {}),
    "aria-busy": out ? "true" : undefined,
  };
}

function ownFill(v: View, d: Shown, r: TableRow, x: Column, typed: boolean): [string | null, ReactNode] {
  const fs = d.ed && !r.group && typed ? fillScope(v.b, x) : null;
  if (!fs || !fillTargets(v.b, d.rows, r.id, x.id).length) return [fs, null];
  return [fs, fillHandle({ box: () => v.box.current, rows: () => shows(v).rows, b: () => v.b, row: r.id, col: x.id, show: (f) => ((v.st.fill = f), v.draw()), send: (val, ids) => sendFill(v, x.id, val, ids) })];
}

function ownWrap(wrap: boolean, field: boolean, badge: unknown, ing: boolean, fh: ReactNode, picking: boolean, kidsLen: number): boolean {
  return wrap && !field && !badge && !ing && !fh && !picking && kidsLen > 0;
}

function own(v: View, d: Shown, r: TableRow, x: Column, i: number, wait: boolean, lead: ReactNode[] = [], tail: ReactNode[] = [], wrap = true): ReactNode {
  const { b, st } = v;
  const c = at(r, x.id), k = role(b, x), p = { row: r.id, col: x.id };
  const typed = k === "ed" && !r.fixed, field = typed && x.kind !== "check", badge = cellBadge(c), kids = r.group ? content(v, r, x, typed) : opener(b, r, x, i === 0, shown(x, c), content(v, r, x, typed), (a, vs) => send(v, a, vs));
  const out = sent(v, r.id, x.id) !== undefined, ing = st.open !== null && pk(st.open) === pk(p), bad = ing && st.bad.has(`c\n${pk(p)}`);
  const [fs, fh] = ownFill(v, d, r, x, typed);
  const attrs = { key: x.id, className: marks(v, r, x, k === "app" && wait, out, ing && !badge) || undefined, ...aria(v, d, r, x, typed, out, fs) };
  const inner = [...lead, ...wrapCell(kids, field, badge, cellSub(c), ing, bad, ing ? input(v, r, x, false) : []), ...tail, fh, picker(v, r, x, false)];
  const canWrap = ownWrap(wrap, field, badge, ing, fh, st.pick === `c\n${pk(p)}`, kids.length);
  return cell("td", x, d.role[i] ?? "meta", inner, c === undefined && !typed, attrs, d.edges, st.widths[x.id], canWrap);
}

function item(v: View, d: Shown, r: TableRow): ReactNode {
  const { b, st } = v;
  const cls = [r.tap && !d.ed ? "tap" : "", st.changed.has(r.id) ? "chg" : "", st.fresh.has(r.id) ? "b-late" : "", st.sel.has(r.id) ? "sel" : "", tone(r)].filter(Boolean).join(" ");
  const tap = r.tap;
  const wait = waits(v, r);
  const tds = d.cols.map((x, i) => own(v, d, r, x, i, wait));
  const edit = d.ed ? h("td", "tbo", null, h("button", "", { type: "button", "aria-label": `Edit ${named(b, r)}`, ...go(v, () => (st.sheet = r.id)) }, "›")) : null;
  const pick = d.pick ? h("td", "tbc", null, pickTick(v, st.sel.has(r.id), `Select ${r.id}`, (on) => (on ? st.sel.add(r.id) : st.sel.delete(r.id)))) : null;
  const rtv = toneVar(r.tone);
  return h("tr", cls, { key: r.id, "data-id": r.id, style: rtv ? { "--t": rtv } : undefined, onClick: tap && !d.ed ? () => v.tap(tap) : undefined }, d.handles ? grip(v, r) : null, pick, ...tds, edit);
}

function body(v: View, d: Shown, cx: Ctx): ReactNode {
  const { b, st } = v;
  const span = d.cols.length + (d.pick ? 1 : 0) + (d.handles ? 1 : 0) + (d.ed ? 1 : 0);
  const rows = windowRows(v, d, (i, r) => (r.group ? [group(v, d, i)] : [item(v, d, r), ...details(r, span)]));
  if (!d.items.length) {
    const clear = b.rows.length ? btn(w(v, "clear"), "", undefined, undefined, go(v, () => (unfilter(v), v.unseek()))) : null;
    const p = b.rows.length
      ? h("p", "empty", null, st.q ? `${w(v, "nomatch", { q: st.q })} ` : "No rows match the filters. ", clear)
      : emptyView(b.empty ?? "No rows yet.", cx, b.id);
    rows.push(h("tr", "", { key: "~" }, h("td", "", { colSpan: d.cols.length + (d.pick ? 1 : 0) + (d.handles ? 1 : 0) }, p)));
  }
  return h("tbody", "", d.ed ? keys(v) : null, ...rows);
}

function foot(v: View, d: Shown): ReactNode {
  if (!d.items.length || !d.cols.some((x) => x.total)) return null;
  const wait = d.items.some((r) => waits(v, r));
  const firstPin = d.cols[0] ? pin(d.cols[0], d.edges) : "";
  const tds = d.cols.slice(1).map((x, j) => {
    const i = j + 1;
    const t = total(x, d.items);
    const part = d.role[i] === "title" ? "meta" : (d.role[i] ?? "meta");
    return cell("td", x, part, t ? [...(t[0] ? [h("span", "agg", null, t[0]), " "] : []), t[1]] : [], !t, { key: x.id, className: t && wait && role(v.b, x) === "app" ? "wait" : undefined }, d.edges, v.st.widths[x.id]);
  });
  return h("tfoot", "", null, h("tr", "", null, d.handles ? h("td", "tbg", null) : null, d.pick ? h("td", "tbc", null) : null, h("th", `p-title${firstPin}`, { scope: "row" }, w(v, "total")), ...tds));
}

const live = (v: View, r: TableRow): TableRow => liveTableRow(v.b, r, (row, col) => sent(v, row, col), v.st.typed, v.st.fill);

function shows(v: View): Shown {
  const { b, st } = v;
  const cols = laid(b, layout(st));
  const out = b.rows.map((r) => held(v.c, { block: b, rules, grab: r.id, item: r.id })).find(isIds);
  const all = (out ? out.flatMap((id) => b.rows.find((r) => r.id === id) ?? []) : b.rows).map((r) => live(v, r));
  const { rows, items, sel } = projectTableRows(b, cols, all, st.filters, st.q, sort(v), st.sort?.dir, st.sel, shown);
  const handles = !!b.reorder && !st.sort && !narrowed(st);
  const cur = st.cur && drawn(rows).some((r) => r.id === st.cur?.row) && cols.some((x) => x.id === st.cur?.col) ? pk(st.cur) : null;
  const first = items[0] && cols[0] ? pk({ row: items[0].id, col: cols[0].id }) : "";
  return { cols, edges: pinEdges(cols), role: roles(cols), rows, items, pick: !!b.select && b.rows.length > 0, sel, all: sel > 0 && sel === items.length, handles, ed: !!b.edit, tab: cur ?? first };
}

function open(v: View, p: Pos, typed: string | null = null) {
  const td = cellAt(v, p);
  const now = v.st.open !== null && pk(v.st.open) === pk(p);
  if (!v.b.edit || !td || now || td.getAttribute("aria-disabled") === "true" || sent(v, p.row, p.col) !== undefined || !rules.word(v.b, { row: p.row, column: p.col })) return;
  if (v.b.columns.some((x) => x.id === p.col && x.kind === "check")) return typed === null ? flip(v, p) : undefined;
  if (typed === null && v.b.columns.some((x) => x.id === p.col && x.kind === "pick")) return void (v.st.pick = `c\n${pk(p)}`);
  v.st.open = { ...p, typed };
}

function keys(v: View): Attrs {
  const onKeyDown = (e: KeyboardEvent) => {
    const page = Math.max(1, Math.floor(viewHeight(v.st.view) / 44));
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-page, 0], PageDown: [page, 0], Home: [-Infinity, 0], End: [Infinity, 0] };
    const td = e.target instanceof Element ? e.target.closest<HTMLElement>("td[data-c]") : null;
    const row = td?.parentElement?.dataset["id"], col = td?.dataset["c"];
    if (!td || !row || !col || td.closest(".tbl") !== v.box.current) return;
    const p = { row, col }, d = shows(v);
    if (tryFillKey(e, v.b, d.rows, p, (val, ids) => ((v.st.open = null), (v.st.cur = p), (v.st.focus = true), sendFill(v, col, val, ids)))) return;
    if (e.target !== td) return;
    const m = moves[e.key], ids = along(d.rows, col), cols = d.cols.map((i) => i.id);
    if (m) (v.st.cur = { row: fit(ids, row, m[0]), col: fit(cols, col, m[1]) }), (v.st.focus = true), reveal(v, d, v.st.cur.row);
    else if (e.key === "Enter" || (e.key === " " && v.b.columns.some((x) => x.id === col && x.kind === "check"))) open(v, p);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== " ") open(v, p, e.key);
    else return;
    e.preventDefault();
    v.draw();
  };
  const onClick = (e: MouseEvent) => {
    const td = e.target instanceof Element ? e.target.closest<HTMLElement>("td[data-c]") : null;
    const row = td?.parentElement?.dataset["id"];
    if (!td || !row || !td.dataset["c"] || td.closest(".tbl") !== v.box.current || td.querySelector(".tbi, .mnu") || (e.target instanceof Element && e.target.closest(".mnu, .tbfh, .tba"))) return;
    v.st.cur = { row, col: td.dataset["c"] };
    open(v, v.st.cur);
    v.draw();
  };
  return { onKeyDown, onClick };
}

function field(v: View, r: TableRow, x: Column, typed: boolean, ing: boolean): ReactNode[] {
  const val = cellValue(at(r, x.id));
  if (!typed) return x.kind === "act" && isAct(val) ? [actBtn(val, v.b.id, v.cx)] : [shown(x, at(r, x.id))];
  if (x.kind === "check") return [box(v, r, x, val === true, true)];
  if (x.kind !== "pick") return ing ? input(v, r, x, true) : [];
  const choose = () => ((v.st.pick = `f\n${pk({ row: r.id, col: x.id })}`), v.draw());
  return [h("button", "", { key: "pick", type: "button", onClick: choose }, h("span", "", null, shown(x, at(r, x.id)))), picker(v, r, x, true)];
}

function sheet(v: View, d: Shown): ReactNode {
  const { b, st } = v;
  const r = d.items.find((i) => i.id === st.sheet);
  if (!r) return null;
  const g = [...d.rows].reverse().find((x, i, all) => x.group && all.indexOf(r) < i);
  const mine = g ? itemsOf(d.rows, d.rows.indexOf(g)) : [];
  const where = g ? h("span", "shp", null, `${named(b, g)} · ${mine.indexOf(r) + 1} of ${mine.length}`) : null;
  const tap = r.tap;
  const top = h("div", "b-sheet__head", null, h("b", "b-sheet__title", null, named(b, r), where), tap ? btn("open", "", undefined, undefined, { onClick: () => v.tap(tap) }) : null, btn("done", "", undefined, undefined, go(v, () => (st.sheet = ""))));
  const fields = b.columns.map((x) => {
    const k = role(b, x), u = unit(x), typed = k === "ed" && !r.fixed, out = sent(v, r.id, x.id) !== undefined, tickable = typed && x.kind === "check";
    const ing = typed && !tickable && x.kind !== "pick" && !out && rules.word(b, { row: r.id, column: x.id }) !== null;
    const bad = ing && st.bad.has(`f\n${pk({ row: r.id, col: x.id })}`);
    const flips = tickable ? { onClick: () => flip(v, { row: r.id, col: x.id }) } : null;
    const into = sheetNode(field(v, r, x, typed, ing), typed && !tickable && x.kind !== "pick", cellBadge(at(r, x.id)), ing, bad, flips);
    const fd = typed && fillScope(b, x) ? fillButton(b, d.rows, r, x, () => shows(v).rows.find((i) => i.id === r.id), (val, ids) => sendFill(v, x.id, val, ids)) : null;
    const cls = [out ? "sent" : "", k === "app" && waits(v, r) ? "wait" : ""].filter(Boolean).join(" ");
    return h("label", `fd shf ${atEnd(x) ? "end" : "start"}`, { className: cls || undefined }, h("span", "fk", null, x.label, u ? h("span", "tbu", null, u) : null), into, fd);
  });
  return h("div", "tbsh", { key: `sheet${st.gen}` }, h("div", "b-sheet__card", { role: "dialog", "aria-label": `Edit ${named(b, r)}` }, top, ...fields));
}

function state(b: Table, cx: Ctx, st: St): St {
  syncTableFilters(b, cx.store, cx.screen, st);
  if (st.b === b) return st;
  const now = new Map(b.rows.map((r) => [r.id, JSON.stringify(r)]));
  if (st.seen.size && JSON.stringify([...now]) !== JSON.stringify([...st.seen])) {
    st.changed = new Set(b.rows.filter((r) => st.seen.get(r.id) !== now.get(r.id)).map((r) => r.id));
    st.fresh = new Set([...st.changed].filter((r) => !st.seen.has(r)));
    st.no = "";
  }
  return Object.assign(st, { b, seen: now, gen: st.gen + 1, open: null, jump: true });
}

const init = (b: Table, cx: Ctx, l: Layout): St => {
  const f = syncTableFilters(b, cx.store, cx.screen);
  return { b: null, gen: 0, sort: b.sort ?? null, q: f.q, hidden: new Set(l.hidden), order: l.order, ...(l.density ? { density: l.density } : {}), widths: { ...l.widths }, filters: f.filters, fSeen: f.fSeen, sel: new Set(), menu: "", seen: new Map(), changed: new Set(), fresh: new Set(), cur: null, focus: false, typed: null, fill: null, no: "", sheet: "", open: null, pick: "", bad: new Set(), fields: new Map(), top: 0, view: 0, hs: new Heights(44), jump: false };
};

/// A table as the HTML renderer draws one; its reorder and cell edit run on the same gesture driver, wired from refs.
export function table({ b, hooks }: V<Table>) {
  const cx = useContext(Cx);
  const live = useRef(cx);
  live.current = cx;
  const keep = useRef(new Map<string, Held>());
  const wired = useRef(new WeakSet<Element>());
  const box = useRef<HTMLDivElement>(null);
  const kept = useRef<St | null>(null);
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const k = b.id ? `b:table:${cx.screen}:${b.id}` : null;
  const st = state(b, cx, (kept.current ??= init(b, cx, (k ? readLayout(cx.store.get(k)) : null) ?? layoutOf(b))));
  const save = () => k && cx.store.put(k, JSON.stringify(layout(st)));
  const sought = cx.seek[b.id ?? ""];
  if (sought) st.q = sought.q;
  const v: View = { b, lang: cx.locale.lang, cx, c: { act: (a) => live.current.act(a), held: keep.current }, tap: (t) => live.current.tap(t), unseek: () => sought && cx.put(sought.name, ""), keep: () => void save(), st, box, wired: wired.current, draw, win: null, lines: [] };
  useLayoutEffect(() => frameFades(box.current?.querySelector<HTMLElement>(".tb-frame"), b.columns.some((x) => x.pin)));
  const d = shows(v);
  const { port, count } = useWindow(v, d);
  useLayoutEffect(() => {
    if (!st.focus || !st.cur) return;
    st.focus = false;
    cellAt(v, st.cur)?.focus();
  });
  const lead = (d.handles ? 1 : 0) + (d.pick ? 1 : 0);
  const dens = densityOf(b, st);
  const t = h("table", "", { role: d.ed ? "grid" : undefined, "aria-rowcount": count }, h("caption", "", null, b.title ?? "Table"), colgroup(d.cols, lead, st.widths), head(v, d), body(v, d, cx), foot(v, d));
  const fades = ["s", "e", "t", "b"].map((e) => h("i", `tb-fade ${e}`, { key: e, "aria-hidden": "true" }));
  const cls = ["tbl as-surface", d.sel > 0 ? "bulk" : "", b.edit || b.reorder ? "ed" : ""].filter(Boolean).join(" ");
  return h("div", cls, { ...hooks, ref: box, "data-phone": b.phone === "grid" ? "grid" : undefined, "data-density": dens !== "default" ? dens : undefined, "data-virtual": port ? "true" : undefined }, ...bar(v, d), h("div", "tb-frame", { key: `w${st.gen}` }, h("div", "tbw", port, t), ...fades), fillBar(b, st.fill), sheet(v, d));
}
