import type { Button } from "../../../src/core/index.ts";
import { type V } from "../draw.ts";
export declare function button({ b, hooks }: V<Button>): import("react").FunctionComponentElement<{
    name: string;
    label: string;
    acts: import("../../../src/gen/types.ts").Act[];
    cls: string;
    on: {
        block?: string | null | undefined;
        said?: string;
        title?: string;
        expanded?: boolean;
        kids?: import("react").ReactNode[];
        kbd?: string[] | null | undefined;
        pressed?: boolean | null | undefined;
        icon?: string | null | undefined;
        tail?: import("react").ReactNode;
        hint?: string | null | undefined;
        attrs?: import("../h.ts").Attrs;
        disabled?: boolean;
        first?: {
            label: string;
            go: () => void;
        } | undefined;
        bare?: boolean;
    };
}> | import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>> | null;
