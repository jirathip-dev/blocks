import type { MouseEvent, ReactNode } from "react";
import type { Column, RowDetail, Table, TableRow } from "../../src/core/index.ts";
import { named } from "../../src/core/kind/table.ts";
import { kids } from "./block.ts";
import { btn } from "./draw.ts";
import { h } from "./h.ts";

type Send = (action: string, values: Record<string, unknown>) => void;

const detailOf = (r: TableRow, x: Column | null): RowDetail | undefined => r.detail?.find((d) => (d.column ?? null) === (x?.id ?? null));

function toggle(b: Table, r: TableRow, d: RowDetail, x: Column | null, label: string, send: Send): ReactNode {
  const open = d.open === true;
  const values = { row: r.id, ...(x ? { column: x.id } : {}), open: !open };
  const attrs = { key: `fold:${x?.id ?? ""}`, "aria-label": `${open ? "Close" : "Open"} ${x ? `${x.label} of ` : ""}${named(b, r)}`, "aria-expanded": String(open), onClick: (e: MouseEvent) => (e.stopPropagation(), send("fold", values)) };
  return btn(label, x ? "tbxp" : "tbfd", undefined, "fold", attrs);
}

/// A row cell's content with its detail toggle: a cell that opens its own detail becomes the toggle, the first cell leads with the row's.
export function opener(b: Table, r: TableRow, x: Column, first: boolean, text: string, content: ReactNode[], send: Send): ReactNode[] {
  const own = detailOf(r, x), row = first ? detailOf(r, null) : undefined;
  const body = own ? [toggle(b, r, own, x, text, send)] : content;
  return row ? [toggle(b, r, row, null, row.open === true ? "▾" : "▸", send), ...body] : body;
}

/// The open details right under a row: each a full-width row drawing its blocks.
export function details(r: TableRow, span: number): ReactNode[] {
  const open = (r.detail ?? []).filter((d) => d.open === true);
  return open.map((d) => h("tr", "tbdt", { key: `${r.id}/${d.column ?? ""}`, "data-id": `${r.id}/${d.column ?? ""}` }, h("td", "", { colSpan: span }, ...kids(d.blocks))));
}
