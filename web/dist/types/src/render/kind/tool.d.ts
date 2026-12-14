import type { Tool } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
export declare function withSourceCounter<T>(fn: () => T): T;
export declare function isDefaultOpen(open: Set<string>, key: string, shutKey: string, defaultOpen: boolean): boolean;
export declare function flipDefaultOpen(open: Set<string>, key: string, shutKey: string, defaultOpen: boolean): void;
export declare function tool(b: Tool, c: Ctx): HTMLElement;
