import type { Cell, CellBadge, Column, Table, TableRow } from "../gen/types.ts";
import { type CellEdit } from "../core/kind/table.ts";
import { type Fill } from "../gesture.ts";
export type Pos = {
    row: string;
    col: string;
};
export declare const shown: (c: Column, v: Cell | undefined) => string;
export declare const pk: (p: Pos) => string;
export declare const isIds: (v: unknown) => v is string[];
export declare function spark(x: Column, v: number[], said: string): SVGSVGElement;
export declare const isEdit: (v: unknown) => v is CellEdit;
export declare function wrapCell(kids: (Node | string)[], typed: boolean, badge: CellBadge | undefined): (Node | string)[];
export declare function sheetVal(inner: (Node | string)[], typed: boolean, badge: CellBadge | undefined): [HTMLElement, HTMLElement];
export declare function cell(tag: "td" | "th", c: Column, role: string, kids: (Node | string)[], blank: boolean): HTMLTableCellElement;
export declare const press: <E extends HTMLElement>(e: E, go: () => void) => E;
export declare function sync(a: Element, b: Element): void;
export declare function slide(b: Table, box: Element, order: string[] | null, g: string): void;
export declare function fillBar(b: Table, f: Fill | null): HTMLElement[];
export declare function attachFill(td: HTMLElement, allow: boolean, rows: TableRow[], o: {
    box: () => Element | null;
    rows: () => TableRow[];
    b: () => Table;
    row: string;
    col: string;
    show: (f: Fill | null) => void;
    send: (v: Cell, ids: string[]) => void;
}): void;
export declare function fillButton(b: Table, rows: TableRow[], r: TableRow, x: Column, into: HTMLElement, liveRow: () => TableRow | undefined, send: (v: Cell, ids: string[]) => void): HTMLElement[];
