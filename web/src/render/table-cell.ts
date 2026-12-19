import type { Act, Cell, CellBadge, Column, GroupHead, Table, TableDensity, TableRow } from "../gen/types.ts";
import { fire, offable, sends, urlOf } from "./act.ts";
import type { Ctx } from "./ctx.ts";
import { btn, el, h } from "./dom.ts";
import { pin, type PinEdges, slideRows } from "../pin.ts";
import { at, cellValue, isAct } from "../core/table.ts";
import { atEnd as end, type CellEdit, cellText, fillScope, fillStatus, fillTargets, named, sparkPoints } from "../core/kind/table.ts";
import { toneVar } from "../core/text.ts";
import { commitFill, type Fill, wireFill } from "../gesture.ts";

/// A table cell's place: its row and column id.
export type Pos = { row: string; col: string };

const thai = () => document.documentElement.lang.startsWith("th");
export const shown = (c: Column, v: Cell | undefined) => cellText(c, v, thai());
export const pk = (p: Pos) => `${p.row}\n${p.col}`;
export const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
export const withTone = <E extends HTMLElement>(e: E, prop: string, t: string | null | undefined): E => { const tv = toneVar(t); if (tv) e.style.setProperty(prop, tv); return e; };

/// Renders an `Act` cell button whose click stops propagation so it does not trigger the row's tap.
export function actBtn(a: Act, block: string | null | undefined, c: Ctx): HTMLElement {
  const url = urlOf(a.tap);
  const cls = ["tba", a.style ?? "", a.tone ?? ""].filter(Boolean).join(" ");
  const x = withTone(offable(btn(a.label, cls, url, sends(a.tap, a.action)), a), "--tc", a.tone);
  x.onclick = (e) => {
    e.stopPropagation();
    if (!url) fire(a, x, c, block);
  };
  return x;
}
const NS = "http://www.w3.org/2000/svg";

function spark(x: Column, v: number[], said: string): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  const line = document.createElementNS(NS, "polyline");
  line.setAttribute("points", sparkPoints(v));
  svg.append(line);
  for (const [k, a] of Object.entries({ class: `tbsp ${x.tone ?? ""}`, viewBox: "0 0 100 24", preserveAspectRatio: "none", role: "img", "aria-label": said })) svg.setAttribute(k, a);
  const tv = toneVar(x.tone);
  if (tv) svg.setAttribute("style", `--tc:${tv}`);
  return svg;
}
export const isEdit = (v: unknown): v is CellEdit => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;

export function box(b: Table, r: TableRow, x: Column, on: boolean, live: boolean) {
  const i = Object.assign(el("input", "tbck"), { type: "checkbox", checked: on, disabled: !live, tabIndex: -1 });
  i.setAttribute("aria-label", `${x.label}, ${named(b, r)}`);
  i.onclick = (e) => e.preventDefault();
  return i;
}

export function kids(b: Table, r: TableRow, x: Column, typed: boolean, ctx: Ctx): (Element | string)[] {
  const raw = at(r, x.id), c = cellValue(raw), t = shown(x, raw);
  if (x.kind === "check" && (typeof c === "boolean" || typed)) return [box(b, r, x, c === true, typed)];
  if (c === undefined) return [];
  if (x.kind === "act" && isAct(c)) return [actBtn(c, b.id, ctx)];
  if (Array.isArray(c)) return x.kind === "spark" && c.length ? [spark(x, c, t)] : [t];
  if (typeof c === "object" && "text" in c) return [withTone(h("span", `tag ${c.tone ?? ""}`, t), "--tc", c.tone)];
  if (x.kind !== "bar") return [t];
  const max = x.max ?? Math.max(1, ...b.rows.map((row) => cellValue(at(row, x.id))).filter((n) => typeof n === "number"));
  const fill = el("i");
  fill.style.width = `${Math.min(1, Math.max(0, Number(c) / max)) * 100}%`;
  return [withTone(h("span", `tbb ${x.tone ?? ""}`, fill), "--tc", x.tone), t];
}

function badgeEl(b: CellBadge): HTMLElement {
  const e = withTone(h("span", b.tone ? `tag ${b.tone} tbdg` : "tag tbdg", b.text), "--tc", b.tone);
  if (b.hint) {
    e.title = b.hint;
    e.setAttribute("aria-description", b.hint);
  }
  return e;
}

export function wrapCell(kids: (Node | string)[], typed: boolean, badge: CellBadge | undefined, sub: string | undefined): (Node | string)[] {
  const under = sub ? [h("span", "tbsub", sub)] : [];
  if (!badge) return [...(typed ? [h("span", "tbf", ...kids)] : kids), ...under];
  const inner = typed ? h("span", "tbe", h("span", "tbf", ...kids)) : h("span", "tbtx", ...kids);
  return [h("span", "tbv", inner, badgeEl(badge)), ...under];
}

/// A group row's one cell across `span` columns: its fold toggle, label, muted meta and item count.
export function groupHead(g: GroupHead, lead: HTMLElement[], items: number, span: number): HTMLElement {
  const td = h("td", "start p-title tbgh", ...lead, h("span", "tbgl", g.label), ...(g.meta ? [h("span", "tbgm", g.meta)] : []), h("span", "tbgn", String(items)));
  td.colSpan = span;
  return td;
}

