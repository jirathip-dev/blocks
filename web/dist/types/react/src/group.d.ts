import { type FieldGroup, type Form } from "../../src/core/index.ts";
import type { Ctx } from "./act.ts";
import { type Held } from "./kinds/form.ts";
type Props = {
    b: Form;
    g: FieldGroup;
    cx: Ctx;
    held: Held;
    notes?: Record<string, [string, string]>;
    live?: string | undefined;
    onPatch?: ((patch: Record<string, boolean>) => void) | undefined;
};
export declare function FieldGroupView({ b, g, cx, held, notes, live, onPatch }: Props): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export {};
