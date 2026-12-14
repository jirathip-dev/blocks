import type { NumberField } from "../../gen/types.ts";
export declare const numStride: (x: NumberField) => number;
export declare function numClamp(x: NumberField, n: number): number;
export declare const numStepped: (x: NumberField, n: number, times: number) => number;
export declare const numShown: (x: NumberField, n: number) => string;
export declare const numCan: (x: NumberField, n: number, up: boolean) => boolean;
export declare function numCommitted(x: NumberField, text: string, was: number | null): number | null;
export declare function numKeyed(x: NumberField, key: string, shift: boolean, n: number): number | null;
