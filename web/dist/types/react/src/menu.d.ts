import { type Act } from "../../src/core/index.ts";
type P = {
    name: string;
    label: string;
    acts: Act[];
    cls: string;
};
export declare const menu: (name: string, label: string, acts: Act[], cls: string) => import("react").FunctionComponentElement<P> | null;
export {};
