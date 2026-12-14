import { type Act, type Row } from "../../../src/core/index.ts";
import { type Ctx } from "../act.ts";
import { type V } from "../draw.ts";
export declare function pressable(a: Act, i: number, block: string | null | undefined, cx: Ctx, more?: string): import("react").FunctionComponentElement<import("react").FragmentProps> | import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function row({ b, hooks }: V<Row>): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
