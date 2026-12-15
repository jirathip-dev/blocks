import type { Block, HoverSide } from "./gen/types.ts";
export type Box = {
    x: number;
    y: number;
    w: number;
    h: number;
};
export type Placed = {
    x: number;
    y: number;
    side: "top" | "bottom" | "start" | "end";
};
export declare const named: (b: {
    title?: string | null;
    trigger: Block;
}) => string;
export declare const navigates: (b: Block) => boolean;
export declare function placed(t: Box, w: number, h: number, vw: number, vh: number, side: HoverSide | null | undefined, rtl: boolean, off: number, gap: number): Placed;
export declare const inert: (b: Block) => boolean;
type Opts = {
    side?: HoverSide | null | undefined;
    navigates: boolean;
    preview?: HTMLElement | null;
};
export declare function hovering(trigger: HTMLElement, pop: HTMLElement, o: Opts): () => void;
export declare const panel: (screen: string, key: string, said: string) => {
    id: string;
    popover: string;
    role: string;
    "aria-label": string;
};
export {};
