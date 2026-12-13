import type { Act, ScreenCall, ScreenPill, SearchField } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare function pressed(a: Act, cls: string, c: Ctx, round?: boolean): HTMLElement;
export declare const corner: (a: Act, c: Ctx) => HTMLElement;
export declare function find(s: SearchField, c: Ctx): HTMLElement;
export declare function pill(p: ScreenPill, side: HTMLElement | null): HTMLElement;
export declare function call(k: ScreenCall, c: Ctx): HTMLElement;
