import { type ReactNode } from "react";
import { type Act, type ScreenCall, type ScreenFooter, type ScreenPill, type SearchField } from "../../src/core/index.ts";
import type { Ctx } from "./act.ts";
export declare function pressed(a: Act, cls: string, cx: Ctx, round?: boolean, inner?: ReactNode[], name?: string): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare const corner: (a: Act, cx: Ctx) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare const find: (s: SearchField, cx: Ctx) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function footer(f: ScreenFooter, cx: Ctx): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function pill(p: ScreenPill, side: string | null): import("react").FunctionComponentElement<{
    p: ScreenPill;
    side: string | null;
}>;
export declare function call(k: ScreenCall, cx: Ctx): import("react").FunctionComponentElement<{
    k: ScreenCall;
    cx: Ctx;
}>;
