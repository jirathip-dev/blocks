import type { BarSeries, DaySpan, Locale, TimeBar, Timeline, TimeRow } from "../../gen/types.ts";
import type { Rules } from "../gesture.ts";
export type BarGrab = {
    bar: string;
    part: "body" | "start" | "end";
} | {
    row: string;
};
export type Days = {
    days: number;
    from?: string | null;
};
export declare const MONTH_NAMES: string[];
export declare const ZOOM_STEPS: number[];
export declare const WEEKDAYS = "SMTWTFS";
export declare function day(s: string): number | null;
export declare const iso: (n: number) => string;
export declare const parts: (n: number) => {
    date: number;
    month: number;
    year: number;
    weekday: number;
};
export declare function words(start: string, end: string): string;
export declare const openParent: (tracks: TimeRow[]) => string | null;
export declare const collectOpen: (tracks: TimeRow[], out?: Set<string>) => Set<string>;
export declare const anyActions: (tracks: TimeRow[]) => boolean;
export declare const hasGestures: (t: Timeline) => boolean;
export declare function firstFree(t: Timeline, r: TimeRow): number | null;
export declare const timeline: Rules<Timeline, BarGrab, Days, DaySpan>;
export declare function lanes(bars: TimeBar[]): {
    of: Map<string, number>;
    n: number;
};
export declare const barName: (x: TimeBar) => string;
export declare const barSeries: (s: BarSeries | null | undefined) => number[];
export declare function todayDay(t: Timeline, locale?: Locale | null): number | null;
