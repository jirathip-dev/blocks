import type { ReactNode, RefObject } from "react";
import type { FilterClause, Table } from "../../src/core/index.ts";
import { type FilterBarBase } from "../../src/filter-picker.ts";
import type { Ctx } from "./act.ts";
import { type Attrs } from "./h.ts";
export type ReactFilterBarOptions = FilterBarBase & {
    home: RefObject<HTMLElement | null>;
    rootAttrs?: Attrs;
    onQuery?: (q: string) => void;
    onSearchEnter?: () => void;
};
export declare function filterBar(opts: ReactFilterBarOptions): ReactNode;
export declare function tableFilterUi(b: Table, cx: Ctx, home: RefObject<HTMLElement | null>, active: readonly FilterClause[], query: string, sel: number, n: number, onChange: (next: FilterClause[]) => void, onClear: () => void): {
    inline?: ReactNode;
    strip?: ReactNode;
};
