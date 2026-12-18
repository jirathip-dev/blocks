import type { Block, Screen, TreeNode } from "../gen/types.ts";
import { type State } from "./eval.ts";
export type Blk = {
    [k: string]: unknown;
};
export declare const isBlk: (v: unknown) => v is Blk;
export declare const blks: (v: unknown) => Blk[];
export declare const named: (b: Blk, t: string) => string;
export declare function columns(b: Blk): [Blk[], Blk[], Blk[], Blk[]] | null;
export declare function phoneTabs(b: Blk, main: Blk[], end: Blk[]): string[] | null;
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
export declare function tree(screen: Block, kinds: readonly string[], state?: State, expanded?: ReadonlySet<string>): TreeNode;
export declare function expect(got: TreeNode | undefined, want: TreeNode, at?: string, out?: string[]): string[];
export declare const FADE_EPS = 2;
export declare const FOLLOW_NEAR = 48;
export type FadeEdge = "none" | "start" | "end" | "both";
export type FollowState = {
    following: boolean;
    unread: boolean;
};
export declare function fadeEdge(offset: number, client: number, scroll: number, eps?: number): FadeEdge;
export declare function bottomGap(top: number, client: number, scroll: number): number;
export declare function followStep(state: FollowState, event: "scroll" | "arrive" | "jump", gap?: number, near?: number): FollowState;
export declare function screenFollows(b: Screen): boolean;
