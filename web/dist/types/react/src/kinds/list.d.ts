import { type List } from "../../../src/core/index.ts";
import { type V } from "../draw.ts";
export declare const Tiles: import("react").Context<readonly unknown[]>;
export declare const Across: import("react").Context<boolean>;
export declare function list(p: V<List>): import("react").FunctionComponentElement<V<List>> | import("react").FunctionComponentElement<V<List> & {
    compact: boolean;
}>;
