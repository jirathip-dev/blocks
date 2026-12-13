import type { Field } from "../../../src/core/index.ts";
import { type FieldView } from "./_view.ts";
type SignatureField = Extract<Field, {
    type: "signature";
}>;
export declare const signature: FieldView<SignatureField>;
export {};
