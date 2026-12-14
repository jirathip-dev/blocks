import type { Cell, Column, Fallback, Filter, FilterClause, FilterField, FilterKind, FilterOp, Lit, SortDir, Table, TableRow } from "../../gen/types.ts";
export declare const allowedOps: (kind: FilterKind) => readonly FilterOp[];
export declare function opLabel(op: FilterOp): string;
export declare function opsFor(field: FilterField): readonly FilterOp[];
export declare function allowsOp(field: FilterField, op: FilterOp): boolean;
export declare function defaultOp(field: FilterField): FilterOp;
export declare function nextCompatibleOp(field: FilterField, clause: FilterClause): FilterClause | null;
export declare function parseFilterNumber(raw: string): number | null;
export declare function parseFilterBool(raw: string): boolean | null;
export declare function formatFilterValue(field: FilterField, value: string, thai?: boolean): string;
export declare function formatClauseValues(field: FilterField, clause: FilterClause, thai?: boolean): [string, string];
export declare function upsertClause(active: readonly FilterClause[], next: FilterClause): FilterClause[];
export declare function legacyFacets(active: readonly FilterClause[]): Record<string, string[]>;
export declare function tableFilterFields(b: Table): FilterField[];
export declare function cellMatchesClause(col: Column, cell: Cell | undefined, field: FilterField, clause: FilterClause): boolean;
export declare function matchesClauses(b: Table, r: TableRow, fields: readonly FilterField[], active: readonly FilterClause[]): boolean;
export declare function matchesTable(b: Table, r: TableRow, fields: readonly FilterField[], active: readonly FilterClause[], query: string, thai?: boolean): boolean;
export declare function facetCounts(b: Table, field: FilterField, fields: readonly FilterField[], active: readonly FilterClause[], query: string, thai?: boolean): Map<string, number>;
export declare function optionTones(b: Table, field: FilterField): Map<string, string>;
export declare function validateFilterClauses(fields: readonly FilterField[], active: readonly FilterClause[]): string | undefined;
export declare function filterStateKeys(o: Record<string, unknown>): string[];
export declare function filterStateEntries(name: string, fields: readonly FilterField[], active: readonly FilterClause[], query: string): Record<string, Lit>;
export declare function readStoredFilters(raw: string | null): FilterClause[] | null;
export declare function saveTableFilters(b: Table, store: {
    put: (k: string, v: string | null) => void;
}, screen: string, active: readonly FilterClause[]): void;
export declare function syncTableFilters(b: Table, store: {
    get: (k: string) => string | null;
}, screen: string, prev?: {
    filters: FilterClause[];
    q: string;
    fSeen: string;
}): {
    filters: FilterClause[];
    q: string;
    fSeen: string;
};
export declare function liveTableRow(b: Table, r: TableRow, sent: (row: string, col: string) => Cell | undefined, typed: {
    row: string;
    col: string;
    value: Cell;
} | null, fill: {
    col: string;
    rows: string[];
    value: Cell;
} | null): TableRow;
export declare function projectTableRows(b: Table, cols: Column[], all: TableRow[], filters: readonly FilterClause[], q: string, sortCol: Column | undefined, dir: SortDir | undefined, sel: Set<string>, cellText: (x: Column, v: Cell | undefined) => string): {
    rows: TableRow[];
    items: TableRow[];
    sel: number;
};
export declare function filterFallback(f: Filter): Fallback;
