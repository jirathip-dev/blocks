import type { DateField, DatePreset, Locale } from "../../gen/types.ts";
export declare const dayStart: (x: DateField, locale: Locale) => string;
export declare const dayShown: (day: string, locale: Locale) => string;
export declare function presetSpan(p: DatePreset, today: string | null | undefined, min?: string | null, max?: string | null): [string, string] | null;
export declare const presetLabel: (p: DatePreset, word: (k: string) => string) => string;
export declare function monthOf(day: string, by: number): string | null;
export declare function dayGrid(start: string): (string | null)[];
export declare const daySpan: (a: string, b: string) => number;
export declare const monthHeading: (start: string, locale: Locale) => string;
export declare const dayClicked: (pending: string | null, day: string) => {
    pending: string | null;
    range: string | null;
};
