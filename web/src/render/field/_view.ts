import type { OnFile } from "../../core/field/files.ts";
import type { Field, Locale } from "../../gen/types.ts";
import { words } from "../../gen/words.ts";
import type { Store } from "../ctx.ts";

/// What a form hands each field's view: the screen's locale, the drafts' store and key, the app's file handler, in a live form `set` for each committed value, `submit` to submit its form, and `ask` for a picker's `query`.
export type FieldCtx = { locale: Locale; store: Store; key: string; screen: string; block?: string | undefined; file?: OnFile | undefined; warned?: Set<string> | undefined; set?: ((value: unknown) => unknown) | undefined; submit?: (() => void) | undefined; ask?: ((q: string) => unknown) | undefined; note?: HTMLElement | undefined };
/// What a field's view gives its form: its control, the value to send (`undefined` leaves the field out), the files the submit waits on, whether it holds the submit, and a control for its label row.
export type FieldOut = { el: HTMLElement; sent(): unknown; busy?(): { up: number; failed: number }; held?(): boolean; head?: HTMLElement | undefined };
/// One field type's HTML view, the class its row adds, whether it is a group that draws its own error, and whether it draws its whole row with the note it is handed.
export type FieldView<F = Field> = { row?: string; group?(field: F): boolean; whole?: boolean; draw(field: F, c: FieldCtx): FieldOut };

/// The field word `key` in the screen's language: Thai for `th`, else English.
export const word = (c: FieldCtx, key: string): string => words[key]?.[c.locale.lang === "th" ? 1 : 0] ?? "";
