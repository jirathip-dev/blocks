import type { Cell, Column, Fallback, Filter, FilterClause, FilterField, FilterKind, FilterOp, Lit, PickOption, SortDir, Table, TableRow } from "../../gen/types.ts";
import { at, cellValue, keepDress } from "../table.ts";
import { dated, facets, itemsOf, shown, sorted, worked } from "./table.ts";

const OPS: Record<FilterKind, readonly FilterOp[]> = {
  pick: ["is", "is_not"],
  text: ["is", "is_not", "contains"],
  number: ["gt", "lt", "between", "is", "is_not"],
  date: ["between", "gt", "lt", "is"],
  bool: ["is"],
};
const ARITY: Record<FilterOp, (n: number) => boolean> = { is: (n) => n > 0, is_not: (n) => n > 0, contains: (n) => n === 1, gt: (n) => n === 1, lt: (n) => n === 1, between: (n) => n === 2 };
const SIGNS: Record<string, string> = { THB: "฿", USD: "$", EUR: "€" };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isClause = (v: unknown): v is FilterClause =>
  isRec(v) && typeof v["field"] === "string" && typeof v["op"] === "string" && Array.isArray(v["values"]) && v["values"].every((x) => typeof x === "string");

/// The operators allowed for a filter field kind.
export const allowedOps = (kind: FilterKind): readonly FilterOp[] => OPS[kind];

/// The short human label drawn on a chip's operator segment.
export function opLabel(op: FilterOp): string {
  if (op === "is_not") return "is not";
  if (op === "gt") return ">";
  if (op === "lt") return "<";
  return op;
}

/// The operators offered for a field, intersecting optional `field.ops` with its kind's allowed operators.
export function opsFor(field: FilterField): readonly FilterOp[] {
  const base = allowedOps(field.kind);
  if (!field.ops?.length) return base;
  const kept = field.ops.filter((o) => base.includes(o));
  return kept.length ? kept : base;
}

/// Whether `op` is allowed for `field`.
export function allowsOp(field: FilterField, op: FilterOp): boolean {
  if (!allowedOps(field.kind).includes(op)) return false;
  return !field.ops || field.ops.includes(op);
}

/// The default operator when adding a clause on `field`.
export function defaultOp(field: FilterField): FilterOp {
  const first = field.ops?.[0];
  if (first && allowsOp(field, first)) return first;
  if (field.kind === "pick" || field.kind === "bool") return "is";
  if (field.kind === "text") return field.options?.length ? "is" : "contains";
  if (field.kind === "number") return "gt";
  if (field.kind === "date") return "between";
  return "is";
}

/// Cycles a chip's operator to the next compatible operator for its field and current values.
export function nextCompatibleOp(field: FilterField, clause: FilterClause): FilterClause | null {
  const ops = opsFor(field);
  if (ops.length < 2) return null;
  const start = Math.max(0, ops.indexOf(clause.op));
  const compat = (op: FilterOp): FilterClause | null => {
    if (op === clause.op || op === "between") return null;
    if ((op === "contains" || op === "gt" || op === "lt") && clause.values.length > 1) {
      return clause.op === "between" && clause.values[0] ? { ...clause, op, values: [clause.values[0]] } : null;
    }
    if (clause.op === "between" && clause.values[0]) return { ...clause, op, values: [clause.values[0]] };
    return { ...clause, op };
  };
  for (let step = 1; step < ops.length; step++) {
    const candidate = ops[(start + step) % ops.length];
    if (!candidate) continue;
    const next = compat(candidate);
    if (next) return next;
  }
  return null;
}

