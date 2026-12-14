import type { Label, Toned } from "../gen/types.ts";
export declare const tone: (v: Toned) => Label;
export declare const copyWord: (k: "copy" | "copied", th: boolean) => string;
export declare function codeLines(text: string, lang: string, highlight: ReadonlySet<number>, startLine?: number): HTMLElement;
export declare function wireCopy(root: Element, th: boolean): void;
export declare function wireCodeWrap(box: HTMLElement, head: HTMLElement): void;
export declare function md(s: unknown, refs?: boolean, th?: boolean): string;
export declare const ticked: (v: unknown) => Node | string;
export declare const tick: (root: ParentNode) => void;
