import type { ReactNode } from "react";
import type { Cell, Column } from "../../src/core/index.ts";
import { type CellEdit } from "../../src/core/kind/table.ts";
import { type Attrs } from "./h.ts";
export type Pos = {
    row: string;
    col: string;
};
export declare const shown: (c: Column, v: Cell | undefined) => string;
export declare const pk: (p: Pos) => string;
export declare const isIds: (v: unknown) => v is string[];
export declare const isEdit: (v: unknown) => v is CellEdit;
export declare function cell(tag: "td" | "th", c: Column, part: string, kids: ReactNode[], blank: boolean, attrs?: Attrs): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