/// Parses a filter numeric input string (commas and spaces ignored) into a finite number, else null.
export function parseFilterNumber(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, "");
  if (!/^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/// Parses a boolean filter string (`true`/`yes`/`1` or `false`/`no`/`0`), else null.
export function parseFilterBool(raw: string): boolean | null {
  const s = raw.trim().toLowerCase();
  if (s === "true" || s === "yes" || s === "1") return true;
  if (s === "false" || s === "no" || s === "0") return false;
  return null;
}

function groupedNum(v: number, digits: number, fixed: boolean): string {
  const s = Math.abs(v).toFixed(digits);
  const [intPart = "0", fracRaw = ""] = s.split(".");
  const frac = fixed ? fracRaw : fracRaw.replace(/0+$/, "");
  const intGrouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const out = frac ? `${intGrouped}.${frac}` : intGrouped;
  return v < 0 && /[1-9]/.test(out) ? `-${out}` : out;
}

/// Formats a single value of `field` for display in a chip or picker; `thai` writes Buddhist-Era months in Thai.
export function formatFilterValue(field: FilterField, value: string, thai = false): string {
  if (field.kind === "pick" || field.kind === "text") {
    return field.options?.find((o) => o.value === value)?.label ?? value;
  }
  if (field.kind === "bool") {
    const b = parseFilterBool(value);
    if (b === null) return value;
    return b ? "yes" : "no";
  }
  if (field.kind === "date") return dated(value, field.era === "be", thai);
  if (field.kind === "number") {
    const n = parseFilterNumber(value);
    if (n === null) return value;
    if (field.currency) {
      const fixed = Math.abs(n - Math.trunc(n)) > 1e-9;
      return `${SIGNS[field.currency] ?? field.currency}${groupedNum(n, 2, fixed)}`;
    }
    const fmt = groupedNum(n, 2, false);
    return field.unit ? `${fmt} ${field.unit}` : fmt;
  }
  return value;
}

/// Formats a clause's values as `[shortLabel, fullTitle]`.
export function formatClauseValues(field: FilterField, clause: FilterClause, thai = false): [string, string] {
  if (clause.op === "between" && clause.values.length >= 2) {
    const a = formatFilterValue(field, clause.values[0] ?? "", thai);
    const b = formatFilterValue(field, clause.values[1] ?? "", thai);
    const both = `${a} – ${b}`;
    return [both, both];
  }
  const parts = clause.values.map((v) => formatFilterValue(field, v, thai));
  const full = parts.join(", ");
  const short = parts.length > 2 ? `${parts[0] ?? ""}, ${parts[1] ?? ""} +${parts.length - 2}` : full;
  return [short, full];
}

/// Merges `next` into `active`: same `(field, op)` updates in place, a different op appends a new chip.
export function upsertClause(active: readonly FilterClause[], next: FilterClause): FilterClause[] {
  const idx = active.findIndex((c) => c.field === next.field && c.op === next.op);
  if (idx < 0) return [...active, next];
  return active.map((c, i) => {
    if (i !== idx) return c;
    if (next.op === "is" || next.op === "is_not") {
      const merged = [...c.values];
      for (const v of next.values) if (!merged.includes(v)) merged.push(v);
      return { ...c, values: merged };
    }
    return { ...c, values: [...next.values] };
  });
}

/// Builds the legacy `facets` map from active `is` clauses for export backward compatibility.
export function legacyFacets(active: readonly FilterClause[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const c of active) {
    if (c.op !== "is") continue;
    const list = out[c.field] ?? (out[c.field] = []);
    for (const v of c.values) if (!list.includes(v)) list.push(v);
  }
  return out;
}

function fieldFromColumn(b: Table, col: Column): FilterField | null {
  let kind: FilterKind;
  if (col.kind === "tone" || col.kind === "pick") kind = "pick";
  else if (col.kind === "text") kind = "text";
  else if (col.kind === "number" || col.kind === "money" || col.kind === "bar") kind = "number";
  else if (col.kind === "date") kind = "date";
  else if (col.kind === "check") kind = "bool";
  else return null;
  let options: PickOption[] | undefined;
  if (col.kind === "pick") options = col.options ?? undefined;
  else if (col.kind === "tone" || col.kind === "text") {
    const vals = facets(b, col);
    if (vals.length) options = vals.map((v) => ({ value: v, label: v }));
  }
  return {
    id: col.id,
    label: col.label,
    kind,
    ...(options ? { options } : {}),
    ...(col.unit ? { unit: col.unit } : {}),
    ...(col.currency ? { currency: col.currency } : {}),
    ...(col.era ? { era: col.era } : {}),
  };
}

/// Structured filter fields derived from `Column.facet: true` plus optional `Table.filters.fields`.
export function tableFilterFields(b: Table): FilterField[] {
  const extra = b.filters?.fields ?? [];
  const out: FilterField[] = [];
  for (const c of b.columns) {
    if (c.facet !== true) continue;
    const override = extra.find((f) => f.id === c.id);
    const derived = override ?? fieldFromColumn(b, c);
    if (derived) out.push(derived);
  }
  for (const f of extra) {
    if (!out.some((x) => x.id === f.id)) out.push(f);
  }
  return out;
}

function matchPick(col: Column, cell: Cell, clause: FilterClause): boolean {
  const plain = cellValue(cell);
  const raw = typeof plain === "string" ? plain : "";
  const disp = shown(col, cell, false);
  const hit = (v: string) => {
    const lo = v.toLowerCase();
    return lo === raw.toLowerCase() || lo === disp.toLowerCase();
  };
  if (clause.op === "is") return clause.values.some(hit);
  if (clause.op === "is_not") return !clause.values.some(hit);
  return false;
}

function matchText(col: Column, cell: Cell, clause: FilterClause): boolean {
  const disp = shown(col, cell, false).toLowerCase();
  if (clause.op === "is") return clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "is_not") return !clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "contains") return disp.includes((clause.values[0] ?? "").toLowerCase());
  return false;
}

