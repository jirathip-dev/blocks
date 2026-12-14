import type { Affix } from "../gen/types.ts";
export declare const esc: (s: unknown) => string;
export declare const nodes: (html: string) => ChildNode[];
export declare const el: <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) => HTMLElementTagNameMap[K];
export declare const h: <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: (Node | string)[]) => HTMLElementTagNameMap[K];
export declare const href: (a: HTMLAnchorElement, url: string) => HTMLAnchorElement & {
    href: string;
    target: string;
    rel: string;
};
export declare const btn: (label: unknown, cls?: string, url?: string, action?: unknown, part?: string) => (HTMLAnchorElement & {
    href: string;
    target: string;
    rel: string;
}) | (HTMLButtonElement & {
    type: string;
});
export declare const hinted: <T extends Element>(b: T, hint?: string | null) => T;
export declare function kbds(keys: readonly string[], host?: HTMLElement | null, proseLabel?: string): HTMLElement;
export declare function decorate<E extends HTMLElement>(x: E, opt: {
    kbd?: string[] | null | undefined;
    pressed?: boolean | null | undefined;
    icon?: string | null | undefined;
}): E;
export declare function affixEl(affix: Affix | null | undefined, side: "pre" | "suf", id: string, input: HTMLInputElement): HTMLElement | null;
