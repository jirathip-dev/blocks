import type { Scheme } from "../gen/schemes.ts";
import { type Editing } from "../arrange.ts";
import { type OnMic, type Store } from "../render/ctx.ts";
import { type Theme } from "../theme.ts";
import { type AppBlocks } from "./host.ts";
import { type CapabilityHandlers, type DeclaredOf, type Layout, type Resolved } from "./layout.ts";
import { type Source } from "./source.ts";
import { type Presentation } from "../core/presentation.ts";
export type { OnMic };
type FromServers = {
    url: (source: string, path: string) => string;
    sources?: Record<string, Source>;
};
type FromTheApp = {
    url?: undefined;
    sources: Record<string, Source>;
};
type MountBase<L extends Layout> = {
    root: HTMLElement;
    layout: L;
    blocks?: AppBlocks;
    components?: Record<string, (n: Resolved) => HTMLElement | null>;
    css?: string[];
    theme?: Theme;
    schemes?: Record<string, Scheme>;
    look?: string;
    store?: Store;
    edit?: Editing;
    presentation?: Presentation;
} & (FromServers | FromTheApp);
export type MountFor<L extends Layout> = MountBase<L> & CapabilityHandlers<DeclaredOf<NoInfer<L>>>;
export type Mount = MountFor<Layout>;
export declare function mount<const L extends Layout>(o: MountFor<L>): {
    layout(next: Layout): void;
    close(): void;
};
