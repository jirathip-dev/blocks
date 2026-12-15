import { type CodeLang, type Role } from "../gen/syntax.ts";
export type Run = readonly [Role | null, string];
export declare const codeLang: (name: string | null | undefined) => CodeLang | undefined;
export declare const roleClass: (r: Role) => string;
export declare function codeLines(lang: string | null | undefined, text: string): Run[][];
