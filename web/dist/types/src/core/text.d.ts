export declare const word: (lang: string | null | undefined, key: string, vars?: Record<string, string | number>) => string;
export declare const toneGlyph: Map<string, string>;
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
