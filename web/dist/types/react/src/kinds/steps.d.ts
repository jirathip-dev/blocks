import { type ReactNode } from "react";
import { type Bar, type Steps } from "../../../src/core/index.ts";
import { type V } from "../draw.ts";
import { type Attrs } from "../h.ts";
export declare const percent: (r: Bar) => number;
export declare function meter(tag: "div" | "span", base: string, r: Bar, more: Attrs | null, ...kids: ReactNode[]): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function steps({ b, hooks }: V<Steps>): import("react").FunctionComponentElement<V<Steps>> | import("react").FunctionComponentElement<{
    b: import("../block.ts").Blk;
}> | import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
