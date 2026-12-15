import type { Column, Table, TableRow } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare function opener(b: Table, r: TableRow, x: Column, first: boolean, td: HTMLElement, c: Ctx): void;
export declare function details(r: TableRow, span: number, c: Ctx): HTMLElement[];
