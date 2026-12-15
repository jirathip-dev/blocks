import type { Column, RowDetail, Table, TableRow } from "../gen/types.ts";
import { named } from "../core/kind/table.ts";
import { kids } from "./block.ts";
import type { Ctx } from "./ctx.ts";
import { btn, h } from "./dom.ts";

const detailOf = (r: TableRow, x: Column | null): RowDetail | undefined => r.detail?.find((d) => (d.column ?? null) === (x?.id ?? null));

function toggle(b: Table, r: TableRow, d: RowDetail, x: Column | null, label: string, c: Ctx): HTMLElement {
  const open = d.open === true;
  const f = btn(label, x ? "tbxp" : "tbfd", undefined, "fold");
  f.setAttribute("aria-label", `${open ? "Close" : "Open"} ${x ? `${x.label} of ` : ""}${named(b, r)}`);
  f.setAttribute("aria-expanded", String(open));
  const values = { row: r.id, ...(x ? { column: x.id } : {}), open: !open };
  f.onclick = (e) => (e.stopPropagation(), void c.act({ action: "fold", block: b.id, values }, f));
  return f;
}

/// Puts the detail toggle into a row's cell: a cell that opens its own detail becomes the toggle, the first cell leads with the row's.
export function opener(b: Table, r: TableRow, x: Column, first: boolean, td: HTMLElement, c: Ctx): void {
  if (r.group) return;
  const own = detailOf(r, x);
  if (own) td.replaceChildren(toggle(b, r, own, x, td.textContent ?? "", c));
  const row = first ? detailOf(r, null) : undefined;
  if (row) td.prepend(toggle(b, r, row, null, row.open === true ? "▾" : "▸", c));
}

/// The open details right under a row: each a full-width row drawing its blocks.
export function details(r: TableRow, span: number, c: Ctx): HTMLElement[] {
  return (r.detail ?? []).filter((d) => d.open === true).map((d) => {
    const td = Object.assign(h("td", "", ...kids(d.blocks, c)), { colSpan: span });
    const tr = h("tr", "tbdt", td);
    tr.dataset["id"] = `${r.id}/${d.column ?? ""}`;
    return tr;
  });
}
