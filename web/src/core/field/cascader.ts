import type { CascaderField, CascaderOption } from "../../gen/types.ts";

const AUTO_SEARCH = 8;

/// One path a cascader can send: its options' values, then their labels.
export type CasPath = { values: string[]; labels: string[] };

const branch = (o: CascaderOption): boolean => (o.children?.length ?? 0) > 0;

/// The options along `path`, root first, as the crate's `CascaderField::walk`; null when a value is no child of the one before.
export function casWalk(x: CascaderField, path: string[]): CascaderOption[] | null {
  let level = x.options;
  const out: CascaderOption[] = [];
  for (const v of path) {
    const o = level.find((c) => c.value === v);
    if (!o) return null;
    out.push(o);
    level = o.children ?? [];
  }
  return out;
}

/// The join between a path's labels: `path_separator`, else ` / `.
export const casSeparator = (x: CascaderField): string => x.path_separator ?? " / ";

/// `path`'s labels, as its trigger shows them; empty when it is no path of the options.
export const casLabels = (x: CascaderField, path: string[]): string[] => (casWalk(x, path) ?? []).map((o) => o.label);

/// Every path it can send, as the crate's `CascaderField::paths`: each leaf, with `change_on_select` each branch too, greyed out ones left out.
export function casPaths(x: CascaderField): CasPath[] {
  const out: CasPath[] = [];
  const go = (level: CascaderOption[], at: CasPath) => {
    for (const o of level.filter((c) => !c.disabled)) {
      const here = { values: [...at.values, o.value], labels: [...at.labels, o.label] };
      if (!branch(o) || x.change_on_select) out.push(here);
      go(o.children ?? [], here);
    }
  };
  go(x.options, { values: [], labels: [] });
  return out;
}

/// Whether it draws its search box, as the crate's `CascaderField::searched`: `search`, else at least 8 choices in all.
export function casSearched(x: CascaderField): boolean {
  const count = (l: CascaderOption[]): number => l.reduce((n, o) => n + 1 + count(o.children ?? []), 0);
  return x.search ?? count(x.options) >= AUTO_SEARCH;
}

/// The paths whose joined labels hold every word of `q`, as the crate's `CascaderField::found`.
export function casFound(x: CascaderField, q: string): CasPath[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return casPaths(x).filter((p) => words.every((w) => p.labels.join(" ").toLowerCase().includes(w)));
}

/// The columns a cascader's menu shows for the opened `trail`: the root, then the children of each opened branch.
export function casColumns(x: CascaderField, trail: string[]): CascaderOption[][] {
  const out = [x.options];
  for (const o of casWalk(x, trail) ?? []) if (branch(o)) out.push(o.children ?? []);
  return out;
}

/// Whether picking option `o` sends its path: a leaf, or any choice with `change_on_select`.
export const casEnds = (x: CascaderField, o: CascaderOption): boolean => !o.disabled && (!branch(o) || !!x.change_on_select);

/// Whether `o` opens a column under it.
export const casOpens = (o: CascaderOption): boolean => !o.disabled && branch(o);

/// A path read from local state or a draft: a list of strings, else none.
export const pathOf = (v: unknown): string[] | null => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : null);