export function sheetVal(inner: (Node | string)[], typed: boolean, badge: CellBadge | undefined): [HTMLElement, HTMLElement] {
  if (!badge) {
    const into = h("span", "shv", ...inner);
    return [into, into];
  }
  const slot = h("span", typed ? "tbe" : "tbtx", ...inner);
  return [h("span", "shv has-bdg", slot, badgeEl(badge)), slot];
}

export function cell(tag: "td" | "th", c: Column, role: string, kids: (Node | string)[], blank: boolean, edges?: PinEdges, px?: number, wrap = false) {
  const sized = px !== undefined || !!c.width;
  const edge = edges && (edges.start === c.id || edges.end === c.id);
  const body = wrap && tag === "td" && sized && edge && kids.length ? [h("span", "tbtr", ...kids)] : kids;
  const e = h(tag, `${end(c) ? "end" : "start"} k-${c.kind} p-${role}${sized ? " w" : ""}${px !== undefined ? " rw" : ""}${c.highlight ? " hl" : ""}${blank ? " nil" : ""}${pin(c, edges)}`, ...body);
  e.dataset["l"] = c.label;
  if (px !== undefined) e.style.cssText = `--w:${px}px`;
  else if (c.width) e.style.cssText = `--w:${c.width}ch`;
  return e;
}

export const press = <E extends HTMLElement>(e: E, go: () => void): E => {
  e.onclick = go;
  return e;
};

export function sync(a: Element, b: Element): void {
  for (const n of a.getAttributeNames()) if (!b.hasAttribute(n)) a.removeAttribute(n);
  for (const n of b.getAttributeNames()) a.setAttribute(n, b.getAttribute(n) ?? "");
  a.replaceChildren(...b.childNodes);
}

export const slide = slideRows;

/// Builds the drag-status element for an active fill preview, or nothing when idle.
export function fillBar(b: Table, f: Fill | null): HTMLElement[] {
  const col = f && f.rows.length ? b.columns.find((c) => c.id === f.col) : undefined;
  if (!f || !col) return [];
  const bar = h("div", "tbfs", fillStatus(col, f.value, f.rows.length, thai()));
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  return [bar];
}

function fillHandle(o: { box: () => Element | null; rows: () => TableRow[]; b: () => Table; row: string; col: string; show: (f: Fill | null) => void; send: (v: Cell, ids: string[]) => void }): HTMLElement {
  const fh = Object.assign(el("span", "tbfh"), { title: "Drag to fill down (Ctrl/⌘+D)" });
  fh.setAttribute("aria-hidden", "true");
  wireFill(fh, o);
  return fh;
}

/// Marks a fillable cell with its scope, keyboard shortcut, and drag handle when targets exist.
export function attachFill(td: HTMLElement, allow: boolean, rows: TableRow[], o: { box: () => Element | null; rows: () => TableRow[]; b: () => Table; row: string; col: string; show: (f: Fill | null) => void; send: (v: Cell, ids: string[]) => void }): void {
  const b = o.b(), x = allow ? b.columns.find((c) => c.id === o.col) : undefined;
  const fs = x ? fillScope(b, x) : null;
  if (!fs) return;
  td.dataset["fill"] = fs;
  td.setAttribute("aria-keyshortcuts", "Control+D Meta+D Alt+ArrowDown");
  if (fillTargets(b, rows, o.row, o.col).length) td.append(fillHandle(o));
}

/// Builds the phone edit-sheet "Fill down" button for a fillable field.
export function fillButton(b: Table, rows: TableRow[], r: TableRow, x: Column, into: HTMLElement, liveRow: () => TableRow | undefined, send: (v: Cell, ids: string[]) => void): HTMLElement[] {
  const targets = fillTargets(b, rows, r.id, x.id);
  if (!targets.length) return [];
  const fd = btn("Fill down", "shfd");
  fd.setAttribute("aria-label", `Fill down ${x.label}`);
  fd.onmousedown = (e) => e.preventDefault();
  fd.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    commitFill(b, liveRow() ?? r, x, into.querySelector<HTMLInputElement>(".tbi"), targets, send);
  };
  return [fd];
}

export function activeResize(box: HTMLElement): string | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !box.contains(active) || !active.classList.contains("tbrs")) return null;
  return active.getAttribute("aria-label");
}

export function syncTableBox(box: HTMLElement, b: Table, items: number, sel: number, dens: TableDensity): void {
  if (box.dataset["seek"] != null) box.dataset["hits"] = `${items}/${b.rows.filter((r) => !r.group).length}`;
  box.classList.toggle("bulk", sel > 0);
  box.classList.toggle("ed", !!b.edit || !!b.reorder);
  if (b.phone === "grid") box.dataset["phone"] = "grid"; else delete box.dataset["phone"];
  if (dens !== "default") box.dataset["density"] = dens; else delete box.dataset["density"];
}

export function restoreTableFocus(box: HTMLElement, q: HTMLInputElement, focused: boolean, rs: string | null, restoreCell: () => void): void {
  if (focused) q.focus();
  if (rs) Array.from(box.querySelectorAll<HTMLElement>(".tbrs")).find((e) => e.getAttribute("aria-label") === rs)?.focus();
  restoreCell();
}