function matchNumber(cell: Cell, clause: FilterClause): boolean {
  const plain = cellValue(cell);
  if (typeof plain !== "number" || !Number.isFinite(plain)) return false;
  if (clause.op === "gt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain > b;
  }
  if (clause.op === "lt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain < b;
  }
  if (clause.op === "between") {
    const lo = parseFilterNumber(clause.values[0] ?? "");
    const hi = parseFilterNumber(clause.values[1] ?? "");
    return lo !== null && hi !== null && plain >= lo && plain <= hi;
  }
  const targets = clause.values.map(parseFilterNumber).filter((n): n is number => n !== null);
  if (clause.op === "is") return targets.some((t) => Math.abs(plain - t) <= Number.EPSILON);
  if (clause.op === "is_not") return !targets.some((t) => Math.abs(plain - t) <= Number.EPSILON);
  return false;
}

function matchDate(cell: Cell, clause: FilterClause): boolean {
  const plain = cellValue(cell);
  if (typeof plain !== "string") return false;
  const d = plain.trim();
  if (!d) return false;
  if (clause.op === "between") {
    const lo = (clause.values[0] ?? "").trim();
    const hi = (clause.values[1] ?? "").trim();
    return lo !== "" && hi !== "" && d >= lo && d <= hi;
  }
  if (clause.op === "gt") return d > (clause.values[0] ?? "").trim();
  if (clause.op === "lt") return d < (clause.values[0] ?? "").trim();
  if (clause.op === "is") return clause.values.some((v) => d === v.trim());
  return false;
}

function matchBool(cell: Cell, clause: FilterClause): boolean {
  const plain = cellValue(cell);
  if (typeof plain !== "boolean" || clause.op !== "is") return false;
  return clause.values.map(parseFilterBool).some((t) => t === plain);
}

/// Evaluates whether a single table cell matches a structured filter clause.
export function cellMatchesClause(col: Column, cell: Cell | undefined, field: FilterField, clause: FilterClause): boolean {
  if (cell === undefined) return false;
  if (field.kind === "pick") return matchPick(col, cell, clause);
  if (field.kind === "text") return matchText(col, cell, clause);
  if (field.kind === "number") return matchNumber(cell, clause);
  if (field.kind === "date") return matchDate(cell, clause);
  if (field.kind === "bool") return matchBool(cell, clause);
  return true;
}

/// Evaluates whether a table row satisfies all active filter clauses.
export function matchesClauses(b: Table, r: TableRow, fields: readonly FilterField[], active: readonly FilterClause[]): boolean {
  return active.every((clause) => {
    const col = b.columns.find((c) => c.id === clause.field);
    const field = fields.find((f) => f.id === clause.field);
    if (!col || !field) return true;
    return cellMatchesClause(col, r.cells[col.id], field, clause);
  });
}

/// Evaluates whether a table row satisfies both the free-text search query and all active clauses.
export function matchesTable(b: Table, r: TableRow, fields: readonly FilterField[], active: readonly FilterClause[], query: string, thai = false): boolean {
  if (!matchesClauses(b, r, fields, active)) return false;
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const line = b.columns.map((c) => shown(c, r.cells[c.id], thai).toLowerCase()).join(" ");
  return words.every((w) => line.includes(w));
}

