import type { Figure, Tone } from "../gen/types.ts";
export declare const word: (lang: string | null | undefined, key: string, vars?: Record<string, string | number>) => string;
export declare const toneGlyph: Map<string, string>;
export declare const isCustomTone: (tone: string | null | undefined) => tone is string;
export declare const toneVar: (tone: string | null | undefined, fallback?: string) => string | undefined;
export declare const figured: (s: string) => {
    glyph: string;
    word: string;
    tone: string;
};
export declare function value(v: unknown): string;
export declare function hitRuns(text: string, hits: readonly (readonly number[])[]): {
    text: string;
    hit: boolean;
}[];
export declare function splitFence(part: string): [string, string];
export declare function tileTone(tone: string | null | undefined): string;
export declare const iconFallback: (icon: string) => string;
export declare function figureTile(f: Figure | null | undefined): {
    icon: string;
    tone: Tone | string | null;
    bare: boolean;
} | null;
export declare function swatchOf(f: Figure | null | undefined): {
    fill: string;
    said: string;
} | null;
