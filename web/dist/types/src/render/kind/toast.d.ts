import type { Toast } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare function line(t: Toast, cls: string): HTMLElement;
export declare function undoing(b: HTMLElement, send: (b: HTMLElement) => Promise<boolean>, sent: () => void): void;
export declare function toast(b: Toast, c: Ctx): HTMLElement;
