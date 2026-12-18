import type { Dictating } from "../../gen/types.ts";
export declare const dictated: (typed: string, d: Dictating) => string;
export declare const dictationHeard: (d: Dictating) => boolean;
export declare const dictationLevel: (d: Dictating) => number;
