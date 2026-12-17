import type { Fallback, Op, TermColour, TermEvent, TermRow, TermRun, TermSize, Terminal } from "../../gen/types.ts";
export type PaintOp = Extract<Op, {
    op: "paint";
}>;
export type Press = {
    key: string;
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    meta?: boolean;
    apple?: boolean;
};
export type TermAt = {
    row: number;
    col: number;
};
export type TermOutbox = {
    held: TermEvent[];
    flying: boolean;
    waiting: TermEvent[];
};
export type TermOutboxIn = {
    event: TermEvent;
} | {
    frame: true;
} | {
    answer: "ok" | "failed";
};
export declare function usedRows(b: Terminal): number;
export declare const isTerminal: (b: Record<string, unknown>) => b is Record<string, unknown> & Terminal;
export declare function paint(t: Terminal, p: PaintOp): boolean;
export declare function fallback(t: Terminal): Fallback;
export declare function colour(c: TermColour): string;
export declare function fit(width: number, height: number, cellW: number, cellH: number): TermSize;
export declare function typed(p: Press): TermEvent | undefined;
export declare function batch(events: TermEvent[]): TermEvent[];
export declare function copied(rows: TermRow[], from: TermAt, to: TermAt): string;
export declare const outbox: () => TermOutbox;
export declare function post(box: TermOutbox, input: TermOutboxIn): TermEvent[] | undefined;
export declare const SETTLE_MS = 300;
export declare function pressed(e: {
    key: string;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
}, apple: boolean): Press;
export declare function pen(r: TermRun): Record<string, string>;
export declare const face: (r: TermRun) => string;
