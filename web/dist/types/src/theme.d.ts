import { type Pair, type Scale } from "./core/look.ts";
import type { Scheme } from "./gen/schemes.ts";
import type { Figure } from "./gen/types.ts";
export type ThemeJson = {
    label: string;
    scheme: {
        dark: string;
        light: string;
    };
    sprites: boolean;
    moments: boolean;
    words: Record<string, string>;
};
export type Theme = {
    figure(f: Figure): Node | null;
    word(key: string, plain: string): Node;
    css(look: Scheme | Pair, style?: Scale): string;
};
export { css, tiles } from "./core/look.ts";
export declare function iconTileNode(icon: string, tone: string | null | undefined, bare: boolean, extra?: string): HTMLElement;
export declare function figureTileNode(f: Figure | null | undefined, extra?: string): HTMLElement | null;
export declare const plain: Theme;
export declare function packs(look: {
    theme: ThemeJson;
    base: string;
}): Theme;
