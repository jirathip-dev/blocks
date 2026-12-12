import type { Field } from "../../../src/core/index.ts";
import { type FieldView } from "./_view.ts";
type Secret = Extract<Field, {
    type: "secret";
}>;
export declare const secret: FieldView<Secret>;
export {};
