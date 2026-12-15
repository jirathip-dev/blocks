import { type ReactNode, type UIEvent } from "react";
import type { TableRow } from "../../src/core/index.ts";
import type { Shown, View } from "./kinds/table.ts";
export declare function reveal(v: View, d: Shown, row: string): void;
export declare function useWindow(v: View, d: Shown): {
    port: {
        tabIndex: number;
        "aria-label": string;
        onScroll: (e: UIEvent<HTMLDivElement>) => void;
    } | null;
    count: number | undefined;
};
export declare function windowRows(v: View, d: Shown, draw: (i: number, r: TableRow) => ReactNode[]): ReactNode[];
