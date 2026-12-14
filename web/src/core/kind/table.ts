import type { Cell, Column, SortDir, Table, TableDensity, TableRow } from "../../gen/types.ts";
import { evaluate } from "../eval.ts";
import type { Nudge, Rules } from "../gesture.ts";
import { at, cellValue, isAct, keepBadge, number } from "../table.ts";
import { value } from "../text.ts";

/// What a table's gesture grabs: one cell to type into, or a row id by its handle.
export type GridGrab = { row: string; column: string } | string;
/// What a cell edit gives, as the crate's `CellEdit`.
export type CellEdit = { row: string; column: string; value: Cell };
/// What a table's gesture gives: one cell's new value, or every row id in the new order.
export type GridChange = CellEdit | string[];

const STEPS: [string, Nudge][] = [
  ["Move up", { dir: "up" }],
  ["Move down", { dir: "down" }],
  ["Move to top", { dir: "up", big: true }],
  ["Move to bottom", { dir: "down", big: true }],
];
const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const THAI = "ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.".split(" ");

const option = (c: Column, value: string) => c.options?.find((o) => o.value === value);

/// A cell as drawn text, as the crate's `Column::shown`; `thai` writes a Buddhist-Era date's month in Thai.
export function shown(c: Column, v: Cell | undefined, thai = false): string {
  const u = cellValue(v);
  if (u === undefined) return "";
  if (typeof u === "boolean") return u ? "yes" : "no";
  if (Array.isArray(u)) return u.map((n) => number(c, n)).join(", ");
  if (isAct(u)) return u.label;
  if (typeof u === "object") return typeof u.text === "string" ? u.text : typeof u.text === "number" ? String(u.text) : "";
  if (typeof u === "number") return number(c, u);
  if (c.kind === "pick") return option(c, u)?.label ?? u;
  return c.kind === "date" ? dated(u, c.era === "be", thai) : u;
}

/// An ISO day in the date style, as the crate's `date`: `9 Dec 2026`; `be` adds 543 to the year and with `thai` writes the month in Thai.
export function dated(v: string, be: boolean, thai: boolean): string {
  const d = /^(\d+)-(\d+)-(\d+)$/.exec(v);
  const month = d && (be && thai ? THAI : MON)[Number(d[2]) - 1];
  return d && month ? `${Number(d[3])} ${month} ${Number(d[1]) + (be ? 543 : 0)}` : v;
}

/// The cell a typed text gives, as the crate's `Column::parse`; null when the column can't take it.
export function parse(c: Column, text: string): Cell | null {
  if (c.kind === "number" || c.kind === "money") {
    const t = text.replace(/[,\s]/g, "");
    return /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(t) ? Number(t) : null;
  }
  if (c.kind === "date") return /^\d{4}-\d{2}-\d{2}$/.test(text.trim()) ? text.trim() : null;
  if (c.kind === "check") return text.trim() === "true" ? true : text.trim() === "false" ? false : null;
  if (c.kind === "pick") return option(c, text.trim())?.value ?? null;
  return c.kind === "text" ? text : null;
}

/// Whether a column's cells are set through `edit`: `edit`, not worked out by `calc`, and a kind a text, a tick or a pick can give.
export const editable = (b: Table, c: Column) => c.edit === true && b.calc?.[c.id] == null && ["text", "number", "money", "date", "check", "pick"].includes(c.kind);
const fillable = (b: Table, c: Column) => editable(b, c) && c.fill !== false;
/// The fill scope of a fillable column (`"group"` or `"all"`), or null when fill-down is off.
export const fillScope = (b: Table, c: Column): "group" | "all" | null => (fillable(b, c) ? (c.fill === "all" ? "all" : "group") : null);

/// Row ids below `rowId` that filling down `colId` writes to, stopping at the next group row unless `fill` is `"all"`.
export function fillTargets(b: Table, rows: TableRow[], rowId: string, colId: string): string[] {
  const col = column(b, colId);
  if (!col || !fillable(b, col)) return [];
  const atRow = rows.findIndex((r) => r.id === rowId);
  if (atRow < 0) return [];
  const src = rows[atRow];
  if (!src || src.group === true || src.fixed === true || src.cells[colId] === undefined) return [];
  const all = col.fill === "all";
  const out: string[] = [];
  let isShut = false;
  for (let i = atRow + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    if (r.group === true) {
      if (!all) break;
      isShut = shut(r);
      continue;
    }
    if (isShut || r.fixed === true) continue;
    out.push(r.id);
  }
  return out;
}

