import type { Skeleton } from "../../gen/types.ts";
export declare const LOADING = "Loading\u2026";
export declare const skeletonName: (s: Skeleton) => string;
export declare const skeletonColumns: (s: Skeleton) => number;
export declare const skeletonClass: (s: Skeleton) => string;
export type Bone = string | {
    cls: string;
    kids: Bone[];
};
export declare function skeletonBones(s: Skeleton): Bone[];
