import type { ReactNode } from "react";
import type { Column, Table, TableRow } from "../../src/core/index.ts";
type Send = (action: string, values: Record<string, unknown>) => void;
export declare function opener(b: Table, r: TableRow, x: Column, first: boolean, text: string, content: ReactNode[], send: Send): ReactNode[];
export declare function details(r: TableRow, span: number): ReactNode[];
export {};