/// Counts matching table rows per option of `field` while applying all other active clauses and `query`.
export function facetCounts(b: Table, field: FilterField, fields: readonly FilterField[], active: readonly FilterClause[], query: string, thai = false): Map<string, number> {
  const out = new Map<string, number>();
  const col = b.columns.find((c) => c.id === field.id);
  if (!col) return out;
  const others = active.filter((c) => c.field !== field.id);
  for (const row of b.rows) {
    if (row.group) continue;
    const r = worked(b, row);
    if (!matchesTable(b, r, fields, others, query, thai)) continue;
    const cell = r.cells[col.id];
    if (cell === undefined) continue;
    const plain = cellValue(cell);
    const key = col.kind === "pick" && typeof plain === "string" ? plain : shown(col, cell, false);
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}

/// Extracts label tones per option value for tone columns so picker rows draw matching tone dots.
export function optionTones(b: Table, field: FilterField): Map<string, string> {
  const out = new Map<string, string>();
  const col = b.columns.find((c) => c.id === field.id);
  if (!col || col.kind !== "tone") return out;
  for (const row of b.rows) {
    const cell = row.cells[col.id];
    const plain = cellValue(cell);
    if (plain && typeof plain === "object" && !Array.isArray(plain) && typeof plain.tone === "string") {
      out.set(shown(col, cell, false), plain.tone);
    }
  }
  return out;
}

/// Validates filter fields and active clauses, matching Rust `validate_filter_clauses`.
export function validateFilterClauses(fields: readonly FilterField[], active: readonly FilterClause[]): string | undefined {
  const ids = new Set<string>();
  for (const f of fields) {
    if (!f.id.trim()) return "a filter field needs an `id`";
    if (ids.has(f.id)) return `two filter fields with the id ${f.id}`;
    ids.add(f.id);
  }
  for (const c of active) {
    const f = fields.find((x) => x.id === c.field);
    if (!f) return `filter clause names unknown field \`${c.field}\``;
    if (!allowsOp(f, c.op)) return `operator \`${c.op}\` is not allowed for field \`${c.field}\``;
    const nonEmpty = c.values.every((v) => v.trim() !== "");
    const countOk = nonEmpty && ARITY[c.op](c.values.length);
    if (!countOk) return `operator \`${c.op}\` on \`${c.field}\` has invalid values`;
    if (f.kind === "number" && !c.values.every((v) => parseFilterNumber(v) !== null)) return `number filter \`${c.field}\` has a non-numeric value`;
    if (f.kind === "date" && !c.values.every((v) => ISO.test(v.trim()))) return `date filter \`${c.field}\` requires ISO YYYY-MM-DD values`;
    if (f.kind === "bool" && !c.values.every((v) => parseFilterBool(v) !== null)) return `bool filter \`${c.field}\` requires boolean values`;
  }
  return undefined;
}

/// Returns the state keys declared by a named `filter` block for `check.ts`.
export function filterStateKeys(o: Record<string, unknown>): string[] {
  const name = typeof o["name"] === "string" ? o["name"] : "";
  if (!name) return [];
  const keys = [name, `${name}.query`];
  if (Array.isArray(o["fields"])) {
    for (const f of o["fields"]) {
      if (isRec(f) && typeof f["id"] === "string" && f["id"]) {
        keys.push(`${name}.${f["id"]}`, `${name}.${f["id"]}.op`);
      }
    }
  }
  return keys;
}

/// Computes the `State` literal entries for a named `filter` block.
export function filterStateEntries(name: string, fields: readonly FilterField[], active: readonly FilterClause[], query: string): Record<string, Lit> {
  const out: Record<string, Lit> = {
    [name]: active.length > 0 ? active.length : null,
    [`${name}.query`]: query ? query : null,
  };
  for (const f of fields) {
    const clause = active.find((c) => c.field === f.id);
    out[`${name}.${f.id}.op`] = clause ? clause.op : null;
    if (!clause) {
      out[`${name}.${f.id}`] = null;
    } else if (f.kind === "bool") {
      out[`${name}.${f.id}`] = parseFilterBool(clause.values[0] ?? "");
    } else if (f.kind === "number" && clause.values.length === 1) {
      const n = parseFilterNumber(clause.values[0] ?? "");
      out[`${name}.${f.id}`] = n !== null ? n : clause.values.join(",");
    } else {
      out[`${name}.${f.id}`] = clause.values.join(",");
    }
  }
  return out;
}

/// Parses persisted table filter clauses from storage, returning null on invalid JSON.
export function readStoredFilters(raw: string | null): FilterClause[] | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) && v.every(isClause) ? v : null;
  } catch {
    return null;
  }
}

