import type { Field, Form } from "../../gen/types.ts";
export type PadTyping = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "-";
export type PadKey = PadTyping | "undo" | "next";
export declare const padKeys: readonly (readonly [PadKey, string | null, string | null])[];
export declare const takesNumpad: (f: Field) => boolean;
export declare const padFields: (b: Form) => Field[];
export declare function padTyped(value: string, key: PadTyping): string;
export declare function padNext(values: readonly string[], at: number): number | null;
