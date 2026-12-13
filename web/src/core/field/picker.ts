import type { PickerField } from "../../gen/types.ts";

const SEGMENTS = 4;
const AUTO_SEARCH = 8;

const once = (all: unknown[]): string[] => [...new Set(all.filter((o) => o != null && o !== "").map(String))];

/// A dropdown picker's options: its value first, then its options, once each and none blank.
export const choices = (x: PickerField): string[] => once([x.value, ...(x.options ?? [])]);

/// The segments a `segmented` picker draws, its options then its value once each, or null when it draws as a dropdown.
export const segments = (x: PickerField): string[] | null => {
  if (x.as !== "segmented") return null;
  const all = once([...(x.options ?? []), x.value]);
  return all.length <= SEGMENTS ? all : null;
};

/// Whether a picker draws its search box: `search`, `multi`, `create`, `query`, or at least 8 options unless `search` is false.
export const searched = (x: PickerField): boolean =>
  !!(x.multi || x.create || x.query || x.search === true || (x.search == null && segments(x) == null && (x.options?.length ?? 0) >= AUTO_SEARCH));

/// What a picker's search box lists for `q`, as the crate's `PickerField::shortlist`: the options holding every typed word, the `picked` ones left out of a multi picker, then with `create` the trimmed text when no option is it.
export function shortlist(x: PickerField, q: string, picked: string[]): { hits: string[]; add: string | null } {
  const all = choices(x);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const typed = q.trim();
  const known = [...all, ...picked].some((o) => o.toLowerCase() === typed.toLowerCase());
  const hits = all.filter((o) => words.every((w) => o.toLowerCase().includes(w)) && !(x.multi && picked.includes(o)));
  return { hits, add: x.create && typed && !known ? typed : null };
}
