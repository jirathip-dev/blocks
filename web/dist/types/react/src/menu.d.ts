import { type ReactNode } from "react";
import { type Act, type Label, type PickOption } from "../../src/core/index.ts";
import { type Ctx } from "./act.ts";
import { type Attrs } from "./h.ts";
type On = {
    block?: string | null | undefined;
    said?: string;
    title?: string;
    expanded?: boolean;
    kids?: ReactNode[];
    kbd?: string[] | null | undefined;
    pressed?: boolean | null | undefined;
    icon?: string | null | undefined;
    tail?: ReactNode;
    hint?: string | null | undefined;
    attrs?: Attrs;
    disabled?: boolean;
    first?: {
        label: string;
        go: () => void;
    } | undefined;
    bare?: boolean;
};
type P = {
    name: string;
    label: string;
    acts: Act[];
    cls: string;
    on: On;
};
export declare function entries(acts: Act[], cx: Ctx, block?: string | null, first?: boolean): ReactNode[];
export declare const menu: (name: string, label: string, acts: Act[], cls: string, on?: On) => import("react").FunctionComponentElement<P> | null;
export declare function options(name: string, said: string, all: PickOption[], now: unknown, pick: (value: string) => void, closed: () => void, beside: boolean): ReactNode;
export declare function peeked(cls: string, l: Label, mark: (l: Label) => ReactNode[], attrs?: Attrs): ReactNode;
export declare const asDrawer: (on: boolean, id?: string) => {
    id: string | undefined;
    popover: string;
} | {};
export declare const drawerShown: (d: HTMLElement) => boolean;
export declare const drawerOpener: (cls: string, id: string, name: string | null, ...kids: ReactNode[]) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export {};
