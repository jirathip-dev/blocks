import type { Card as CardBlock, Section } from "../../gen/types.ts";
import type { Rules } from "../gesture.ts";
export declare const section: Rules<Section, string, number, number>;
type Lane = Section & {
    id: string;
};
type Card = {
    id: string;
    title: string | null | undefined;
};
export declare const cardBlocks: (l: Section) => ({
    type: "card";
} & CardBlock)[];
export declare const lanes: (b: Section) => Lane[];
export declare const cards: (l: Section) => Card[];
export declare const laneEmpty: (l: Section) => string;
export declare function secClass(b: Section): string;
export type CardMove = {
    card: string;
    lane: string;
};
export declare const board: Rules<Section, string, number, CardMove>;
export declare const deviceClass: (b: Section) => string;
export declare function phoneTabs(b: Section): {
    id: string;
    label: string;
    selected: boolean;
}[];
export {};