/// The status line shown while dragging a fill handle over `count` target rows.
export const fillStatus = (c: Column, v: Cell, count: number, thai = false) => `${shown(c, v, thai)} → ${count} ${count === 1 ? "row" : "rows"} · release to fill · Escape cancels`;

/// A row's name: its first column's cell as drawn, else its id.
export const named = (b: Table, r: TableRow) => {
  const c = b.columns[0];
  return (c && shown(c, r.cells[c.id])) || r.id;
};

/// A row with each `calc` column worked out by `expr`, in column order; a group row as it is.
export function worked(b: Table, r: TableRow): TableRow {
  if (!b.calc || r.group) return r;
  const cells: Record<string, Cell> = { ...r.cells };
  for (const c of b.columns) {
    const e = b.calc[c.id];
    if (e == null) continue;
    const s = Object.fromEntries(
      Object.entries(cells).map(([k, v]) => {
        const u = cellValue(v);
        return [k, u === undefined || Array.isArray(u) || isAct(u) ? null : typeof u !== "object" ? u : typeof u.text === "string" || typeof u.text === "number" ? u.text : null];
      }),
    );
    const v = evaluate(e, s);
    if (typeof v === "number" || typeof v === "string") cells[c.id] = keepBadge(cells[c.id], v);
    else delete cells[c.id];
  }
  return { ...r, cells };
}

const head = (b: Table, id: string) => b.rows.some((r) => r.id === id && r.group === true);
const shut = (r: TableRow) => r.group === true && r.fold?.open === false;

function folded(b: Table, from: string[], g: string): [string[], Map<string, string[]>] {
  const seen: string[] = [];
  const hid = new Map<string, string[]>();
  let under: string | null = null;
  for (const id of from) {
    const r = b.rows.find((x) => x.id === id);
    if (head(b, id)) (under = r && shut(r) ? id : null), seen.push(id);
    else if (under !== null && id !== g) hid.set(under, [...(hid.get(under) ?? []), id]);
    else seen.push(id);
  }
  return [seen, hid];
}

const unfolded = (out: string[] | null, hid: Map<string, string[]>) => out && out.flatMap((id) => [id, ...(hid.get(id) ?? [])]);
/// A row's tint classes: `tn tn-<tone>`, else none.
export const tone = (r: TableRow) => (r.tone ? `tn tn-${r.tone}` : "");
/// The rows a view draws: a folded group's items left out.
export const drawn = (rows: TableRow[]) => {
  let off = false;
  return rows.filter((r) => (r.group ? ((off = shut(r)), true) : !off));
};
/// The ids of the drawn rows a cursor walks in a column: items, and group rows with a cell there.
export const along = (rows: TableRow[], col: string) => drawn(rows).flatMap((r) => (!r.group || r.cells[col] !== undefined ? [r.id] : []));
const row = (b: Table, id: string) => b.rows.find((r) => r.id === id);
const column = (b: Table, id: string) => b.columns.find((c) => c.id === id);

/// The rows before the first group row, then each group row with its items.
export function chunks(order: string[], isHead: (id: string) => boolean): [string[], string[][]] {
  const prefix: string[] = [];
  const out: string[][] = [];
  for (const id of order) {
    const last = out[out.length - 1];
    if (isHead(id)) out.push([id]);
    else if (last) last.push(id);
    else prefix.push(id);
  }
  return [prefix, out];
}

function itemTo(b: Table, from: string[], g: string, to: number): string[] | null {
  const rest = from.filter((i) => i !== g);
  const at = Math.min(to, rest.length);
  const first = rest.findIndex((i) => head(b, i));
  if (first >= 0 && at <= first) return null;
  rest.splice(at, 0, g);
  return rest;
}

function groupTo(b: Table, from: string[], g: string, to: number): string[] | null {
  const [prefix, all] = chunks(from, (i) => head(b, i));
  const at = all.findIndex((c) => c[0] === g);
  if (at < 0) return null;
  const [it = []] = all.splice(at, 1);
  all.splice(Math.min(to, all.length), 0, it);
  return [...prefix, ...all.flat()];
}

function rowsTo(b: Table, from: string[], g: string, n: number): string[] | null {
  const at = from.indexOf(g);
  if (at < 0) return null;
  const t = Math.max(0, at + n);
  if (!head(b, g)) return itemTo(b, from, g, t);
  const [prefix, all] = chunks(from, (i) => head(b, i));
  let start = prefix.length;
  let best: [number, number] = [Infinity, 0];
  const pick = (d: number, j: number): [number, number] => (d < best[0] || (d === best[0] && j < best[1]) ? [d, j] : best);
  all.filter((c) => c[0] !== g).forEach((c, j) => {
    best = pick(Math.abs(start - t), j);
    start += c.length;
  });
  best = pick(Math.abs(start - t), Math.max(0, all.length - 1));
  return groupTo(b, from, g, best[1]);
}

