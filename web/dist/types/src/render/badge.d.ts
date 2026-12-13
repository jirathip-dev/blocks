import type { Chip, Label } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare function tag(cls: string, l: Label): HTMLElement;
export declare function badge(cls: string, l: Label): HTMLElement | DocumentFragment;
export declare function chips(tag: "div" | "span", wrap: string, cls: string, items: Chip[] | null | undefined, c: Ctx): HTMLElement[];
