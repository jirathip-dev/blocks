import type { Named, PointMove, Series } from "../../gen/types.ts";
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
export declare function stepOf(c: Named, s: Series): number;
export declare const money: (c: Named) => string;
export declare function shown(c: Named, s: Series, v: number): string;
export declare const chart: Rules<Named, PointGrab, PointReach, PointMove>;
