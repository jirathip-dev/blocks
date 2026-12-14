import { type Field } from "../../../src/core/index.ts";
import { type FieldView } from "./_view.ts";
type NumberOf = Extract<Field, {
    type: "number";
}>;
export declare const number: FieldView<NumberOf>;
export {};
