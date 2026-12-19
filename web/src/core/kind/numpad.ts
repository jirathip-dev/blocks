import type { Field, Form } from "../../gen/types.ts";
import { formFields } from "./form.ts";

/// A key that types: a digit, the decimal point or the minus that flips the sign.
export type PadTyping = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "-";

/// A number pad key: one that types, Undo or Next.
export type PadKey = PadTyping | "undo" | "next";

/// The pad's keys in drawn order, four to a row: each key, the glyph it shows (none: its word) and the word it is read as (none: its glyph).
export const padKeys: readonly (readonly [PadKey, string | null, string | null])[] = [
  ["7", "7", null],
  ["8", "8", null],
  ["9", "9", null],
  ["undo", null, "padUndo"],
  ["4", "4", null],
  ["5", "5", null],
  ["6", "6", null],
  ["-", "−", "padMinus"],
  ["1", "1", null],
  ["2", "2", null],
  ["3", "3", null],
  [".", ".", "padPoint"],
  ["0", "0", null],
  ["next", null, "padNext"],
];

/// Whether a form's `numpad` types into `f`: a `number` field, or a one-line text field on the number keyboard.
export const takesNumpad = (f: Field): boolean =>
  f.type === "number" || (f.type === "text" && f.keyboard === "number" && f.lines == null && f.code == null && f.currency == null);

/// The fields `b`'s number pad types into, in order: none when it asks for no pad.
export const padFields = (b: Form): Field[] => (b.numpad ? formFields(b).filter(takesNumpad) : []);

/// `value` after pressing `key`: a digit appends (over a lone 0), the point appends once (after a 0 when no digit is typed), the minus flips the sign.
export function padTyped(value: string, key: PadTyping): string {
  if (key === "-") return value.startsWith("-") ? value.slice(1) : `-${value}`;
  const sign = value.startsWith("-") ? "-" : "";
  const digits = value.slice(sign.length);
  if (key === ".") return digits.includes(".") ? value : `${sign}${digits || "0"}.`;
  return `${sign}${digits === "0" ? "" : digits}${key}`;
}

/// The index of the next empty value after `at`, wrapping round (from the first when `at` is -1), or null when no other one is empty.
export function padNext(values: readonly string[], at: number): number | null {
  for (let k = 1; k <= values.length; k++) {
    const i = (at + k) % values.length;
    if (i !== at && !(values[i] ?? "").trim()) return i;
  }
  return null;
}
