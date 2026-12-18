import type { Column, Table, TableDensity } from "./gen/types.ts";
export type PinEdges = {
    start: string | null;
    end: string | null;
};
export declare function pin(c: Column, edges?: PinEdges): string;
export declare function bandPin(run: Column[], edges: PinEdges): string;
export declare const densityLabel: (d: TableDensity, lang: string | null | undefined) => string;
export declare function colWidthCss(px: number | null | undefined, fallbackCh?: number | null): string | undefined;
export declare function slideRows(b: Table, box: Element | null, order: string[] | null, g: string): void;
export declare function stick(t: HTMLTableElement): void;
export declare function observePins(wrap: HTMLElement, t: HTMLTableElement): () => void;
export declare const colWidthValue: (c: Column, px?: number) => number;
export declare function autoFitResize(t: HTMLTableElement, th: HTMLTableCellElement, currentPx: number | null, onCommit: (px: number | null) => void): void;
export declare function startResize(e: PointerEvent, handle: HTMLElement, startPx: number | null, fallbackCh: number | undefined, onCommit: (px: number | null) => void): void;
export declare function keyResize(e: KeyboardEvent, handle: HTMLElement, currentPx: number | null, onCommit: (px: number | null) => void): void;
export declare const RESIZE_BOUNDS: {
    readonly min: string;
    readonly max: string;
};
