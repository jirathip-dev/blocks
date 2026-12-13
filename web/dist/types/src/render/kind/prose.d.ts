import { type Append } from "../../core/kind/prose.ts";
import type { ProseRhythm, Text as TextBlock } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare function applyRhythm(e: HTMLElement, rhythm: ProseRhythm | null | undefined): void;
export declare function prose(b: TextBlock, c: Ctx): HTMLElement;
export declare function grow(el: HTMLElement, op: Append, c?: Ctx): boolean;
