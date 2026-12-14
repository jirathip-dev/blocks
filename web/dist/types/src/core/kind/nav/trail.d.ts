import type { Nav } from "../../../gen/types.ts";
export type CrumbTrail = {
    shown: (number | null)[];
    folded: number[];
};
export declare const crumbMost: (b: Nav) => number;
export declare function crumbTrail(b: Nav): CrumbTrail;
export declare function crumbStep(key: string, at: number, n: number): number;
