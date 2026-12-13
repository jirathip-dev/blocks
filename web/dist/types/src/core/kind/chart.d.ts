import type { Named, PointMove, Series, Tone } from "../../gen/types.ts";
import type { Rules } from "../gesture.ts";
export type PointGrab = {
    series: string;
    at: string;
};
export type PointReach = {
    steps: number;
};
export declare function nice(v: number): number;
export declare function decimals(x: number): number;
export declare function fixed(v: number, d: number): string;
export declare const isLine: (c: Named, s: Series) => boolean;
export declare function axis(c: Named): [number, number];
export declare function yTicks(lo: number, hi: number): [number, number][];
export declare function stepOf(c: Named, s: Series): number;
export declare function shown(c: Named, s: Series, v: number): string;
export declare const chart: Rules<Named, PointGrab, PointReach, PointMove>;
export type Slice = {
    name: string;
    v: number;
    tone?: Tone;
};
export declare const th: (c: Named) => boolean;
export declare function value(v: number | undefined, c: Named): string;
export declare function label(c: Named, x: string, long: boolean): string;
export declare const tint: (tone: Tone | null | undefined, i: number) => string;
export declare const at: (s: Series, i: number) => number | undefined;
export declare const isEmpty: (c: Named) => boolean;
export declare const pickOf: (c: Named) => number | null;
export declare const readout: (c: Named, hover: number | null) => number | null;
export declare const toggled: (c: Named, x: string) => string | null;
export declare function slices(c: Named): Slice[];
export declare const H = 180;
export type Bar = {
    x: number;
    width: number;
    y: number;
    height: number;
    tone: Tone | null | undefined;
    si: number;
};
export declare function guides(lo: number, hi: number): {
    grid: number[];
    base: number;
};
export declare function rects(c: Named, lo: number, hi: number): Bar[];
export declare function trace(c: Named, s: Series, lo: number, hi: number): string;
