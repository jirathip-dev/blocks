import type { Diff } from "../../gen/types.ts";
export declare function diffMark(line: string): "add" | "ctx" | "del";
export declare function diffHead(b: Diff): {
    file: string;
    tags: string[];
    counts: [string, string][];
    hunks: boolean;
};
export declare function diffNumbers(old: number | null | undefined, now: number | null | undefined, lines: string[]): [string, string][] | null;
export declare function diffFolds(lines: string[]): [number, number][];
