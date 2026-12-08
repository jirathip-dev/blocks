import type { Toast } from "../../../src/core/index.ts";
import { type V } from "../draw.ts";
export declare function toast({ b, hooks }: V<Toast>): import("react").FunctionComponentElement<{
    b: import("../block.ts").Blk;
}> | import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>> | null;
