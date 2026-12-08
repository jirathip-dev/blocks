import type { TextField } from "../../gen/types.ts";
import type { FieldCtx, FieldOut } from "./_view.ts";
export declare function input(x: TextField, c: FieldCtx, password: boolean, placeholder: string): FieldOut & {
    el: HTMLInputElement;
};
