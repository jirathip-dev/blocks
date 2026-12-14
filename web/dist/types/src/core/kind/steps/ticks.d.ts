import type { Steps, StepsTick } from "../../../gen/types.ts";
export declare const ticksReading: (i: StepsTick) => string;
export declare const ticksTappable: (t: Steps) => boolean;
export declare const ticksName: (t: Steps) => string;
export declare function ticksShown(t: Pick<Steps, "items">): number;
export declare const ticksEmpty: (t: Steps) => string;
export declare function ticksKey(key: string, at: number, n: number): number | null;
