import type { Append } from "../../core/kind/prose.ts";
import type { Prose } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare function prose(b: Prose, c: Ctx): HTMLElement;
export declare function grow(el: HTMLElement, op: Append): boolean;