function nudged(b: Table, from: string[], g: string, by: Nudge): string[] | null {
  if (by.dir === "left" || by.dir === "right") return null;
  const up = by.dir === "up";
  let out: string[] | null;
  if (head(b, g)) {
    const [, all] = chunks(from, (i) => head(b, i));
    const at = all.findIndex((c) => c[0] === g);
    if (at < 0 || (up && !by.big && at === 0)) return null;
    out = groupTo(b, from, g, up ? (by.big ? 0 : at - 1) : by.big ? all.length - 1 : at + 1);
  } else {
    const at = from.indexOf(g);
    if (at < 0 || (up && !by.big && at === 0)) return null;
    out = itemTo(b, from, g, up ? (by.big ? from.findIndex((i) => head(b, i)) + 1 : at - 1) : by.big ? from.length : at + 1);
  }
  return out && out.join("\n") !== from.join("\n") ? out : null;
}

function place(b: Table, g: string, order: string[]): string {
  const r = row(b, g);
  const name = r ? named(b, r) : g;
  const [, all] = chunks(order, (i) => head(b, i));
  if (head(b, g)) return `${name}, ${all.findIndex((c) => c[0] === g) + 1} of ${all.length}`;
  const mine = all.find((c) => c.includes(g));
  const hr = mine?.[0] === undefined ? undefined : row(b, mine[0]);
  return mine && hr ? `${name}, ${mine.indexOf(g)} of ${mine.length - 1} in ${named(b, hr)}` : `${name}, ${order.indexOf(g) + 1} of ${order.length}`;
}

const free = (b: Table, id: string) => {
  const r = row(b, id);
  return r && r.fixed !== true ? r : undefined;
};

