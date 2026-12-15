import type { Field } from "../../gen/types.ts";
import { type FieldView } from "./_view.ts";
export declare function toolbar(t: HTMLTextAreaElement, say: (key: string) => string): HTMLElement;
export declare const text: FieldView<Extract<Field, {
    type: "text";
}>>;
