import { type Field } from "../../../src/core/index.ts";
import { type FieldView } from "./_view.ts";
type DateOf = Extract<Field, {
    type: "date";
}>;
export declare const date: FieldView<DateOf>;
export {};
