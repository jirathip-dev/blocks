import { type List } from "../../../../src/core/index.ts";
import { type V } from "../../draw.ts";
export declare function feed({ b, hooks, compact }: V<List> & {
    compact: boolean;
}): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
