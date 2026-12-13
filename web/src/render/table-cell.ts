import type { Cell, CellBadge, Column, Table, TableRow } from "../gen/types.ts";
import { btn, el, h } from "./dom.ts";
import { pin } from "./columns.ts";
import { atEnd as end, type CellEdit, cellText, chunks, fillScope, fillStatus, fillTargets, sparkPoints } from "../core/kind/table.ts";
import { toneVar } from "../core/text.ts";
import { commitFill, type Fill, wireFill } from "../gesture.ts";

/// A table cell's place: its row id and column id.
export type Pos = { row: string; col: string };

const thai = () => document.documentElement.lang.startsWith("th");
export const shown = (c: Column, v: Cell | undefined) => cellText(c, v, thai());
export const pk = (p: Pos) => `${p.row}\n${p.col}`;
export const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
export const withTone = <E extends HTMLElement>(e: E, prop: string, t: string | null | undefined): E => { const tv = toneVar(t); if (tv) e.style.setProperty(prop, tv); return e; };
const NS = "http://www.w3.org/2000/svg";

export function spark(x: Column, v: number[], said: string): SVGSVGElement {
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

function badgeEl(b: CellBadge): HTMLElement {
  const e = withTone(h("span", b.tone ? `tag ${b.tone} tbdg` : "tag tbdg", b.text), "--tc", b.tone);
  if (b.hint) {
    e.title = b.hint;
    e.setAttribute("aria-description", b.hint);
  }
  return e;
}

export function wrapCell(kids: (Node | string)[], typed: boolean, badge: CellBadge | undefined): (Node | string)[] {
  if (!badge) return typed ? [h("span", "tbf", ...kids)] : kids;
  const inner = typed ? h("span", "tbe", h("span", "tbf", ...kids)) : h("span", "tbtx", ...kids);
  return [h("span", "tbv", inner, badgeEl(badge))];
}

export function sheetVal(inner: (Node | string)[], typed: boolean, badge: CellBadge | undefined): [HTMLElement, HTMLElement] {
  if (!badge) {
    const into = h("span", "shv", ...inner);
    return [into, into];
  }
  const slot = h("span", typed ? "tbe" : "tbtx", ...inner);
  return [h("span", "shv has-bdg", slot, badgeEl(badge)), slot];
}

export function cell(tag: "td" | "th", c: Column, role: string, kids: (Node | string)[], blank: boolean) {
  const e = h(tag, `${end(c) ? "end" : "start"} k-${c.kind} p-${role}${c.width ? " w" : ""}${blank ? " nil" : ""}${pin(c)}`, ...kids);
  e.dataset["l"] = c.label;
  if (c.width) e.style.cssText = `--w:${c.width}ch`;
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

export function slide(b: Table, box: Element, order: string[] | null, g: string): void {
  const trs = Array.from(box.querySelectorAll<HTMLElement>("tbody>tr"));
  const [, all] = chunks(order ?? [], (i) => b.rows.some((r) => r.id === i && r.group));
  const lifted = order ? (all.find((c) => c[0] === g) ?? [g]) : [];
  let y = trs[0]?.offsetTop ?? 0;
  for (const e of trs) {
    e.style.transform = "";
    e.classList.toggle("lift", lifted.includes(e.dataset["id"] ?? ""));
  }
  for (const e of (order ?? []).flatMap((id) => trs.find((t) => t.dataset["id"] === id) ?? [])) {
    e.style.transform = `translateY(${y - e.offsetTop}px)`;
    y += e.offsetHeight;
  }
}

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
