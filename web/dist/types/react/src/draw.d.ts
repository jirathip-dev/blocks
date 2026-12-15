import { type ReactNode } from "react";
import { type Act, type Affix, type EmptyState, type Figure, type Label, type Tap } from "../../src/core/index.ts";
import { type Ctx } from "./act.ts";
import { type Attrs } from "./h.ts";
import type { Chip, Mood } from "../../src/gen/types.ts";
export type V<T> = {
    b: T;
    hooks: Attrs;
};
export declare const urlOf: (t?: Tap | null) => string | undefined;
export declare const sends: (t?: Tap | null, action?: unknown) => string | undefined;
export declare const out: (url: string) => {
    href: string;
    target: string;
    rel: string;
};
export declare const press: (go: () => void) => {
    role: string;
    tabIndex: number;
    onClick: () => void;
    onKeyDown: (e: {
        key: string;
    }) => void | false;
};
export declare function kbds(keys: readonly string[], hidden: boolean, proseLabel?: string): ReactNode;
export declare function affixMeta(affix: Affix | null | undefined, side: "pre" | "suf", id: string, hidden?: boolean): {
    node: ReactNode;
    describedBy?: string;
    keyShortcuts?: string;
};
export type BtnOpt = {
    kbd?: string[] | null | undefined;
    pressed?: boolean | null | undefined;
    icon?: string | null | undefined;
    tail?: ReactNode;
};
export declare function btnAria(hint?: string | null, pressed?: boolean | null, kbd?: readonly string[] | null): Attrs;
export declare function btnKids(label: unknown, part: string, hint?: string | null, opt?: BtnOpt): ReactNode[];
export declare const btn: (label: unknown, cls: string, url: string | undefined, action: unknown, attrs: Attrs, off?: boolean, part?: string, hint?: string | null, opt?: BtnOpt) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare const act: (a: Act, cls: string, cx: Ctx, url: string | undefined, go: (() => void) | undefined) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function ticked(v: unknown, cx: Ctx): ReactNode;
export declare function tag(cls: string, l: Label, cx: Ctx, attrs?: Attrs): ReactNode;
export declare function badge(cls: string, l: Label, cx: Ctx, attrs?: Attrs): ReactNode;
export declare const chips: (tag: "div" | "span", wrap: string, cls: string, items: Chip[] | null | undefined, cx: Ctx) => ReactNode;
export declare function useArrival(at: string, on: boolean): "playing" | "done" | undefined;
export declare function useMood(mood: Mood | null | undefined, attrs: Attrs): Attrs;
export declare const avatars: (f: Figure, key: string, th: boolean, cls?: string) => import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function iconTileView(icon: string, tone: string | null | undefined, bare: boolean, extra?: string): ReactNode;
export declare function figureTileView(f: Figure | null | undefined, extra?: string): ReactNode | null;
export declare const figure: (f: Figure, cls: string) => string | number | bigint | true | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
export declare function md(s: unknown, refs: boolean, th?: boolean): ReactNode[];
export declare const SourceIndexContext: import("react").Context<ReadonlyMap<unknown, number>>;
type CodeGutter = {
    first?: number | null | undefined;
    line?: string | null | undefined;
    mark?: number | null | undefined;
    block?: string | null | undefined;
};
type CodeBoxProps = {
    text: string;
    lang?: string | null | undefined;
    label?: string | undefined;
    boxClass: "pcode" | "tob-box";
    headClass: "pcode-h" | "tob-h";
    labelClass: "pcode-l" | "tob-l";
    preClass?: string | undefined;
    fold?: number | null | undefined;
    highlight?: readonly number[] | null | undefined;
    streaming?: boolean | undefined;
    gutter?: CodeGutter | undefined;
    th: boolean;
};
export declare function CodeBox({ text, lang, label, boxClass, headClass, labelClass, preClass, fold, highlight, streaming, gutter, th }: CodeBoxProps): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare function emptyView(e: EmptyState, cx: Ctx, blockId?: string | null): ReactNode;
export {};
