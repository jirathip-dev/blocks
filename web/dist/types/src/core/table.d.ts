import type { Cell, CellBadge, CellValue, Column, TableRow } from "../gen/types.ts";
export declare const SIGN: Record<string, string>;
export declare const at: (r: TableRow, id: string) => Cell | undefined;
export declare const cellValue: (v: Cell | undefined) => CellValue | undefined;
export declare const cellBadge: (v: Cell | undefined) => CellBadge | undefined;
export declare const keepBadge: (was: Cell | undefined, next: Cell) => Cell;
export declare const unit: (c: Column) => string | null | undefined;
export declare const number: (c: Column, v: number) => string;
export declare function total(c: Column, rows: TableRow[]): [string, string] | null;
