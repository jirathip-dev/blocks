import type { Choice } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare function chips(b: Choice, c: Ctx): HTMLElement;
export declare function press(x: HTMLElement, all: readonly HTMLElement[], multi: boolean): void;
export declare function followUp(b: Choice, c: Ctx): HTMLElement;
