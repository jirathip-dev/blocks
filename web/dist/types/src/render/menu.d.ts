import type { Act, Label, PickOption } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare const companion: (e: HTMLElement) => HTMLElement | undefined;
export declare function pairMenu(button: HTMLElement, pop: HTMLElement): HTMLElement;
export declare function items<E extends HTMLElement>(pop: E, acts: Act[], c: Ctx, block?: string | null, first?: boolean): E;
export declare function menu(name: string, label: string, acts: Act[], cls: string, c: Ctx, on?: {
    block?: string | null | undefined;
    said?: string;
    open?: string;
    title?: string;
    expanded?: boolean;
    kids?: Node[];
    kbd?: string[] | null | undefined;
    pressed?: boolean | null | undefined;
    icon?: string | null | undefined;
    first?: {
        label: string;
        go: () => void;
    } | undefined;
}): HTMLElement[];
export declare function options(name: string, said: string, all: PickOption[], now: unknown, pick: (value: string) => void, c: Ctx, into: HTMLElement, button: HTMLElement): void;
export declare function peeked(cls: string, l: Label, mark: <E extends HTMLElement>(e: E, l: Label) => E): DocumentFragment | null;
export declare function asDrawer(panel: HTMLElement, id?: string): HTMLElement;
export declare const drawerShown: (d: HTMLElement) => boolean;
export declare function drawerOpener(cls: string, id: string, name: string | null, ...kids: (Node | string)[]): HTMLButtonElement;
