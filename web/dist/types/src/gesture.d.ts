import { type Nudge, type Phase, type Rules } from "./core/gesture.ts";
import type { Cell, Column, Confirm, Gesture, Table, TableRow } from "./gen/types.ts";
export type Held = {
    start: unknown;
    c: unknown;
    back: (ok: boolean) => void;
};
export type Grabbed<B, G, R, C> = {
    block: B;
    gesture: Gesture;
    rules: Rules<B, G, R, C>;
    grab: G;
    item: string;
    reach: (dx: number, dy: number, x: number, y: number) => R;
    show: (c: C | null) => void;
    picked?: boolean;
    confirm?: Confirm | null;
};
type Block = {
    id?: string | null;
};
export type Driven = {
    act: (a: {
        action: string;
        block?: string | null | undefined;
        values: Record<string, unknown>;
        confirm?: Confirm;
    }, el?: HTMLElement) => Promise<boolean>;
    held?: Map<string, Held>;
};
export declare function say(text: string): void;
export declare function held<B extends Block, G, R, C>(c: Pick<Driven, "held">, o: Pick<Grabbed<B, G, R, C>, "block" | "rules" | "grab" | "item">): unknown;
export declare function gestured<B extends Block, G, R, C>(el: HTMLElement, c: Driven, o: Grabbed<B, G, R, C>): (n: Nudge) => void;
export declare function zoomed(el: HTMLElement, keep: Record<string, unknown>, o: {
    min: number;
    max: number;
    apply: (z: number, live: boolean) => void;
}): void;
export type Typed<B, G, C> = Omit<Grabbed<B, G, string, C>, "reach" | "show"> & {
    show: (p: Phase<C>["at"], c: C | null) => void;
    left: (key: string) => void;
};
export declare function ticked<B extends Block, G, C>(el: HTMLElement | undefined, c: Driven, o: Omit<Typed<B, G, C>, "left">, reach: string): Promise<boolean>;
export declare function edited<B extends Block, G, C>(input: HTMLInputElement, c: Driven, o: Typed<B, G, C>): void;
export type Steered<B, G, R, C> = {
    rules: Rules<B, G, R, C>;
    grab: G;
    now: () => B;
    reach: (dx: number, dy: number) => R;
    show: (c: C | null) => void;
    send: (c: C) => boolean;
    tap?: (() => void) | undefined;
    keys?: HTMLElement | null | undefined;
    mark?: HTMLElement;
    skip?: (e: UIEvent) => boolean;
};
export declare function steered<B, G, R, C>(el: HTMLElement, o: Steered<B, G, R, C>): void;
export type Fill = {
    row: string;
    col: string;
    value: Cell;
    rows: string[];
};
type FillKeyEvent = {
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    key: string;
    target: EventTarget | null;
    preventDefault: () => void;
};
export declare function commitFill(b: Table, row: TableRow | undefined, col: Column | undefined, inp: HTMLInputElement | null, targets: string[], send: (v: Cell, ids: string[]) => void): boolean;
export declare function tryFillKey(e: FillKeyEvent, b: Table, rows: TableRow[], p: {
    row: string;
    col: string;
}, send: (v: Cell, ids: string[]) => void): boolean;
export declare function applyFill(b: Table, c: Driven, col: string, value: Cell, ids: string[], onCell: (p: {
    row: string;
    col: string;
}, at: string) => void, cellEl: (p: {
    row: string;
    col: string;
}) => HTMLElement | undefined): Promise<void>;
export declare function wireFill(el: HTMLElement, o: {
    box: () => Element | null;
    rows: () => TableRow[];
    b: () => Table;
    row: string;
    col: string;
    show: (f: Fill | null) => void;
    send: (v: Cell, ids: string[]) => void;
}): void;
export {};
