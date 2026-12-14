import type { FilterClause, FilterField, Table } from "./gen/types.ts";
export type FilterBarBase = {
    fields: readonly FilterField[];
    active: readonly FilterClause[];
    query?: string;
    showSearch?: boolean;
    searchPlaceholder?: string;
    standalone?: boolean;
    action?: string;
    label?: string;
    countText?: string;
    thai?: boolean;
    counts?: (field: FilterField) => Map<string, number>;
    tones?: (field: FilterField) => Map<string, string>;
    onChange: (next: FilterClause[]) => void;
    onClear?: () => void;
};
export declare function focusAfterRemove(home: HTMLElement | null, removedIndex: number): void;
export declare function openAddPicker(home: HTMLElement | null, opener: HTMLElement, opts: Pick<FilterBarBase, "fields" | "active" | "counts" | "tones" | "onChange">): void;
export declare function openEditPicker(home: HTMLElement | null, opener: HTMLElement, opts: Pick<FilterBarBase, "fields" | "active" | "counts" | "tones" | "onChange">, field: FilterField, clause: FilterClause, index: number): void;
export declare function tableFilterSetup(b: Table, lang: string | null | undefined, active: readonly FilterClause[], query: string): {
    fields: FilterField[];
    thai: boolean;
    counts: (f: FilterField) => Map<string, number>;
    tones: (f: FilterField) => Map<string, string>;
};
export declare function applyTableSearch(b: Table, st: {
    q: string;
    filters: FilterClause[];
    qTimer?: ReturnType<typeof setTimeout>;
}, value: string, draw: () => void, send: (action: string, values: Record<string, unknown>) => void): void;
export declare function submitTableSearchOnEnter(key: string, b: Table, st: {
    q: string;
    filters: FilterClause[];
    qTimer?: ReturnType<typeof setTimeout>;
}, send: (action: string, values: Record<string, unknown>) => void): void;
