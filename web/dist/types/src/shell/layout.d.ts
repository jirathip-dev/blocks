import type { OnFile } from "../core/field/files.ts";
import type { LayoutCapability, LayoutPlace, LayoutTransition } from "../gen/layout.ts";
import type { OnMic } from "../render/ctx.ts";
export type { LayoutCapability };
export type Placed<P> = {
    type: string;
    id: string;
    source?: string;
    path?: string;
    label?: string;
    place: P;
    transition: LayoutTransition;
    config?: Record<string, unknown>;
    slots?: Record<string, readonly Placed<P>[]>;
};
export type Layout<C extends readonly LayoutCapability[] = readonly LayoutCapability[]> = {
    format: number;
    theme?: string;
    capabilities?: C;
    root: Placed<{
        compact: LayoutPlace;
        wide: LayoutPlace;
    }>;
};
export type Resolved = Omit<Placed<LayoutPlace>, "slots"> & {
    slots?: Record<string, Resolved[]>;
};
type CapOf<C> = Exclude<C, undefined> extends readonly (infer K extends LayoutCapability)[] ? number extends Exclude<C, undefined>["length"] ? LayoutCapability extends K ? never : K : K : never;
export type DeclaredOf<L extends Layout> = L extends {
    readonly capabilities?: infer C;
} ? ([C] extends [undefined] ? never : CapOf<C>) : never;
export type CapabilityHandlers<D extends LayoutCapability> = ("file" extends D ? {
    file: OnFile;
} : {
    file?: OnFile;
}) & ("mic" extends D ? {
    mic: OnMic;
} : {
    mic?: OnMic;
});
export declare const ALWAYS: LayoutPlace[];
export declare const SHEET: LayoutPlace[];
export declare function capabilities(raw: unknown): LayoutCapability[];
export declare function requireCapabilities(handlers: {
    file?: OnFile;
    mic?: OnMic;
}, layout: Layout): void;
export declare function resolved(n: Layout["root"], wide: boolean): Resolved;
export declare const walk: (n: Resolved) => Resolved[];
export declare const isScreen: (n: Resolved) => n is Resolved & {
    source: string;
    path: string;
};
