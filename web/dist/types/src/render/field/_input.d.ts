import type { TextField } from "../../gen/types.ts";
import { type FieldCtx, type FieldOut } from "./_view.ts";
export declare function input(x: TextField, c: FieldCtx, password: boolean, placeholder: string): FieldOut & {
    el: HTMLInputElement;
};
export declare function edged(x: {
    name: string;
    error?: string | null | undefined;
}, t: HTMLInputElement, ...tools: HTMLElement[]): HTMLElement;
export declare function copier(text: () => string, c: FieldCtx): HTMLElement;
