import type { Field, LineItem, Lines, Lit, RowError } from "../../gen/types.ts";
import { evaluate } from "../eval.ts";

/// A decimal as a whole count of minor units, rounded half up, as the crate's site writer: never a float sum.
export function minor(v: unknown, scale: number): number | null {
  const s = typeof v === "number" || typeof v === "string" ? String(v) : "";
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s.replace(/[,\s]/g, ""));
  const [int, frac] = [m?.[2] ?? "", m?.[3] ?? ""];
  if (!m || (!int && !frac)) return null;
  const n = Number(int + frac.padEnd(scale, "0").slice(0, scale)) + (frac.charAt(scale) >= "5" ? 1 : 0);
  return m[1] === "-" ? -n : n;
}

/// Minor units as grouped money with `scale` decimals.
export function money(m: number, scale: number): string {
  const d = String(Math.abs(m)).padStart(scale + 1, "0");
  const int = d.slice(0, d.length - scale).replace(/\B(?=(\d{3})+$)/g, ",");
  return `${m < 0 ? "-" : ""}${int}${scale ? "." + d.slice(d.length - scale) : ""}`;
}

const lit = (v: unknown): Lit => {
  const t = typeof v === "string" ? v.replace(/[,\s]/g, "") : "";
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return Number(t);
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? v : null;
};

/// What every renderer reads of a lines block: it, its drafted rows, its scale and its summed columns.
export type Sheet = { b: Lines; d: { rows: LineItem[] }; scale: number; sums: Set<string> };

export const hint = (x: Field) => ("placeholder" in x && typeof x.placeholder === "string" ? x.placeholder : undefined);
export const label = (x: Field) => x.label ?? x.name;
export const num = (k: Sheet, x: Field) => k.sums.has(x.name) || ("keyboard" in x && x.keyboard === "number");
export const ro = (k: Sheet, x: Field) => x.enabled === false || k.b.calc?.[x.name] != null;
export const fixed = (k: Sheet) => k.b.add == null;
export const errors = (k: Sheet) => (k.b.errors ?? []).filter((e) => e.row == null || k.d.rows.some((r) => r.id === e.row));
export const note = (r: LineItem) => r.kind === "note";
export const folds = (k: Sheet, r: LineItem) => !note(r) && Boolean(k.b.detail?.length || r.blocks?.length);
export const tools = (k: Sheet) => !fixed(k) || k.d.rows.some((r) => note(r) || folds(k, r) || Boolean(r.menu?.length));
/// A cell's mark: `err` for an error that holds the submit, `warn` for a warn mark, else none.
export const mark = (es: RowError[], name?: string) => {
  const on = es.filter((e) => name == null || e.name === name);
  if (on.some((e) => e.tone !== "warn")) return "err";
  return on.length ? "warn" : "";
};
/// The rows left once the row `id` and every row under it are removed.
export function drop(rows: LineItem[], id: string): LineItem[] {
  const gone = new Set([id]);
  for (const r of rows) if (r.parent != null && gone.has(r.parent)) gone.add(r.id);
  return rows.filter((r) => !gone.has(r.id));
}

function cell(k: Sheet, r: LineItem, x: Field): unknown {
  const calc = k.b.calc?.[x.name];
  if (calc == null) return r.values[x.name];
  const state: Record<string, Lit> = {};
  for (const [n, v] of Object.entries(r.values)) state[n] = lit(v);
  return evaluate(calc, state);
}

/// A cell as its line shows it: a sum as money, else its value or a dash.
export function shown(k: Sheet, r: LineItem, x: Field): string {
  const v = cell(k, r, x);
  const m = minor(v, k.scale);
  if (k.sums.has(x.name) && m !== null) return money(m, k.scale);
  return v == null || v === "" ? "—" : String(v);
}

/// The name of the second text a text column stacks under its own in each cell, if it has one.
export const under = (x: Field): string | null => (x.type === "text" && "under" in x && typeof x.under === "string" ? x.under : null);

function sent(k: Sheet, r: LineItem) {
  const own = { id: r.id, ...(r.parent == null ? {} : { parent: r.parent }) };
  if (note(r)) return { ...own, kind: "note", values: { note: r.values["note"] ?? "" } };
  const all = [...k.b.columns, ...(k.b.detail ?? [])];
  const stacked = all.flatMap((x) => under(x) ?? []).map((n) => [n, r.values[n] ?? ""]);
  return { ...own, values: Object.fromEntries([...all.map((x) => [x.name, cell(k, r, x) ?? ""]), ...stacked]) };
}

export const rows = (k: Sheet) => k.d.rows.map((r) => sent(k, r));
export const total = (k: Sheet, n: string) =>
  k.d.rows.filter((r) => !note(r)).reduce((t, r) => t + (minor(cell(k, r, k.b.columns.find((x) => x.name === n) ?? { type: "text", name: n }), k.scale) ?? 0), 0);

/// Whether the debit and credit columns balance, and what the entry says of it.
export function balance(k: Sheet, [dr = "", cr = ""]: string[]): { off: boolean; say: string } {
  const name = (n: string) => (k.b.columns.find((x) => x.name === n)?.label ?? n).toLowerCase();
  const gap = total(k, dr) - total(k, cr);
  return { off: gap !== 0, say: gap ? `out of balance · ${name(gap > 0 ? cr : dr)} short by ${money(Math.abs(gap), k.scale)}` : `balanced · ${name(dr)} = ${name(cr)}` };
}

/// What holds the submit back: lines to fix, an error, an entry out of balance; empty when nothing does.
export function holds(k: Sheet, off: boolean): string {
  const errs = errors(k).filter((e) => e.tone !== "warn");
  const bad = new Set(errs.flatMap((e) => (e.row == null ? [] : [e.row]))).size;
  const fix = bad === 1 ? "fix 1 line" : `fix ${bad} lines`;
  const err = errs.length ? "fix the error" : "";
  return [bad ? fix : err, off ? "balance the entry" : ""].filter(Boolean).join(" and ");
}
