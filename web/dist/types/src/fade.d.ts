type Axis = "x" | "y" | "xy";
type FadeOpts = {
    host?: HTMLElement;
    table?: HTMLTableElement;
};
type FollowView = {
    show: boolean;
    unread: boolean;
};
type FollowOpts = {
    at?: string | null | undefined;
    held?: {
        top: number;
        following: boolean;
    } | undefined;
    onChange: (view: FollowView) => void;
};
export declare function isPinning(el: HTMLElement | null): boolean;
export declare function scrollFade(el: HTMLElement, axis: Axis, opts?: FadeOpts): () => void;
export declare function tableFrame(tbw: HTMLElement, table: HTMLTableElement): {
    frame: HTMLElement;
    stop: () => void;
};
export declare function frameFades(frame: HTMLElement | null | undefined, pins: boolean): (() => void) | undefined;
export declare function scrollFollow(screenEl: HTMLElement, scroller: HTMLElement, opts: FollowOpts): {
    jump: () => void;
    stop: () => void;
};
export {};
