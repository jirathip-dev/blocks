import type { Affix } from "../gen/types.ts";
export declare const apple: () => boolean;
export declare function pressed(key: string, e: KeyboardEvent, mac: boolean): boolean;
export declare const said: (key: string, mac: boolean) => string;
export declare const kbdKey: (key: string, mac?: boolean) => string;
export declare const kbdAriaShortcuts: (keys: readonly string[], mac?: boolean) => string;
export declare const kbdAriaLabel: (keys: readonly string[], mac?: boolean) => string;
export declare function affixParts(a: Affix | null | undefined): {
    text?: string;
    icon?: string;
    kbd?: string[];
} | null;
