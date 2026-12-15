import type { TableRow } from "../gen/types.ts";
import { type Shown, type View } from "./kind/table.ts";
export declare const spanOf: (d: Shown) => number;
export declare function frame(v: View, d: Shown): void;
export declare function reveal(v: View, row: string): void;
export declare function windowPort(v: View, d: Shown, port: HTMLElement, t: HTMLTableElement): void;
export declare function windowRows(v: View, d: Shown, out: HTMLElement, draw: (i: number, r: TableRow) => HTMLElement[]): void;
