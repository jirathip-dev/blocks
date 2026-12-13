import type { Row, Tokens } from "../../gen/types.ts";
export declare const tokenRows: (b: Tokens) => (Row & {
    type: "row";
})[];
export declare const tokenMatch: (r: Row, q: string) => boolean;
export declare const tokenListId: (screen: string, id: string | null | undefined) => string;
export declare const tokenShortcut: (n: number, mac: boolean) => {
    keys: string;
    cap: string;
} | null;
export type TokenKey = {
    pick: number;
} | {
    move: number;
} | {
    shut: true;
} | {
    drop: true;
} | null;
export declare function tokenKey(k: KeyboardEvent, o: {
    shown: number;
    at: number;
    open: boolean;
    typed: string;
    tokens: number;
    mac: boolean;
}): TokenKey;
