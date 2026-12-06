import type { Toast } from "./gen/types.ts";
export type Undo = (b: HTMLElement) => Promise<boolean>;
export type Settle = (t: Toast | null, undo?: Undo) => void;
export declare function toasts(): {
    box: HTMLElement;
    say(t: Toast, undo?: Undo, first?: boolean): void;
    pend(title?: string): Settle;
    close(): void;
};
