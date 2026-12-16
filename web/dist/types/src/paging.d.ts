import type { Pages } from "./gen/types.ts";
export declare const calm: (e: Element) => boolean;
export declare const SEEN: number[];
export declare const onScreen: (e: IntersectionObserverEntry | undefined) => boolean;
export declare const scroller: (e: Element) => Element;
export declare function paging(s: HTMLElement, b: Pages, had: string | null): void;
