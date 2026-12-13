import { type ProseRhythm, type Text } from "../../../src/core/index.ts";
import { type V } from "../draw.ts";
import { type Attrs } from "../h.ts";
export declare function rhythmAttrs(rhythm: ProseRhythm | null | undefined): Attrs | null;
export declare function prose({ b, hooks }: V<Text>): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
