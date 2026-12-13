import { type Layout } from "../core/kind/table.ts";
import type { Ctx } from "./ctx.ts";
import type { Column, Table } from "../gen/types.ts";
export declare const pin: (c: Column) => "" | " pin-e" | " pin-s";
export declare function bands(b: Table, cols: Column[], lead: string[]): HTMLElement[];
export declare function columnsPanel(b: Table, l: Layout, set: (l: Layout) => void): HTMLElement;
export declare function facetPanel(b: Table, x: Column, on: Set<string>, done: () => void, lang?: string | null): HTMLElement;
export declare const kept: (b: Table, c: Ctx) => Layout;
export declare const keep: (b: Table, c: Ctx, l: Layout) => undefined;
