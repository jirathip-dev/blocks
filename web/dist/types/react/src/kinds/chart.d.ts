import type { Chart, Named, Tone } from "../../../src/core/index.ts";
import { type V } from "../draw.ts";
export declare const colour: (tone: Tone | null | undefined, i: number) => {
    "--k": string;
};
export declare function chart({ b, hooks }: V<Chart>): import("react").FunctionComponentElement<V<import("../../../src/gen/types.ts").Boxplot>> | import("react").FunctionComponentElement<V<import("../../../src/gen/types.ts").Heat>> | import("react").FunctionComponentElement<V<Named>> | import("react").FunctionComponentElement<V<import("../../../src/gen/types.ts").Plot>>;
