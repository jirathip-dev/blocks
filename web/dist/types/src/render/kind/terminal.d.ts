import type { Block, Terminal } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare function terminal(b: Terminal, c: Ctx): HTMLElement;
export declare function sync(root: HTMLElement, block: Block): boolean;
