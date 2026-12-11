import type { Cell, Column } from "../gen/types.ts";
import { type CellEdit } from "../core/kind/table.ts";
export type Pos = {
    row: string;
    col: string;
};
export declare const shown: (c: Column, v: Cell | undefined) => string;
export declare const pk: (p: Pos) => string;
export declare const isIds: (v: unknown) => v is string[];
export declare function spark(x: Column, v: number[], said: string): SVGSVGElement;
export declare const isEdit: (v: unknown) => v is CellEdit;
export declare function cell(tag: "td" | "th", c: Column, role: string, kids: (Node | string)[], blank: boolean): HTMLTableCellElement;
export declare const press: <E extends HTMLElement>(e: E, go: () => void) => E;
