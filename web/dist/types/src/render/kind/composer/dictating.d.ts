import type { Dictating } from "../../../gen/types.ts";
import type { Blk } from "../../../core/tree.ts";
type Post = (action: string, values: Blk, x?: HTMLElement) => Promise<boolean>;
export declare function dictating(d: Dictating, typed: string, post: Post, nonce: () => string): HTMLElement;
export {};
