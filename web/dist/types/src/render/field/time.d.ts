import type { Field } from "../../gen/types.ts";
import { type FieldView } from "./_view.ts";
type TimeOf = Extract<Field, {
    type: "time";
}>;
export declare const time: FieldView<TimeOf>;
export {};
