import type { Field, Form } from "../../gen/types.ts";
import { type Ctx } from "../ctx.ts";
export type Drawn = {
    row: HTMLElement;
    name: string;
    sent(): unknown;
    busy?: (() => {
        up: number;
        failed: number;
    }) | undefined;
    held?: (() => boolean) | undefined;
};
export declare const blocked: (all: Drawn[]) => boolean;
export declare function form(b: Form, c: Ctx): HTMLElement;
export declare function saving(f: HTMLElement, b: Form, c: Ctx, all: Drawn[]): void;
export declare function columns(b: Form, f: HTMLElement): HTMLElement;
export declare function footer(b: Form, c: Ctx, go: HTMLElement, cls?: string): HTMLElement;
export declare function field(x: Field, key: string, c: Ctx, set?: (v: unknown) => unknown, block?: string, submit?: () => void): Drawn;
export declare function values(all: Drawn[]): Record<string, unknown>;
