import type { HoverDismiss } from "./gen/types.ts";
import { hovering } from "./hover.ts";
export declare const shell: (tap: boolean, key: string, screen: string, said: string, dismiss: HoverDismiss | null | undefined) => {
    cls: string;
    mark: string;
    at: {
        id: string;
        popover: string;
        role: string;
        "aria-label": string;
    };
};
export declare const alive: (tap: boolean, trigger: HTMLElement, pop: HTMLElement, after: number | null | undefined, o: Parameters<typeof hovering>[2]) => (() => void);
