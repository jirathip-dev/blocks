import type { Fallback, Tree, TreeItem } from "../../gen/types.ts";
export type Seen = {
    node: TreeItem;
    open: boolean;
    kids: Seen[];
    more: boolean;
};
export declare const toneWord: (t: string) => string;
export declare const isBranch: (n: TreeItem) => boolean;
export declare const treeEmpty: (t: Tree) => string;
export declare function treeSeen(nodes: TreeItem[], q: string, open: (n: TreeItem) => boolean): Seen[];
export declare function treeFallback(t: Tree): Fallback;
