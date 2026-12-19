import type { ReactNode } from "react";
import { type Cell, type CellBadge, type Column, type GroupHead, type Table, type TableRow } from "../../src/core/index.ts";
import { type CellEdit } from "../../src/core/kind/table.ts";
import { type Fill } from "../../src/gesture.ts";
import { type PinEdges, slideRows } from "../../src/pin.ts";
import { type Attrs } from "./h.ts";
export type Pos = {
    row: string;
    col: string;
};
export declare const shown: (c: Column, v: Cell | undefined) => string;
export declare const pk: (p: Pos) => string;
export declare const isIds: (v: unknown) => v is string[];
export declare const isEdit: (v: unknown) => v is CellEdit;
export declare function wrapCell(kids: ReactNode[], typed: boolean, badge: CellBadge | undefined, sub: string | undefined, ing: boolean, bad: boolean, edit: ReactNode[]): ReactNode[];
export declare function groupHead(g: GroupHead, lead: ReactNode, items: number, span: number): ReactNode;
export declare function sheetNode(inner: ReactNode[], typed: boolean, badge: CellBadge | undefined, ing: boolean, bad: boolean, attrs: Attrs | null): ReactNode;
export declare function cell(tag: "td" | "th", c: Column, part: string, kids: ReactNode[], blank: boolean, attrs?: Attrs, edges?: PinEdges, px?: number, wrap?: boolean): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare const slide: typeof slideRows;
export declare function fillBar(b: Table, f: Fill | null): ReactNode;
type FillOps = {
    box: () => Element | null;
    rows: () => TableRow[];
    b: () => Table;
    row: string;
    col: string;
    show: (f: Fill | null) => void;
    send: (v: Cell, ids: string[]) => void;
};
export declare function fillHandle(ops: FillOps): ReactNode;
export declare function fillButton(b: Table, rows: TableRow[], r: TableRow, x: Column, liveRow: () => TableRow | undefined, send: (v: Cell, ids: string[]) => void): ReactNode;
export {};
