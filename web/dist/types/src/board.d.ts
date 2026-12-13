import type { Gesture, Section } from "./gen/types.ts";
import { type Driven } from "./gesture.ts";
export type Lane = {
    id: string;
    header: string;
    empty: string;
    list: string | null;
    cards: unknown[];
};
export declare function laid(b: Section, c: Pick<Driven, "held">): Lane[];
export declare function secClass(b: Section): string;
export declare const counted: (n: number) => string;
export declare function handles(row: HTMLElement, b: Section, g: Gesture, c: Driven): () => void;
