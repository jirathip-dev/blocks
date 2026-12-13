import type { Block, TreeNode } from "../gen/types.ts";
import { type State } from "./eval.ts";
export type Blk = {
    [k: string]: unknown;
};
export declare const isBlk: (v: unknown) => v is Blk;
export declare const blks: (v: unknown) => Blk[];
export declare const named: (b: Blk, t: string) => string;
export declare function columns(b: Blk): [Blk[], Blk[], Blk[], Blk[]] | null;
export declare function sideColumn(bs: Blk[], start: boolean, screen: string, pill?: {
    open?: boolean | null;
} | null): {
    cls: string;
    id: string;
    drawer: string | null;
    label: string;
};
export declare const navDrawer: (b: Blk) => boolean;
export declare function role(b: Blk, kind: string): string;
export declare function tree(screen: Block, kinds: readonly string[], state?: State): TreeNode;
export declare function expect(got: TreeNode | undefined, want: TreeNode, at?: string, out?: string[]): string[];
