import type { Affix, TextField } from "../../gen/types.ts";
import { type FieldCtx, type FieldOut } from "./_view.ts";
export declare const affixId: (key: string, name: string, side: "pre" | "suf") => string;
export declare function input(x: TextField, c: FieldCtx, password: boolean, placeholder: string): FieldOut & {
    el: HTMLInputElement;
};
export declare function focusBox(box: HTMLElement, t: HTMLInputElement): void;
export declare function edged(x: {
    name: string;
    error?: string | null | undefined;
    prefix?: Affix | null | undefined;
    suffix?: Affix | null | undefined;
}, t: HTMLInputElement, c: FieldCtx, ...tools: HTMLElement[]): HTMLElement;
export declare function copier(text: () => string, c: FieldCtx): HTMLElement;
