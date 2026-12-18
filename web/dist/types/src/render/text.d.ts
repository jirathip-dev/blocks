import type { Label, Toned } from "../gen/types.ts";
import { type Run } from "../core/syntax.ts";
export declare const tone: (v: Toned) => Label;
export declare const copyWord: (k: "copy" | "copied", th: boolean) => string;
export type Gutter = {
    first: number;
    digits: number;
    tap?: ((line: number) => void) | undefined;
    mark?: number | null | undefined;
};
export declare const drawRuns: (runs: readonly Run[]) => Node[];
export declare const coloured: (lang: string | null | undefined, text: string) => Run[][] | undefined;
export declare function codeLines(text: string, lang: string, highlight: ReadonlySet<number>, startLine?: number, runs?: Run[][], gutter?: Gutter): HTMLElement;
export declare function wireCopy(root: Element, th: boolean): void;
export declare function wireCodeWrap(box: HTMLElement, head: HTMLElement): void;
export declare function md(s: unknown, refs?: boolean, th?: boolean): string;
export declare function rich(s: unknown, th?: boolean): string;
export declare const ticked: (v: unknown) => Node | string;
export declare const tick: (root: ParentNode) => void;
