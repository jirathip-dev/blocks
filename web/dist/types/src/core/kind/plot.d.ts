import type { Fallback, Op, Plot, PlotAxis, Trace } from "../../gen/types.ts";
export type Points = Extract<Op, {
    op: "points";
}>;
export declare const isPlotted: (o: Record<string, unknown>) => boolean;
type PlotTick = {
    at: number;
    text: string;
    odd: boolean;
};
export type PlotDrawn = {
    x: [number, number];
    y: [number, number];
    xTicks: PlotTick[];
    yTicks: PlotTick[];
    lines: number[][];
    last: string[];
    band: string | null;
};
export declare function grow(series: Trace[], op: Points): Trace[] | undefined;
export declare function drawn(p: Plot): PlotDrawn;
export declare function fallback(p: Plot): Fallback;
export type Frame = {
    xf: (v: number) => number;
    yf: (v: number) => number;
};
export declare const px: (f: number) => string;
export declare const axisLabel: (a: PlotAxis | null | undefined) => string;
export declare const empty: (p: Plot) => boolean;
export declare const frame: (d: PlotDrawn) => Frame;
export declare function edgeOf(at: number): string;
export declare function path(p: Plot, d: PlotDrawn, f: Frame, i: number): string;
export {};