/// Persists or clears table filter clauses in storage when the table is locally filtered.
export function saveTableFilters(
  b: Table,
  store: { put: (k: string, v: string | null) => void },
  screen: string,
  active: readonly FilterClause[],
): void {
  if (b.id && !b.filters?.action) store.put(`b:table-filters:${screen}:${b.id}`, active.length ? JSON.stringify(active) : null);
}

function initialFilters(b: Table, store: { get: (k: string) => string | null }, screen: string): readonly FilterClause[] {
  if (b.filters?.active) return b.filters.active;
  if (!b.id || b.filters?.action) return [];
  return readStoredFilters(store.get(`b:table-filters:${screen}:${b.id}`)) ?? [];
}

/// Resolves initial or updated table filter state from `b.filters` and local storage.
export function syncTableFilters(
  b: Table,
  store: { get: (k: string) => string | null },
  screen: string,
  prev?: { filters: FilterClause[]; q: string; fSeen: string },
): { filters: FilterClause[]; q: string; fSeen: string } {
  const fSeen = JSON.stringify([b.filters?.active ?? null, b.filters?.query ?? null]);
  if (!prev) return { filters: initialFilters(b, store, screen).map((x) => ({ ...x, values: [...x.values] })), q: b.filters?.query ?? "", fSeen };
  if (prev.fSeen !== fSeen) {
    prev.fSeen = fSeen;
    if (b.filters?.active != null) prev.filters = b.filters.active.map((x) => ({ ...x, values: [...x.values] }));
    if (b.filters?.query != null) prev.q = b.filters.query;
  }
  return prev;
}

/// Applies pending edits, typed preview, fill preview, and calc columns to a table row.
export function liveTableRow(
  b: Table,
  r: TableRow,
  sent: (row: string, col: string) => Cell | undefined,
  typed: { row: string; col: string; value: Cell } | null,
  fill: { col: string; rows: string[]; value: Cell } | null,
): TableRow {
  const cells = { ...r.cells };
  for (const x of b.columns) {
    const s = sent(r.id, x.id);
    if (s !== undefined) cells[x.id] = keepDress(r.cells[x.id], s);
  }
  if (typed?.row === r.id) cells[typed.col] = keepDress(r.cells[typed.col], typed.value);
  if (fill && fill.rows.includes(r.id)) cells[fill.col] = keepDress(r.cells[fill.col], fill.value);
  return r.group ? { ...r, cells } : worked(b, { ...r, cells });
}

/// Filters, sorts, and prunes selection on live table rows for both DOM and React table views.
export function projectTableRows(
  b: Table,
  cols: Column[],
  all: TableRow[],
  filters: readonly FilterClause[],
  q: string,
  sortCol: Column | undefined,
  dir: SortDir | undefined,
  sel: Set<string>,
  cellText: (x: Column, v: Cell | undefined) => string,
): { rows: TableRow[]; items: TableRow[]; sel: number } {
  const fields = tableFilterFields(b);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const server = !!b.filters?.action;
  const hit = (r: TableRow) => server || (matchesClauses(b, r, fields, filters) && words.every((w) => cols.some((x) => cellText(x, at(r, x.id)).toLowerCase().includes(w))));
  const kept = all.filter((r, i) => (r.group ? itemsOf(all, i).some(hit) : hit(r)));
  const rows = sorted(kept, sortCol, dir);
  const items = rows.filter((r) => !r.group);
  for (const s of sel) if (!items.some((r) => r.id === s)) sel.delete(s);
  return { rows, items, sel: sel.size };
}

/// Plain fallback summary for a `filter` block, matching `Filter::fallback` in Rust.
export function filterFallback(f: Filter): Fallback {
  const parts: string[] = [];
  for (const c of f.active ?? []) {
    const field = f.fields.find((x) => x.id === c.field);
    if (!field) continue;
    const [short] = formatClauseValues(field, c, false);
    parts.push(`${field.label} ${opLabel(c.op)} ${short}`);
  }
  const subtitle = parts.length ? parts.join(" · ") : (f.count ?? undefined);
  return subtitle !== undefined ? { title: "Filters", subtitle } : { title: "Filters" };
}

