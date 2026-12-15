import type { BackdropFrames, BackdropItem } from "../gen/types.ts";
export type Box = {
    w: number;
    h: number;
};
export type Point = {
    x: number;
    y: number;
};
export type Perch = Point & {
    scale: number;
};
export type Placed = {
    x: number;
    y: number;
    depth: number;
    faces: string | null;
    looks: readonly string[];
};
export type Pose = {
    x: number;
    y: number;
    scale: number;
    tilt: number;
    frame: string;
    mirror: boolean;
};
export declare function progress(scrollTop: number, box: Box): number;
export declare function pose(item: Placed, box: Box, p: number, pointer: Point | null, perch: Perch | null): Pose;
export declare const transform: (p: Pose) => string;
export declare function blinks(seed: number): () => number;
export declare function frames(f: BackdropFrames): [string, string][];
export declare function itemAttrs(it: BackdropItem): {
    vars: Record<string, string>;
    data: Record<string, string>;
};
