import type { Field, LineItem, Lines, RowError } from "../../gen/types.ts";
export declare function minor(v: unknown, scale: number): number | null;
export declare function money(m: number, scale: number): string;
export type Sheet = {
    b: Lines;
    d: {
        rows: LineItem[];
    };
    scale: number;
    sums: Set<string>;
};
export declare const hint: (x: Field) => string | undefined;
export declare const label: (x: Field) => string;
export declare const num: (k: Sheet, x: Field) => boolean;
export declare const ro: (k: Sheet, x: Field) => boolean;
export declare const fixed: (k: Sheet) => boolean;
export declare const errors: (k: Sheet) => RowError[];
export declare const note: (r: LineItem) => boolean;
export declare const folds: (k: Sheet, r: LineItem) => boolean;
export declare const tools: (k: Sheet) => boolean;
export declare const mark: (es: RowError[], name?: string) => "" | "err" | "warn";
export declare function drop(rows: LineItem[], id: string): LineItem[];
export declare function shown(k: Sheet, r: LineItem, x: Field): string;
export declare const under: (x: Field) => string | null;
export declare const rows: (k: Sheet) => ({
    id: string;
    parent?: string;
    kind: string;
    values: {
        note: {};
    };
} | {
    id: string;
    parent?: string;
    values: any;
})[];
export declare const total: (k: Sheet, n: string) => number;
export declare function balance(k: Sheet, [dr, cr]: string[]): {
    off: boolean;
    say: string;
};
export declare function holds(k: Sheet, off: boolean): string;
