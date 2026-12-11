import type { Act, PickOption } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
export declare function menu(name: string, label: string, acts: Act[], cls: string, c: Ctx, on?: {
    block?: string | null | undefined;
    said?: string;
    open?: string;
    part?: string;
}): HTMLElement[];
export declare function options(name: string, said: string, all: PickOption[], now: unknown, pick: (value: string) => void, c: Ctx, into: HTMLElement, button: HTMLElement): void;
export declare function asDrawer(panel: HTMLElement, id?: string): HTMLElement;
export declare function drawerOpener(cls: string, id: string, name: string | null, ...kids: (Node | string)[]): HTMLButtonElement;
