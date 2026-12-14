import type { Act, BadgedCell, Cell, CellBadge, CellValue, Column, TableRow } from "../gen/types.ts";

/// A currency code's sign, as the crate's `table::sign`: `THB` is ฿, `USD` $, `EUR` €; another code has none.
export const SIGN: Record<string, string> = { THB: "฿", USD: "$", EUR: "€" };

export const at = (r: TableRow, id: string): Cell | undefined => r.cells[id];
const isBadged = (v: Cell | undefined): v is BadgedCell => typeof v === "object" && v !== null && !Array.isArray(v) && "badge" in v;
/// Whether a plain cell value is an `Act` button cell.
export const isAct = (v: CellValue | undefined): v is Act => typeof v === "object" && v !== null && !Array.isArray(v) && "label" in v;
/// A cell's underlying value, unwrapped from any per-cell badge.
export const cellValue = (v: Cell | undefined): CellValue | undefined => (isBadged(v) ? v.value : v);
/// A cell's per-cell badge, if any.
export const cellBadge = (v: Cell | undefined): CellBadge | undefined => (isBadged(v) ? v.badge : undefined);
/// Keeps an existing cell's badge when previewing or holding an edited value.
export const keepBadge = (was: Cell | undefined, next: Cell): Cell => {
  const b = cellBadge(was);
  const v = cellValue(next);
  return b && v !== undefined ? { value: v, badge: b } : next;
};
export const unit = (c: Column) => (c.kind === "money" ? (c.currency ? (SIGN[c.currency] ?? c.currency) : null) : c.unit);
const grouped = (v: number, d: number, fixed: boolean) => v.toLocaleString("en-US", { minimumFractionDigits: fixed ? d : 0, maximumFractionDigits: d });
export const number = (c: Column, v: number) => (c.kind === "money" ? grouped(v, 2, true) : grouped(v, c.digits ?? 2, false));

export function total(c: Column, rows: TableRow[]): [string, string] | null {
  const cells = rows.map((r) => cellValue(at(r, c.id))).filter((v) => v !== undefined);
  const vs = cells.filter((v) => typeof v === "number");
  const sum = vs.reduce((a, v) => a + v, 0);
  if (!c.total) return null;
  if (c.total === "count") return ["count", String(cells.length)];
  if (!vs.length) return ["", "—"];
  return c.total === "avg" ? ["avg", grouped(sum / vs.length, 1, false)] : ["", number(c, sum)];
}
