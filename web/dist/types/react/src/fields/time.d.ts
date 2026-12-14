import type { Field } from "../../../src/core/index.ts";
import { type FieldView } from "./_view.ts";
type TimeOf = Extract<Field, {
    type: "time";
}>;
export declare const time: FieldView<TimeOf>;
export {};
