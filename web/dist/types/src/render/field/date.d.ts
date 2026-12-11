import type { Field } from "../../gen/types.ts";
import { type FieldView } from "./_view.ts";
type DateOf = Extract<Field, {
    type: "date";
}>;
export declare const date: FieldView<DateOf>;
export {};
