import type { Op, Part, ProsePreset, ProseRhythm } from "../../gen/types.ts";
export type Append = Extract<Op, {
    op: "append";
}>;
export type RhythmStyle = {
    preset?: ProsePreset;
    vars?: Record<string, string>;
};
export declare function proseRhythm(rhythm: ProseRhythm | null | undefined): RhythmStyle;
export declare function codeFold(fold: number | null | undefined, lines: number, streaming: boolean): number | null;
export declare function grow(parts: Part[], op: Append): Part[] | undefined;
