import type { Block, Row, Tokens } from "../../gen/types.ts";
import { pressed } from "../keys.ts";
import { value } from "../text.ts";

/// A To: bar's pick rows: its `row` blocks.
export const tokenRows = (b: Tokens): (Row & { type: "row" })[] => b.rows.filter((r: Block): r is Row & { type: "row" } => r.type === "row");

const subtitleText = (r: Row): string => {
  if (r.subtitle == null) return "";
  return typeof r.subtitle === "string" ? r.subtitle : value(r.subtitle.text);
};

/// Whether a pick row's title or subtitle holds the typed text `q` (any case); every row for an empty `q`.
export const tokenMatch = (r: Row, q: string): boolean => {
  const k = q.trim().toLowerCase();
  return !k || [r.title ?? "", subtitleText(r)].some((t) => t.toLowerCase().includes(k));
};

/// The id of a To: bar's listbox on `screen`.
export const tokenListId = (screen: string, id: string | null | undefined) => `tk-${screen}-${id ?? "tokens"}`.replace(/[^\w-]/g, "-");

/// The shortcut of the `n`th shown pick row (from 0): its `aria-keyshortcuts` and its keycap, ⌘ on Apple and Ctrl elsewhere; none past the ninth.
export const tokenShortcut = (n: number, mac: boolean): { keys: string; cap: string } | null => (n < 0 || n > 8 ? null : { keys: `${mac ? "Meta" : "Control"}+${n + 1}`, cap: `${mac ? "⌘" : "Ctrl "}${n + 1}` });

/// What a key in a To: bar's field does: pick the shown row `pick`, move the active row by `move` (or reopen the list), close the list, or drop the last token; null leaves it to the field.
export type TokenKey = { pick: number } | { move: number } | { shut: true } | { drop: true } | null;

/// The key `k` in a To: bar's field with `shown` rows, the `at`th active, the list `open`, `typed` text and `tokens` picked.
export function tokenKey(k: KeyboardEvent, o: { shown: number; at: number; open: boolean; typed: string; tokens: number; mac: boolean }): TokenKey {
  const n = Array.from({ length: 9 }, (_, i) => i).find((i) => pressed(`mod+${i + 1}`, k, o.mac));
  if (n != null) return n < o.shown ? { pick: n } : null;
  if (k.key === "ArrowDown" || k.key === "ArrowUp") return { move: k.key === "ArrowDown" ? 1 : -1 };
  if (k.key === "Enter") return o.open && o.at < o.shown ? { pick: o.at } : null;
  if (k.key === "Escape") return o.open ? { shut: true } : null;
  return k.key === "Backspace" && o.typed === "" && o.tokens > 0 ? { drop: true } : null;
}
