import type { Bar, Steps } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare const percent: (r: Bar) => number;
export declare function meter(tag: "div" | "span", base: string, r: Bar, ...kids: (Node | string)[]): HTMLElement;
export declare function steps(b: Steps, c: Ctx): HTMLElement;
