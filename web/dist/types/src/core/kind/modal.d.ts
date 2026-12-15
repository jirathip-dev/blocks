import type { Block, Modal } from "../../gen/types.ts";
import { type State } from "../eval.ts";
import type { Rules } from "../gesture.ts";
export type Place = {
    x: number;
    y: number;
    w: number;
    h: number;
};
export type ModalGrab = "head" | "corner" | "edge" | "handle" | "column";
export type Framed = {
    b: Modal;
    at: Place;
    vw: number;
    vh: number;
};
export type ModalReach = {
    dx: number;
    dy: number;
};
export declare const TOOL: {
    w: number;
    h: number;
};
export type Variant = "dialog" | "alert" | "tool" | "side" | "full";
export declare const bounds: (b: Modal) => import("../index.ts").ModalBox | null;
export declare const variant: (b: Modal) => Variant;
export declare const boxed: (b: Modal) => string;
export declare const floats: (b: Modal) => boolean;
export declare const moves: (b: Modal) => boolean;
export declare const swipes: (b: Modal) => boolean;
export declare const doneOff: (b: unknown, s: State) => boolean;
export declare const tabOf: (b: Modal) => {
    cls: string;
    label: string;
    flag: string | null;
    tone: import("../index.ts").Tone | null;
} | null;
export declare function split(b: Modal): [Block[], Block[], Block[]] | null;
export declare function clamp(p: Place, vw: number, vh: number): Place;
export declare function opening(b: Modal, vw: number, vh: number): Place;
export declare const gone: (f: Framed) => number;
export declare const modal: Rules<Framed, ModalGrab, ModalReach, Place>;
