export declare function held(e: HTMLElement, go: () => void): void;
export declare const smileyPlus: () => Element;
export type Picks = {
    mine: (e: string) => boolean;
    pick: (e: string) => void;
};
export declare function picker(home: HTMLElement, opener: HTMLElement, r: Picks): void;
