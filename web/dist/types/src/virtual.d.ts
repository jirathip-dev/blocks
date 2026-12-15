export declare const OVERSCAN = 8;
export type Span = {
    start: number;
    end: number;
    top: number;
    bottom: number;
};
export declare function span(n: number, height: (i: number) => number, at: number, view: number): Span;
export declare const viewHeight: (px: number) => number;
export declare function offset(i: number, height: (i: number) => number): number;
export declare class Heights {
    private readonly seen;
    private readonly guess;
    constructor(guess: number);
    of(key: string): number;
    measure(rows: readonly {
        key: string;
        e: HTMLElement;
    }[], at: number, top: number): number;
}
export type Window = {
    draw: () => void;
    go: (i: number) => void;
};
export declare const MOVES: Record<string, (at: number, last: number, page: number) => number>;
export declare const focusRow: (e: HTMLElement | null | undefined) => void | undefined;
export declare function windowing(box: HTMLElement, o: {
    keys: () => readonly string[];
    make: (i: number) => HTMLElement;
    spacer: () => HTMLElement;
    size: (e: HTMLElement, px: number) => void;
    guess: number;
}): Window;
