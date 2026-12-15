export type Role = "keyword" | "string" | "comment" | "number" | "type";
export type CodeLang = {
    names: readonly string[];
    words: readonly string[];
    line: readonly string[];
    block: readonly [string, string] | null;
    quotes: string;
    multi: string;
    lead: readonly (readonly [string, Role])[];
    caps: boolean;
    calls: boolean;
    vars: boolean;
    tags: boolean;
    nocase: boolean;
    numbers: boolean;
};
export declare const roles: Record<Role, {
    shade: string;
    class: string;
}>;
export declare const langs: readonly CodeLang[];
