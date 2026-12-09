import type { Act } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare function menu(name: string, label: string, acts: Act[], cls: string, c: Ctx, on?: {
    block?: string | null | undefined;
    said?: string;
    part?: string;
}): HTMLElement[];
