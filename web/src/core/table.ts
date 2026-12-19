import type { Act, Cell, CellBadge, CellValue, Column, DressedCell, TableRow } from "../gen/types.ts";

/// A currency code's sign, as the crate's `table::sign`: `THB` is ฿, `USD` $, `EUR` €; another code has none.
export const SIGN: Record<string, string> = { THB: "฿", USD: "$", EUR: "€" };

export const at = (r: TableRow, id: string): Cell | undefined => r.cells[id];
const isDressed = (v: Cell | undefined): v is DressedCell => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;
/// Whether a plain cell value is an `Act` button cell.
export const isAct = (v: CellValue | undefined): v is Act => typeof v === "object" && v !== null && !Array.isArray(v) && "label" in v;
/// A cell's underlying value, unwrapped from any badge or sub line.
export const cellValue = (v: Cell | undefined): CellValue | undefined => (isDressed(v) ? v.value : v);
/// A cell's per-cell badge, if any.
export const cellBadge = (v: Cell | undefined): CellBadge | undefined => (isDressed(v) ? (v.badge ?? undefined) : undefined);
/// The smaller muted line under a cell's value, if any.
export const cellSub = (v: Cell | undefined): string | undefined => (isDressed(v) ? (v.sub ?? undefined) : undefined);
/// Keeps an existing cell's badge and sub line when previewing or holding an edited value.
export const keepDress = (was: Cell | undefined, next: Cell): Cell => {
  const v = cellValue(next);
  return isDressed(was) && v !== undefined ? { ...was, value: v } : next;
};
export const unit = (c: Column) => (c.kind === "money" ? (c.currency ? (SIGN[c.currency] ?? c.currency) : null) : c.unit);
const grouped = (v: number, d: number, fixed: boolean) => v.toLocaleString("en-US", { minimumFractionDigits: fixed ? d : 0, maximumFractionDigits: d });
export const number = (c: Column, v: number) => grouped(v, c.digits ?? 2, c.kind === "money");

export function total(c: Column, rows: TableRow[]): [string, string] | null {
  const cells = rows.map((r) => cellValue(at(r, c.id))).filter((v) => v !== undefined);
  const vs = cells.filter((v) => typeof v === "number");
  const sum = vs.reduce((a, v) => a + v, 0);
  if (!c.total) return null;
  if (c.total === "count") return ["count", String(cells.length)];
  if (!vs.length) return ["", "—"];
  return c.total === "avg" ? ["avg", grouped(sum / vs.length, 1, false)] : ["", number(c, sum)];
}
