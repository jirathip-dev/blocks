import type { Command, CommandGroup, CommandItem, EmptyState, Fallback } from "../../gen/types.ts";
export type Found = {
    item: CommandItem;
    hits: [number, number][];
};
export type Shown = {
    heading: string | null;
    items: Found[];
};
export declare function commandSeen(groups: readonly CommandGroup[], q: string): Shown[];
export declare const commandOn: (c: CommandItem) => boolean;
export declare function commandStep(items: readonly CommandItem[], at: number, key: string): number | null;
export declare const commandFirst: (items: readonly CommandItem[]) => number;
export declare const commandEmpty: (b: Command) => EmptyState;
type Keyed = {
    key: string;
    code: string;
    metaKey: boolean;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
};
export declare function commandPressed(keys: readonly string[], e: Keyed, mac: boolean): boolean;
export declare function commandTyping(t: EventTarget | null): boolean;
export declare function commandFallback(b: Command): Fallback;
export {};
