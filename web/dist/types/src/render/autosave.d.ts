import type { Autosave } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare function autosave(a: Autosave, c: Ctx, block: string | null | undefined, values: () => Record<string, unknown>): {
    status: HTMLElement;
    edited: () => void;
};
