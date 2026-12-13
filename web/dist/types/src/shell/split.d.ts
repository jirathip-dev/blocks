import { type Resolved } from "./layout.ts";
type Pane = {
    path: () => string;
    to: (path: string) => void;
    title: () => string;
    close: () => void;
};
type Kit = {
    pane: (source: string, path: string, box: HTMLElement, drawn: () => void, detail?: boolean) => Pane;
    part: (n: Resolved, box: HTMLElement) => void;
};
export type Split = {
    box: HTMLElement;
    owns: Set<string>;
    sheet: (path: string) => void;
    thread: (id: string) => void;
    open: (path: string) => boolean;
    close: () => void;
};
export declare function split(root: Resolved, kit: Kit): Split;
export {};
