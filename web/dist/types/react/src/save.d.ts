import { type ReactNode } from "react";
import type { Autosave } from "../../src/core/index.ts";
import type { Ctx } from "./act.ts";
export declare function useAutosave(a: Autosave | null | undefined, cx: Ctx, block: string | null | undefined, values: () => Record<string, unknown>): [ReactNode, () => void];
