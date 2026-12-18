import type { ReactNode } from "react";
import type { Composer } from "../../../../src/core/index.ts";
type Post = (action: string, values: Record<string, unknown>) => Promise<boolean>;
export declare function dictating(b: Composer, row: ReactNode, typed: string, post: Post, nonce: () => string): ReactNode;
export {};
