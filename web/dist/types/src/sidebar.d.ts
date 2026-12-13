import type { Store } from "./render/ctx.ts";
export declare function behave(root: HTMLElement, key: string, store: Store, asked: boolean, sheet: (by: HTMLElement | null) => void, open?: Set<string>, lang?: string | null): () => void;
