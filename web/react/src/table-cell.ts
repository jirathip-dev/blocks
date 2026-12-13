import type { MouseEvent, ReactNode } from "react";
import type { Cell, Column, Table, TableRow } from "../../src/core/index.ts";
import { atEnd, type CellEdit, cellText, chunks, fillStatus, fillTargets } from "../../src/core/kind/table.ts";
import { commitFill, type Fill, wireFill } from "../../src/gesture.ts";
import { pin } from "./columns.ts";
import { btn } from "./draw.ts";
import { type Attrs, h } from "./h.ts";

/// A cell's place: its row and column ids.
export type Pos = { row: string; col: string };

const thai = () => document.documentElement.lang.startsWith("th");
export const shown = (c: Column, v: Cell | undefined) => cellText(c, v, thai());
export const pk = (p: Pos) => `${p.row}\n${p.col}`;
export const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
export const isEdit = (v: unknown): v is CellEdit => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;

export function cell(tag: "td" | "th", c: Column, part: string, kids: ReactNode[], blank: boolean, attrs: Attrs = {}) {
  const cls = `${atEnd(c) ? "end" : "start"} k-${c.kind} p-${part}${c.width ? " w" : ""}${blank ? " nil" : ""}${pin(c)}`;
  return h(tag, cls, { "data-l": c.label, ...attrs, style: c.width ? { "--w": `${c.width}ch` } : undefined }, ...kids);
}

export function slide(b: Table, box: Element | null, order: string[] | null, g: string): void {
  const trs = Array.from(box?.querySelectorAll<HTMLElement>("tbody>tr") ?? []);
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

/// Renders the drag-status bar for an active fill preview, or null when idle.
export function fillBar(b: Table, f: Fill | null): ReactNode {
  const col = f && f.rows.length ? b.columns.find((c) => c.id === f.col) : undefined;
  if (!f || !col) return null;
  return h("div", "tbfs", { role: "status", "aria-live": "polite" }, fillStatus(col, f.value, f.rows.length, thai()));
}

type FillOps = { box: () => Element | null; rows: () => TableRow[]; b: () => Table; row: string; col: string; show: (f: Fill | null) => void; send: (v: Cell, ids: string[]) => void };
const liveFill = new WeakMap<HTMLElement, FillOps>();

/// Renders and wires the corner drag handle on a fillable cell.
export function fillHandle(ops: FillOps): ReactNode {
  const wire = (el: HTMLSpanElement | null) => {
    if (!el) return;
    const first = !liveFill.has(el);
    liveFill.set(el, ops);
    if (!first) return;
    wireFill(el, {
      box: () => liveFill.get(el)?.box() ?? null,
      rows: () => liveFill.get(el)?.rows() ?? [],
      b: () => liveFill.get(el)?.b() ?? ops.b(),
      row: ops.row,
      col: ops.col,
      show: (f) => liveFill.get(el)?.show(f),
      send: (v, ids) => liveFill.get(el)?.send(v, ids),
    });
  };
  return h("span", "tbfh", { key: "fh", "aria-hidden": "true", title: "Drag to fill down (Ctrl/⌘+D)", ref: wire });
}

/// Renders the phone edit-sheet "Fill down" button for a fillable field.
export function fillButton(b: Table, rows: TableRow[], r: TableRow, x: Column, liveRow: () => TableRow | undefined, send: (v: Cell, ids: string[]) => void): ReactNode {
  const targets = fillTargets(b, rows, r.id, x.id);
  if (!targets.length) return null;
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    commitFill(b, liveRow() ?? r, x, e.currentTarget.parentElement?.querySelector<HTMLInputElement>(".tbi") ?? null, targets, send);
  };
  const onMouseDown = (e: MouseEvent<HTMLButtonElement>) => e.preventDefault();
  return btn("Fill down", "shfd", undefined, undefined, { key: "fd", "aria-label": `Fill down ${x.label}`, onMouseDown, onClick });
}
