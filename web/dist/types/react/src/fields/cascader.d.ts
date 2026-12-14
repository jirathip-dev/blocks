import { type Field } from "../../../src/core/index.ts";
import { type FieldView } from "./_view.ts";
type CascaderOf = Extract<Field, {
    type: "cascader";
}>;
export declare const cascader: FieldView<CascaderOf>;
export {};
