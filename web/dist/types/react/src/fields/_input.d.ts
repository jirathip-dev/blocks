import { type MouseEvent, type ReactNode } from "react";
import type { Affix, TextField } from "../../../src/core/index.ts";
import { type FieldCx } from "./_view.ts";
export declare function focusFrame(e: MouseEvent<HTMLElement>): void;
export declare function affixPair(x: {
    name: string;
    prefix?: Affix | null | undefined;
    suffix?: Affix | null | undefined;
}, c: FieldCx, attrs: Record<string, unknown>, hideSuf?: boolean): {
    pre: ReactNode;
    suf: ReactNode;
    attrs: Record<string, unknown>;
};
export declare function input(x: TextField, c: FieldCx, attrs: Record<string, unknown>, password: boolean, placeholder: string): import("react").ReactElement<{
    type: string;
    inputMode: string | undefined;
    value: string;
    placeholder: string;
    autoComplete: string;
    "data-was": string;
    "data-draft": string | undefined;
    onChange: (e: {
        target: {
            value: string;
        };
    }) => void;
}, string | import("react").JSXElementConstructor<any>>;
export declare const edged: (t: ReactNode, text: string | null, c: FieldCx, pre: ReactNode, suf: ReactNode, invalid: unknown, ...tools: ReactNode[]) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
