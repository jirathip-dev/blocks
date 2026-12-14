import type { Cell, Column, SortDir, Table, TableDensity, TableRow } from "../../gen/types.ts";
import type { Rules } from "../gesture.ts";
export type GridGrab = {
    row: string;
    column: string;
} | string;
export type CellEdit = {
    row: string;
    column: string;
    value: Cell;
};
export type GridChange = CellEdit | string[];
export declare function shown(c: Column, v: Cell | undefined, thai?: boolean): string;
export declare function dated(v: string, be: boolean, thai: boolean): string;
export declare function parse(c: Column, text: string): Cell | null;
export declare const editable: (b: Table, c: Column) => boolean;
export declare const fillScope: (b: Table, c: Column) => "group" | "all" | null;
export declare function fillTargets(b: Table, rows: TableRow[], rowId: string, colId: string): string[];
export declare const fillStatus: (c: Column, v: Cell, count: number, thai?: boolean) => string;
export declare const named: (b: Table, r: TableRow) => string;
export declare function worked(b: Table, r: TableRow): TableRow;
export declare const tone: (r: TableRow) => string;
export declare const drawn: (rows: TableRow[]) => TableRow[];
export declare const along: (rows: TableRow[], col: string) => string[];
export declare function chunks(order: string[], isHead: (id: string) => boolean): [string[], string[][]];
export declare const grid: Rules<Table, GridGrab, string | number, GridChange>;
export declare const atEnd: (c: Column) => boolean;
export declare const cellText: (c: Column, v: Cell | undefined, thai: boolean) => string;
export declare const sparkPoints: (v: number[]) => string;
export declare function sorted(rows: TableRow[], c?: Column, dir?: SortDir): TableRow[];
export declare const itemsOf: (rows: TableRow[], i: number) => TableRow[];
export declare function roles(cols: Column[]): string[];
export declare const cellRole: (b: Table, x: Column) => "" | "app" | "ed" | "fx";
export declare const WIDTH_MIN = 72;
export declare const WIDTH_MAX = 640;
export declare const DENSITIES: readonly [TableDensity, string][];
export declare const clampWidth: (px: number) => number;
export declare const densityOf: (b: Table, l?: {
    density?: TableDensity | undefined;
}) => TableDensity;
export declare function pinEdges(cols: Column[]): {
    start: string | null;
    end: string | null;
};
export type Layout = {
    hidden: string[];
    order: string[];
    density?: TableDensity;
    widths?: Record<string, number>;
};
export type Facets = Map<string, Set<string>>;
export declare const layoutOf: (b: Table) => Layout;
export declare function readLayout(s: string | null): Layout | null;
export declare function arranged(b: Table, l: Layout): Column[];
export declare function laid(b: Table, l: Layout): Column[];
export declare function moved(b: Table, l: Layout, id: string, by: number): Layout;
export declare function banded(b: Table, cols: Column[]): [string | null, number][];
export declare function facets(b: Table, c: Column): string[];
export declare function faceted(b: Table, r: TableRow, chosen: Facets): boolean;
