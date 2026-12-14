import type { Field } from "../../gen/types.ts";
import { type FieldView } from "./_view.ts";
type NumberOf = Extract<Field, {
    type: "number";
}>;
export declare const number: FieldView<NumberOf>;
export {};
