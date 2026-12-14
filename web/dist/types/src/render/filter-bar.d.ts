import type { FilterClause, Table } from "../gen/types.ts";
import { type FilterBarBase } from "../filter-picker.ts";
import type { Ctx } from "./ctx.ts";
export type FilterBarOptions = FilterBarBase & {
    home: HTMLElement;
    searchInput?: HTMLInputElement;
    onQuery?: (q: string, immediate: boolean) => void;
};
export declare function filterBar(opts: FilterBarOptions, target?: HTMLElement): HTMLElement;
export declare function tableFilterUi(b: Table, c: Ctx, home: HTMLElement, active: readonly FilterClause[], query: string, sel: number, n: number, onChange: (next: FilterClause[]) => void, onClear: () => void): {
    inline?: HTMLButtonElement;
    strip?: HTMLElement;
};
export declare function wireTableSearch(q: HTMLInputElement, b: Table, st: {
    q: string;
    filters: FilterClause[];
    qTimer?: ReturnType<typeof setTimeout>;
}, draw: () => void, send: (action: string, values: Record<string, unknown>) => void): void;
