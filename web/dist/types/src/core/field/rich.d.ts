export type Typed = {
    value: string;
    start: number;
    end: number;
};
export declare function marked(t: Typed, open: string, close?: string): Typed;
export declare function listed(t: Typed, numbered: boolean): Typed;
export declare function plain(t: Typed): Typed;
