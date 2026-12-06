import type { Store } from "./render/ctx.ts";
export declare function behave(root: HTMLElement, key: string, store: Store, asked: boolean, open?: Set<string>): () => void;
