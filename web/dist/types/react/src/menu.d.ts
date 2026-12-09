import { type ReactNode } from "react";
import { type Act, type PickOption } from "../../src/core/index.ts";
type On = {
    block?: string | null | undefined;
    said?: string;
    part?: string;
};
type P = {
    name: string;
    label: string;
    acts: Act[];
    cls: string;
    on: On;
};
export declare const menu: (name: string, label: string, acts: Act[], cls: string, on?: On) => import("react").FunctionComponentElement<P> | null;
export declare function options(name: string, said: string, all: PickOption[], now: unknown, pick: (value: string) => void, closed: () => void, beside: boolean): ReactNode;
export {};