/// A table's rules, as the crate's `impl Rules for Table`: a cell's reach is the typed text, a row's a number of rows.
export const grid: Rules<Table, GridGrab, string | number, GridChange> = {
  word: (b, g) => {
    if (typeof g === "string") return b.reorder != null && free(b, g) ? "reorder" : null;
    const c = column(b, g.column);
    const r = free(b, g.row);
    return b.edit != null && r && c && editable(b, c) ? "edit" : null;
  },
  start: (b, g) => {
    if (!grid.word(b, g)) return null;
    if (typeof g === "string") return b.rows.map((r) => r.id);
    return { row: g.row, column: g.column, value: cellValue(row(b, g.row)?.cells[g.column]) ?? "" };
  },
  candidate: (b, g, reach) => {
    const s = grid.start(b, g);
    if (s === null) return null;
    if (typeof g === "string") {
      if (!Array.isArray(s) || typeof reach !== "number") return null;
      const [seen, hid] = folded(b, s, g);
      return unfolded(rowsTo(b, seen, g, reach), hid);
    }
    const c = column(b, g.column);
    const value = c && typeof reach === "string" ? parse(c, reach) : null;
    return value === null ? null : { row: g.row, column: g.column, value };
  },
  nudge: (b, g, from, by) => {
    if (!grid.word(b, g) || typeof g !== "string" || !Array.isArray(from)) return null;
    const [seen, hid] = folded(b, from, g);
    return unfolded(nudged(b, seen, g, by), hid);
  },
  steps: (b, g) => {
    const s = grid.start(b, g);
    return s ? STEPS.filter(([, n]) => grid.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, ch) => {
    if (Array.isArray(ch)) return typeof g === "string" ? place(b, g, ch) : "";
    const r = row(b, ch.row);
    const c = column(b, ch.column);
    return `${c?.label ?? ch.column}, ${r ? named(b, r) : ch.row}, ${c ? shown(c, ch.value) : ""}`;
  },
};

const numeric = (c: Column) => c.kind === "number" || c.kind === "money" || c.kind === "bar";
/// Whether a column's cells sit at the end: its `align`, else a number's do.
export const atEnd = (c: Column) => (c.align ?? (numeric(c) ? "end" : "start")) === "end";
/// A cell as a view draws it: a tag's own text, an act's label, else `shown`.
export const cellText = (c: Column, v: Cell | undefined, thai: boolean) => {
  const u = cellValue(v);
  if (isAct(u)) return u.label;
  return typeof u === "object" && !Array.isArray(u) ? value(u.text) : shown(c, v, thai);
};

function spark(v: number[]): [number, number][] {
  const lo = Math.min(...v), hi = Math.max(...v), last = v.length - 1;
  return v.map((n, i) => [last > 0 ? i / last : 0.5, hi > lo ? (n - lo) / (hi - lo) : 0.5]);
}
/// A spark line as an SVG polyline's points in a 100 by 24 box, y down.
export const sparkPoints = (v: number[]) => spark(v).map(([x, y]) => `${(x * 100).toFixed(1)},${((1 - y) * 24).toFixed(1)}`).join(" ");

const sortKey = (c: Column, v: Cell) => {
  const u = cellValue(v);
  return c.kind === "date" && typeof u === "string" ? u : cellText(c, v, false).toLowerCase();
};
const cmp = (c: Column, a: Cell, b: Cell) => {
  const ua = cellValue(a), ub = cellValue(b);
  return numeric(c) && typeof ua === "number" && typeof ub === "number" ? ua - ub : sortKey(c, a) < sortKey(c, b) ? -1 : sortKey(c, a) > sortKey(c, b) ? 1 : 0;
};

/// The rows sorted by `c` within each group, blanks last both ways; as sent with no column.
export function sorted(rows: TableRow[], c?: Column, dir?: SortDir): TableRow[] {
  if (!c) return rows;
  const by = (r: TableRow, s: TableRow) => {
    const a = at(r, c.id), b = at(s, c.id);
    if (a === undefined || b === undefined) return Number(a === undefined) - Number(b === undefined);
    return dir === "desc" ? cmp(c, b, a) : cmp(c, a, b);
  };
  const out: TableRow[] = [];
  let run: TableRow[] = [];
  for (const r of rows) {
    if (!r.group) run.push(r);
    else (out.push(...run.sort(by), r), (run = []));
  }
  return [...out, ...run.sort(by)];
}

/// The item rows under the group row at `i`, up to the next group row.
export const itemsOf = (rows: TableRow[], i: number) => {
  const n = rows.slice(i + 1).findIndex((r) => r.group);
  return rows.slice(i + 1, n < 0 ? undefined : i + 1 + n);
};

/// Each column's part of a phone row: its own `phone`, else the first text the title, the first tone (else pick) the tag, the act (else totalled number) the value.
export function roles(cols: Column[]): string[] {
  const r: (string | undefined)[] = cols.map((c) => c.phone ?? undefined);
  const claim = (part: string, ok: (c: Column) => boolean, pick: (free: number[]) => number | undefined) => {
    const i = r.includes(part) ? undefined : pick(cols.flatMap((c, i) => (r[i] === undefined && ok(c) ? [i] : [])));
    if (i !== undefined) r[i] = part;
  };
  claim("title", (c) => c.kind === "text", (f) => f[0]);
  claim("tag", (c) => c.kind === "tone", (f) => f[0]);
  claim("tag", (c) => c.kind === "pick", (f) => f[0]);
  claim("value", (c) => c.kind === "act", (f) => f[0]);
  claim("value", (c) => c.kind === "number" || c.kind === "money", (f) => f.filter((i) => cols[i]?.total).pop() ?? f.pop());
  return r.map((x) => x ?? "meta");
}

/// What a column's cells are to a view: typed into, worked out, the app's numbers, or none of those.
export const cellRole = (b: Table, x: Column) => (b.edit && editable(b, x) ? "ed" : b.calc?.[x.id] != null ? "fx" : x.kind === "number" || x.kind === "money" ? "app" : "");

/// Minimum interactive column width in pixels.
export const WIDTH_MIN = 72;
/// Maximum interactive column width in pixels.
export const WIDTH_MAX = 640;
/// Row density choices in display order.
export const DENSITIES: readonly [TableDensity, string][] = [
  ["compact", "Compact"],
  ["default", "Default"],
  ["comfortable", "Comfortable"],
];
/// Clamps a column width in pixels into `[72, 640]`.
export const clampWidth = (px: number) => Math.max(WIDTH_MIN, Math.min(WIDTH_MAX, Math.round(px)));
const isDensity = (v: unknown): v is TableDensity => v === "compact" || v === "default" || v === "comfortable";
/// A table's effective row density: layout override, else schema `density`, else `"default"`.
export const densityOf = (b: Table, l?: { density?: TableDensity | undefined }): TableDensity => l?.density ?? (isDensity(b.density) ? b.density : "default");
/// The innermost pinned column id on the start and end edges among `cols`.
export function pinEdges(cols: Column[]): { start: string | null; end: string | null } {
  let start: string | null = null;
  let end: string | null = null;
  for (const c of cols) {
    if (c.pin === "start") start = c.id;
    if (c.pin === "end" && end === null) end = c.id;
  }
  return { start, end };
}

/// A table's column layout a view keeps in its store: hidden columns, column order, row density and custom column widths.
export type Layout = { hidden: string[]; order: string[]; density?: TableDensity; widths?: Record<string, number> };
/// The values a facet filter keeps, by column id; a column with none set keeps every row.
export type Facets = Map<string, Set<string>>;

const edge = (c: Column) => (c.pin === "start" ? 0 : c.pin === "end" ? 2 : 1);

/// The layout as sent, as the crate's `Table::layout`: the columns marked `hide` hidden, no order set.
export const layoutOf = (b: Table): Layout => ({ hidden: b.columns.filter((x) => x.hide).map((x) => x.id), order: [] });

function readWidths(v: unknown): Record<string, number> | undefined {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return undefined;
  const out: Record<string, number> = {};
  for (const [k, raw] of Object.entries(v)) if (typeof raw === "number" && Number.isFinite(raw)) out[k] = clampWidth(raw);
  return Object.keys(out).length ? out : undefined;
}

/// A layout as a store keeps it, or null when it holds none.
export function readLayout(s: string | null): Layout | null {
  try {
    const v: unknown = s ? JSON.parse(s) : null;
    if (typeof v !== "object" || v === null) return null;
    const ids = (k: string) => {
      const x: unknown = Reflect.get(v, k);
      return Array.isArray(x) ? x.filter((i) => typeof i === "string") : [];
    };
    const rawDensity: unknown = Reflect.get(v, "density");
    const widths = readWidths(Reflect.get(v, "widths"));
    return { hidden: ids("hidden"), order: ids("order"), ...(isDensity(rawDensity) ? { density: rawDensity } : {}), ...(widths ? { widths } : {}) };
  } catch {
    return null;
  }
}

/// Every column in `l`'s order, as the crate's `Table::arranged`: the first first, then those `order` names, then the rest as sent.
export function arranged(b: Table, l: Layout): Column[] {
  const rank = (c: Column) => {
    const i = l.order.indexOf(c.id);
    return i < 0 ? Infinity : i;
  };
  return b.columns.map((c, i) => ({ c, k: i === 0 ? -1 : rank(c), i })).sort((x, y) => x.k - y.k || x.i - y.i).map((x) => x.c);
}

/// The columns a view draws, as the crate's `Table::laid`: the first always and the rest unless hidden, start pins first and end pins last.
export function laid(b: Table, l: Layout): Column[] {
  const first = b.columns[0]?.id;
  const cols = arranged(b, l).filter((c) => c.id === first || !l.hidden.includes(c.id));
  return cols.map((c, i) => ({ c, i })).sort((x, y) => edge(x.c) - edge(y.c) || x.i - y.i).map((x) => x.c);
}

/// `l` with column `id` moved `by` places in the arranged order, as the crate's `Table::moved`; the first column stays first.
export function moved(b: Table, l: Layout, id: string, by: number): Layout {
  const ids = arranged(b, l).map((c) => c.id);
  const at = ids.indexOf(id), to = at + by;
  if (at > 0 && to > 0 && to < ids.length) ids.splice(to, 0, ...ids.splice(at, 1));
  return { ...l, order: ids };
}

/// The header bands over `cols`, as the crate's `Table::banded`: each run of neighbours in one band is its label and span.
export function banded(b: Table, cols: Column[]): [string | null, number][] {
  if (!b.bands?.length) return [];
  const out: [string | null, number][] = [];
  for (const c of cols) {
    const band = b.bands.find((x) => x.columns.includes(c.id))?.label ?? null;
    const last = out[out.length - 1];
    if (last && band !== null && last[0] === band) last[1] += 1;
    else out.push([band, 1]);
  }
  return out;
}

/// A facet column's values, as the crate's `Table::facets`: each item row's cell as drawn, once, in the column's sort order.
export function facets(b: Table, c: Column): string[] {
  const cells = b.rows.flatMap((r) => (r.group || r.cells[c.id] === undefined ? [] : [r.cells[c.id]])).filter((v): v is Cell => v !== undefined);
  return [...new Set(cells.sort((x, y) => cmp(c, x, y)).map((v) => cellText(c, v, false)))];
}

/// Whether a row holds, in each column `chosen` sets values for, one of them as drawn, as the crate's `Table::faceted`.
export function faceted(b: Table, r: TableRow, chosen: Facets): boolean {
  return [...chosen].every(([id, vs]) => {
    const c = column(b, id);
    const v = r.cells[id];
    return !vs.size || !c || (v !== undefined && vs.has(cellText(c, v, false)));
  });
}
