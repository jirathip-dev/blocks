import type { CascaderField, CascaderOption } from "../../gen/types.ts";
export type CasPath = {
    values: string[];
    labels: string[];
};
export declare function casWalk(x: CascaderField, path: string[]): CascaderOption[] | null;
export declare const casSeparator: (x: CascaderField) => string;
export declare const casLabels: (x: CascaderField, path: string[]) => string[];
export declare function casPaths(x: CascaderField): CasPath[];
export declare function casSearched(x: CascaderField): boolean;
export declare function casFound(x: CascaderField, q: string): CasPath[];
export declare function casColumns(x: CascaderField, trail: string[]): CascaderOption[][];
export declare const casEnds: (x: CascaderField, o: CascaderOption) => boolean;
export declare const casOpens: (o: CascaderOption) => boolean;
export declare const pathOf: (v: unknown) => string[] | null;
