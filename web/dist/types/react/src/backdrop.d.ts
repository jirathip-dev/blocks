import { type RefObject } from "react";
import type { BackdropLayer } from "../../src/gen/types.ts";
export declare function layer(b: BackdropLayer | null | undefined): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>> | null;
export declare const holder: (cls: string, b: BackdropLayer | null | undefined) => string;
export declare function useBackdrop(ref: RefObject<HTMLElement | null>, b: BackdropLayer | null | undefined): void;
