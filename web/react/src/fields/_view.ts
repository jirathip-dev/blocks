import type { ReactNode } from "react";
import type { Field, Lit, Locale, OnFile, Seek } from "../../../src/core/index.ts";
import { words } from "../../../src/gen/words.ts";

/// What a form hands each field's view: the screen's locale, the field's draft key, its value in local state, `put` for each edit, and for files the app's handler and `hold` for what it sends and waits on.
export type FieldCx = { locale: Locale; key: string; value: Lit; put(value: Lit): void; screen: string; block?: string | undefined; file?: OnFile | undefined; hold(sent: unknown, wait: { up: number; failed: number }): void; send?: ((value: unknown) => unknown) | undefined; submit?: ((value: unknown) => void) | undefined; found?: Seek | undefined; note?: ReactNode; badge?: ReactNode };
/// One field type's React view: the class its row adds, whether it is a group that draws its own error, whether the submit waits on its files, whether it draws its whole row with the note it is handed, its control, the value it sends (`undefined` leaves the field out), and whether it holds the submit.
export type FieldView<F = Field> = { row?: string; group?(field: F): boolean; waits?: boolean; whole?: boolean; draw(field: F, c: FieldCx, attrs: Record<string, unknown>): ReactNode; sent?(field: F, value: Lit, locale: Locale): unknown; held?(field: F, value: Lit): boolean };

/// The field word `key` in the screen's language: Thai for `th`, else English.
export const word = (c: { locale: Locale }, key: string): string => words[key]?.[c.locale.lang === "th" ? 1 : 0] ?? "";
