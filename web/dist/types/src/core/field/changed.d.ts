import type { Field } from "../../gen/types.ts";
export declare function isChanged(x: Field, current?: unknown): boolean;
export declare function defaultNote(x: Field, current: unknown, word: (k: string) => string): string | null;
